export function degreesToRadians(deg) {
  return (deg * Math.PI) / 180;
}

// Deterministic slider-crank kinematics. θ = 0 puts the crank pin at +Y and the
// piston at its farthest point (top dead centre). All lengths are millimetres.
export function sliderCrank({ thetaRad, crankRadiusMm, rodLengthMm }) {
  const crankX = crankRadiusMm * Math.sin(thetaRad);
  const crankY = crankRadiusMm * Math.cos(thetaRad);
  const driveY = Math.sqrt(rodLengthMm * rodLengthMm - crankX * crankX);
  const pistonY = crankY + driveY;
  return {
    crankPin: { x: crankX, y: crankY },
    pistonPin: { x: 0, y: pistonY },
    // rotation of the rod (local +Y) about Z so its small end reaches the piston pin
    rodAngleRad: Math.atan2(crankX, driveY),
    crankshaftRotationRad: -thetaRad,
    pistonY,
    pistonStrokeMm: crankRadiusMm + rodLengthMm - pistonY,
  };
}
