import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './load.mjs';
const { nearestCorner, nextCamera } = await load('src/features/camera.ts');

test('the camera picture settles in the nearest corner', () => {
  assert.equal(nearestCorner(0.1, 0.2), 'tl');
  assert.equal(nearestCorner(0.9, 0.2), 'tr');
  assert.equal(nearestCorner(0.2, 0.8), 'bl');
  assert.equal(nearestCorner(0.7, 0.6), 'br');
  assert.equal(nearestCorner(-0.5, 1.4), 'bl'); // swiped past the edge
});

test('switching goes through the cameras and starts over', () => {
  assert.equal(nextCamera(['a', 'b', 'c'], 'a'), 'b');
  assert.equal(nextCamera(['a', 'b', 'c'], 'c'), 'a');
  assert.equal(nextCamera(['a', 'b'], 'gone'), 'a');
  assert.equal(nextCamera(['a'], undefined), 'a');
  assert.equal(nextCamera([], 'a'), undefined);
});
