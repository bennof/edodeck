import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './load.mjs';
const { createCountdown } = await load('src/core/countdown.ts');
test('countdown starts on activation, advances once, cancels on leaving and restarts on each entry', () => {
  const original = { setInterval: globalThis.setInterval, clearInterval: globalThis.clearInterval, now: Date.now };
  let tick, now = 0, advanced = 0;
  globalThis.setInterval = fn => { tick = fn; return 1; };
  globalThis.clearInterval = () => { tick = undefined; };
  Date.now = () => now;
  const element = () => ({ children: [], append(...nodes) { this.children.push(...nodes); }, setAttribute() {}, addEventListener(type, fn) { this[type] = fn; }, removeEventListener() {}, remove() {} });
  const slide = { ...element(), dataset: { countdown: '10' }, ownerDocument: { createElement: element }, closest: () => null };
  try {
    const countdown = createCountdown([slide], () => advanced++);
    const [output] = slide.children[0].children;
    countdown.activate(slide); assert.equal(typeof tick, 'function'); assert.equal(output.textContent, '10');
    assert.equal(slide.children[0].children.length, 1);
    now = 4000; tick(); assert.equal(output.textContent, '6');
    now = 10000; tick(); assert.equal(advanced, 1); assert.equal(tick, undefined);
    now = 20000; countdown.activate(slide); assert.equal(output.textContent, '10'); assert.equal(typeof tick, 'function');
    now = 25000; tick(); assert.equal(output.textContent, '5');
    countdown.stop(); assert.equal(advanced, 1);
    countdown.destroy();
    const other = createCountdown([slide], () => advanced++);
    other.activate(slide);
    other.stop(); assert.equal(tick, undefined); assert.equal(advanced, 1); other.destroy();
  } finally { Object.assign(globalThis, { setInterval: original.setInterval, clearInterval: original.clearInterval }); Date.now = original.now; }
});
