import assert from 'node:assert/strict';
import test from 'node:test';
import {ANKLE, THIGH, halfStep, walkDistance, walkPose} from '../engine/character/pose.ts';

const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`);

test('pé de apoio fica no chão e não desliza', () => {
  const planted = new Map<number, number>();
  for (let i = 0; i < 600; i++) {
    const t = i / 200;
    const {n} = halfStep(t);
    const pose = walkPose(t);
    const stance = n % 2 === 0 ? pose.near : pose.far;
    near(stance.ankle.y, -ANKLE);
    const world = walkDistance(t) + stance.ankle.x;
    near(world, planted.get(n) ?? world);
    planted.set(n, world);
  }
});

test('ossos mantêm o comprimento e nenhum pé atravessa o chão', () => {
  for (let i = 0; i < 400; i++) {
    const pose = walkPose(i / 200);
    for (const leg of [pose.near, pose.far]) {
      near(Math.hypot(leg.knee.x - pose.hip.x, leg.knee.y - pose.hip.y), THIGH);
      near(Math.hypot(leg.ankle.x - leg.knee.x, leg.ankle.y - leg.knee.y), THIGH);
      assert.ok(leg.ankle.y <= -ANKLE + 1e-6);
    }
  }
});
