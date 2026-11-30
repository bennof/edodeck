import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './load.mjs';
const { AnnotationLayer } = await load('src/features/annotate.ts');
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
  globalThis.localStorage = { getItem: (key) => saved.get(key), setItem: (key, value) => saved.set(key, value) };
  try { fn(); } finally { globalThis.localStorage = original; }
}
const canvas = { getContext: () => ({}), addEventListener() {} };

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

test('drawings and inserted slides survive a reload; old index saves become #n keys', () => {
  const saved = new Map([['test', JSON.stringify({ 0: 'first', 2: 'third' })]]);
  withStorage(saved, () => {
    const layer = new AnnotationLayer(canvas, {}, 'test');
    assert.equal(layer.getDataUrl('#0'), 'first');
    assert.equal(layer.getDataUrl('#2'), 'third');
    layer.setInsertedSlides([{ id: 'x', after: '#0' }]);
    const restored = new AnnotationLayer(canvas, {}, 'test');
    assert.deepEqual(restored.getInsertedSlides(), [{ id: 'x', after: '#0' }]);
    assert.equal(restored.getDataUrl('#2'), 'third');
    assert.deepEqual(new AnnotationLayer(canvas, {}, 'other').getInsertedSlides(), []);
  });
});

test('broken inserted entries are ignored', () => {
  const saved = new Map([['test', JSON.stringify({ annotations: {}, inserted: [3, { id: 'ok', after: null }, { after: 'a' }] })]]);
  withStorage(saved, () => {
    assert.deepEqual(new AnnotationLayer(canvas, {}, 'test').getInsertedSlides(), [{ id: 'ok', after: null }]);
  });
});

test('a pending image restore cannot paint over a newly selected blank slide', () => {
  const originalStorage = globalThis.localStorage, originalImage = globalThis.Image;
  let pending, drawn = 0;
  globalThis.localStorage = { getItem: () => JSON.stringify({ 0: 'image' }) };
  globalThis.Image = class { constructor() { pending = this; } };
  try {
    const layer = new AnnotationLayer({ getContext: () => ({ clearRect() {}, drawImage() { drawn++; } }), addEventListener() {} }, {});
    layer.restore('#0'); layer.clear(); pending.onload();
    assert.equal(drawn, 0);
  } finally { globalThis.localStorage = originalStorage; globalThis.Image = originalImage; }
});
