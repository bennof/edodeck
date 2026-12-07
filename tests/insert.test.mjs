import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './load.mjs';
const { loadInserted, saveInserted, migrateLegacy, drawingsKey } = await load('src/core/savedState.ts');
const { SlideKeys } = await load('src/core/slideKeys.ts');

/** Just enough DOM for SlideKeys: slides as children of a deck element. */
function fakeDeck(ids) {
  const deck = { children: [], append(s) { s.parent = deck; deck.children.push(s); } };
  const make = (id = '') => ({
    id, dataset: {}, className: '',
    after(s) { s.parent = deck; deck.children.splice(deck.children.indexOf(this) + 1, 0, s); },
    before(s) { s.parent = deck; deck.children.splice(deck.children.indexOf(this), 0, s); },
  });
  deck.ownerDocument = { createElement: () => make() };
  ids.forEach((id) => deck.append(make(id)));
  return deck;
}
const keysOf = (keys, slides) => slides.map((s) => keys.key(s));

function withStorage(saved, fn) {
  const original = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (key) => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value), removeItem: (key) => saved.delete(key),
  };
  try { fn(); } finally { globalThis.localStorage = original; }
}

test('prepared slides are keyed by id, or by their position when they have none', () => {
  const deck = fakeDeck(['start', '', 'end']);
  const keys = new SlideKeys(deck.children);
  assert.deepEqual(keysOf(keys, deck.children), ['start', '#1', 'end']);
});

test('inserted slides are saved after their predecessor and restored there', () => {
  const deck = fakeDeck(['a', 'b']);
  const slides = [...deck.children];
  const keys = new SlideKeys(slides);
  const one = keys.createInserted(deck.ownerDocument, 'one');
  slides[0].after(one); slides.splice(1, 0, one);
  const two = keys.createInserted(deck.ownerDocument, 'two');
  slides[0].after(two); slides.splice(1, 0, two);
  const saved = keys.inserted(slides);
  assert.deepEqual(saved, [{ id: 'two', after: 'a' }, { id: 'one', after: 'two' }]);

  // the prepared slides changed: a new first slide, "b" was removed
  const next = fakeDeck(['new', 'a']);
  const nextSlides = [...next.children];
  const nextKeys = new SlideKeys(nextSlides);
  nextKeys.restore(next, nextSlides, [...saved, { id: 'orphan', after: 'b' }]);
  assert.deepEqual(keysOf(nextKeys, nextSlides), ['new', 'a', 'two', 'one', 'orphan']);
  assert.deepEqual(keysOf(nextKeys, next.children), keysOf(nextKeys, nextSlides));
});

test('inserted slides survive a reload', () => {
  withStorage(new Map(), () => {
    saveInserted('test', [{ id: 'x', after: '#0' }]);
    assert.deepEqual(loadInserted('test'), [{ id: 'x', after: '#0' }]);
    assert.deepEqual(loadInserted('other'), []);
  });
});

test('broken inserted entries are ignored', () => {
  const saved = new Map([['test:slides', JSON.stringify([3, { id: 'ok', after: null }, { after: 'a' }])], ['bad:slides', '{']]);
  withStorage(saved, () => {
    assert.deepEqual(loadInserted('test'), [{ id: 'ok', after: null }]);
    assert.deepEqual(loadInserted('bad'), []);
  });
});

test('an old combined save moves to :drawings and :slides', () => {
  const saved = new Map([['test', JSON.stringify({ annotations: { start: 'png' }, inserted: [{ id: 'x', after: 'start' }, 5] })]]);
  withStorage(saved, () => {
    migrateLegacy('test');
    assert.equal(saved.has('test'), false);
    assert.deepEqual(JSON.parse(saved.get(drawingsKey('test'))), { pages: { start: 'png' } });
    assert.deepEqual(loadInserted('test'), [{ id: 'x', after: 'start' }]);
  });
});

test('the oldest save (slide index → PNG) moves to #n keys; newer data wins', () => {
  const saved = new Map([['test', JSON.stringify({ 0: 'first', 2: 'third' })]]);
  withStorage(saved, () => {
    migrateLegacy('test');
    assert.deepEqual(JSON.parse(saved.get('test:drawings')), { pages: { '#0': 'first', '#2': 'third' } });
    assert.deepEqual(loadInserted('test'), []);
  });
  const newer = new Map([['test', JSON.stringify({ 0: 'old' })], ['test:drawings', '{"pages":{"#0":"new"}}']]);
  withStorage(newer, () => {
    migrateLegacy('test');
    assert.equal(newer.get('test:drawings'), '{"pages":{"#0":"new"}}');
    assert.equal(newer.has('test'), false);
  });
});
