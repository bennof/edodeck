import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './load.mjs';
const { registerMount, handleMounts } = await load('src/core/mounts.ts');
test('separate decks mount independently and teardown permits remounting', () => {
  let mounted = 0, unmounted = 0;
  registerMount('test', { mount: () => mounted++, unmount: () => unmounted++ });
  const slide = () => ({ querySelectorAll: () => [{ dataset: { scriptId: 'test' } }] });
  const first = [slide()], second = [slide()];
  handleMounts(first, 0); handleMounts(second, 0); handleMounts(first, 0);
  assert.equal(mounted, 2);
  handleMounts(first, -1); assert.equal(unmounted, 1);
  handleMounts(second, 0); assert.equal(mounted, 2);
  handleMounts(first, 0); assert.equal(mounted, 3);
  handleMounts(first, -1); handleMounts(second, -1); assert.equal(unmounted, 3);
});
const { createAutoAdvance } = await load('src/core/autoAdvance.ts');
test('invalid slide durations do not schedule animation frames', () => {
  const timerRing = { classList: { remove() {}, add() { throw new Error('unexpected timer'); } } };
  const timerFill = { style: {} };
  const timer = createAutoAdvance(timerRing, timerFill, () => assert.fail('unexpected advance'));
  for (const duration of ['-1', 'Infinity', 'NaN', '100junk', '0', '2147483648']) timer.start({ dataset: { duration } });
});
