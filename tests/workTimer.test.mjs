import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './load.mjs';
const { startNew, pause, resume, adjust, remaining, view } = await load('src/features/workTimer.ts');

const S = 1000, M = 60 * S;

test('a work timer counts down, pauses, resumes and counts the overrun', () => {
  let t = startNew(5 * M, 0);
  assert.deepEqual(view(t, 0), { text: '5:00', level: 0 });
  assert.deepEqual(view(t, 2.5 * M), { text: '2:30', level: 0.5 });
  t = pause(t, 3 * M);
  assert.equal(remaining(t, 99 * M), 2 * M);           // paused: time stands still
  t = resume(t, 10 * M);
  assert.equal(remaining(t, 11 * M), 1 * M);
  assert.deepEqual(view(t, 12 * M + 45 * S), { text: '+0:45', level: 1 });
});

test('arrows change the time left, running or paused, never below zero', () => {
  let t = startNew(5 * M, 0);
  t = adjust(t, M, 2 * M);                              // 3:00 left + 1 min
  assert.equal(remaining(t, 2 * M), 4 * M);
  assert.deepEqual(view(t, 2 * M), { text: '4:00', level: 0 });
  t = adjust(pause(t, 3 * M), -15 * S, 3 * M);
  assert.equal(t.endsAt, null);
  assert.equal(remaining(t, 50 * M), 3 * M - 15 * S);
  assert.equal(remaining(adjust(t, -10 * M, 0), 0), 0);
});
