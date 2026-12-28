export function degreesToRadians(deg: number): number;
export function sliderCrank(input: { thetaRad: number; crankRadiusMm: number; rodLengthMm: number }): {
  crankPin: { x: number; y: number };
  pistonPin: { x: number; y: number };
  rodAngleRad: number;
  crankshaftRotationRad: number;
  pistonY: number;
  pistonStrokeMm: number;
};
