import test from "node:test";
import assert from "node:assert/strict";
import { cubicBezier, evaluate } from "../easing.js";
import { presets } from "../presets.js";
const preset = id => presets.find(p => p.id === id);
test("All curves have exact shared start and end positions", () => {
  for(const p of presets){assert.equal(evaluate(p,0),0);assert.equal(evaluate(p,1),1);}
});
test("Bezier time inversion preserves a straight line with non-uniform control spacing", () => {
  for(const t of [0.01,0.2,0.5,0.8,0.99]) assert.ok(Math.abs(cubicBezier(t,[0.9,0.9,0.95,0.95])-t)<1e-7);
});
test("Ease in is behind linear and ease out is ahead at the same time", () => {
  assert.ok(evaluate(preset("ease-in"),0.5)<0.5);assert.ok(evaluate(preset("ease-out"),0.5)>0.5);
});
test("Symmetric curves meet the midpoint at half time", () => {
  assert.ok(Math.abs(evaluate(preset("ease-in-out"),0.5)-0.5)<1e-7);
  assert.ok(Math.abs(evaluate(preset("custom"),0.5)-0.5)<1e-7);
});
test("Back curves preserve negative progress and overshoot", () => {
  const values = id => Array.from({length:101},(_,i)=>evaluate(preset(id),i/100));
  assert.ok(Math.min(...values("ease-in-back"))<0);
  assert.ok(Math.max(...values("ease-out-back"))>1);
  assert.ok(Math.min(...values("ease-in-out-back"))<0);assert.ok(Math.max(...values("ease-in-out-back"))>1);
});
test("Hold waits until the next keyframe rather than moving partway", () => {
  assert.equal(evaluate(preset("hold"),0.999999),0);assert.equal(evaluate(preset("hold"),1),1);
});
test("Invalid X values are rejected while Y outside 0–1 remains valid", () => {
  assert.throws(()=>cubicBezier(0.5,[-0.1,0,1,1]),RangeError);
  assert.throws(()=>cubicBezier(0.5,[0,0,1.1,1]),RangeError);
  assert.ok(Number.isFinite(cubicBezier(0.5,[0.3,-0.5,0.7,1.5])));
});
