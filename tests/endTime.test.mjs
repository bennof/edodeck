import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './load.mjs';
const { loadLesson, saveLesson } = await load('src/features/endTime.ts');

test('end time and timer switch are kept for the same day only', () => {
  const saved = new Map();
  const original = globalThis.localStorage;
  globalThis.localStorage = { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, v) };
  try {
    const morning = new Date(2026, 10, 15, 8, 0);
    const none = { time: null, armed: null };
    assert.deepEqual(loadLesson('deck:end-time', morning), none);
    saveLesson('deck:end-time', { time: '09:45', armed: true }, morning);
    assert.deepEqual(loadLesson('deck:end-time', new Date(2026, 10, 15, 9, 30)), { time: '09:45', armed: true });
    assert.deepEqual(loadLesson('deck:end-time', new Date(2026, 10, 16, 8, 0)), none);
    assert.deepEqual(loadLesson('other:end-time', morning), none);
    saveLesson('deck:end-time', { time: null, armed: false }, morning);
    assert.deepEqual(loadLesson('deck:end-time', morning), { time: null, armed: false });
    saved.set('deck:end-time', '{broken');
    assert.deepEqual(loadLesson('deck:end-time', morning), none);
  } finally { globalThis.localStorage = original; }
});

test('arrow steps: hours by one, minutes onto the 5-minute grid, across hour and midnight', async () => {
  const { stepTime } = await load('src/features/endTime.ts');
  assert.equal(stepTime('09:45', 'h', 1), '10:45');
  assert.equal(stepTime('00:10', 'h', -1), '23:10');
  assert.equal(stepTime('09:43', 'm', 1), '09:45');
  assert.equal(stepTime('09:43', 'm', -1), '09:40');
  assert.equal(stepTime('09:45', 'm', 1), '09:50');
  assert.equal(stepTime('09:55', 'm', 1), '10:00');
  assert.equal(stepTime('10:00', 'm', -1), '09:55');
  assert.equal(stepTime('23:55', 'm', 1), '00:00');
  assert.equal(stepTime('9:05', 'm', -1), '09:00');
});
