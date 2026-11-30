import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './load.mjs';
const { parseDuration, parseEndTime, phaseOf, timerView } = await load('src/core/phaseTimer.ts');

const MIN = 60_000;
const slide = (remainingTime) => ({ dataset: remainingTime ? { remainingTime } : {} });

test('durations: units, plain minutes and nonsense', () => {
  assert.equal(parseDuration('10min'), 10 * MIN);
  assert.equal(parseDuration('5 min'), 5 * MIN);
  assert.equal(parseDuration('90s'), 90_000);
  assert.equal(parseDuration('1h30min'), 90 * MIN);
  assert.equal(parseDuration('7'), 7 * MIN);
  for (const bad of [undefined, '', 'soon', '10 minutes', '10min later']) assert.equal(parseDuration(bad), null, bad);
});

test('the end time is that time on the same day', () => {
  const now = new Date(2026, 10, 15, 9, 0);
  assert.equal(parseEndTime('09:45', now), new Date(2026, 10, 15, 9, 45).getTime());
  for (const bad of [undefined, '9.45', '24:00', '09:60']) assert.equal(parseEndTime(bad, now), null, bad);
});

test('a phase runs from its remaining time to the next one and covers the slides after it', () => {
  const end = 1_000 * MIN;
  const slides = [slide(), slide('10min'), slide(), slide('5min'), slide()];
  assert.equal(phaseOf(slides, slides[0], end), null);
  assert.deepEqual(phaseOf(slides, slides[1], end), { start: end - 10 * MIN, end: end - 5 * MIN });
  assert.deepEqual(phaseOf(slides, slides[2], end), { start: end - 10 * MIN, end: end - 5 * MIN });
  assert.deepEqual(phaseOf(slides, slides[3], end), { start: end - 5 * MIN, end });
  assert.deepEqual(phaseOf(slides, slides[4], end), { start: end - 5 * MIN, end });
});

test('the timer follows the clock: green when early, red at the end, then counts the overrun', () => {
  const phase = { start: 10 * MIN, end: 15 * MIN };
  assert.deepEqual(timerView(phase, 7 * MIN), { text: '8:00', level: 0 });       // early: more time
  assert.deepEqual(timerView(phase, 10 * MIN), { text: '5:00', level: 0 });      // on time
  assert.deepEqual(timerView(phase, 12.5 * MIN), { text: '2:30', level: 0.5 });
  assert.deepEqual(timerView(phase, 15 * MIN), { text: '0:00', level: 1 });
  assert.deepEqual(timerView(phase, 16 * MIN + 5_000), { text: '+1:05', level: 1 });
});

test('before the timed slides: the bar turns orange in the last 5 minutes, then overruns', async () => {
  const { firstPhaseStart, leadView } = await load('src/core/phaseTimer.ts');
  const end = 1_000 * MIN;
  assert.equal(firstPhaseStart([slide(), slide('10min'), slide('5min')], end), end - 10 * MIN);
  assert.equal(firstPhaseStart([slide(), slide()], end), null);
  const start = 100 * MIN;
  assert.deepEqual(leadView(start, 90 * MIN), { level: 0, overrun: false });
  assert.deepEqual(leadView(start, 95 * MIN), { level: 0, overrun: false });
  assert.deepEqual(leadView(start, 97.5 * MIN), { level: 0.5, overrun: false });
  assert.deepEqual(leadView(start, 100 * MIN), { level: 1, overrun: false });
  assert.deepEqual(leadView(start, 101 * MIN), { level: 1, overrun: true });
});
