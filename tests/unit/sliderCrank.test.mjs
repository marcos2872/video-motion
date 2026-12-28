import test from "node:test";
import assert from "node:assert/strict";
import { degreesToRadians, sliderCrank } from "../../apps/remotion/src/motion/sliderCrank.js";

const R = 40;
const L = 140;

test("slider_crank: top dead centre at theta=0", () => {
  const kin = sliderCrank({ thetaRad: 0, crankRadiusMm: R, rodLengthMm: L });
  assert.equal(kin.crankPin.x, 0);
  assert.ok(Math.abs(kin.crankPin.y - R) < 1e-9);
  assert.ok(Math.abs(kin.pistonPin.y - (R + L)) < 1e-9);
  assert.ok(Math.abs(kin.rodAngleRad) < 1e-12);
  assert.ok(Math.abs(kin.crankshaftRotationRad) < 1e-12);
  assert.ok(Math.abs(kin.pistonStrokeMm) < 1e-9);
});

test("slider_crank: bottom dead centre at theta=pi", () => {
  const kin = sliderCrank({ thetaRad: Math.PI, crankRadiusMm: R, rodLengthMm: L });
  assert.ok(Math.abs(kin.crankPin.x) < 1e-9);
  assert.ok(Math.abs(kin.crankPin.y + R) < 1e-9);
  assert.ok(Math.abs(kin.pistonPin.y - (L - R)) < 1e-9);
  assert.ok(Math.abs(kin.pistonStrokeMm - 2 * R) < 1e-9);
  assert.ok(Math.abs(kin.crankshaftRotationRad + Math.PI) < 1e-9);
});

test("slider_crank: quadrant check and rigid rod length across a full cycle", () => {
  for (let deg = 0; deg <= 720; deg += 3) {
    const thetaRad = degreesToRadians(deg);
    const kin = sliderCrank({ thetaRad, crankRadiusMm: R, rodLengthMm: L });
    const dx = kin.pistonPin.x - kin.crankPin.x;
    const dy = kin.pistonPin.y - kin.crankPin.y;
    assert.ok(Math.abs(Math.hypot(dx, dy) - L) < 1e-9, `rod length broken at ${deg}deg`);
    assert.ok(kin.pistonPin.y >= L - R - 1e-9, `piston past BDC at ${deg}deg`);
    assert.ok(kin.pistonPin.y <= L + R + 1e-9, `piston past TDC at ${deg}deg`);
    // applying the rod rotation to local +Y must reach the piston pin
    const endX = kin.crankPin.x - Math.sin(kin.rodAngleRad) * L;
    const endY = kin.crankPin.y + Math.cos(kin.rodAngleRad) * L;
    assert.ok(Math.abs(endX - kin.pistonPin.x) < 1e-9);
    assert.ok(Math.abs(endY - kin.pistonPin.y) < 1e-9);
  }
});

test("slider_crank: deterministic output for identical inputs", () => {
  const a = sliderCrank({ thetaRad: 1.2345, crankRadiusMm: R, rodLengthMm: L });
  const b = sliderCrank({ thetaRad: 1.2345, crankRadiusMm: R, rodLengthMm: L });
  assert.deepEqual(a, b);
});
