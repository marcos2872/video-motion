import React from "react";

export const LENS_TOPIC = /antirreflexo|anti-reflexo|lente|óptica|otica/i;

const arrowPoly = (x: number, y: number, angleDeg: number, size = 12) => {
  const a = (angleDeg * Math.PI) / 180;
  const p2 = [x - size * Math.cos(a - 0.45), y - size * Math.sin(a - 0.45)];
  const p3 = [x - size * Math.cos(a + 0.45), y - size * Math.sin(a + 0.45)];
  return `${x.toFixed(1)},${y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)} ${p3[0].toFixed(1)},${p3[1].toFixed(1)}`;
};

const flowOffset = (time: number, speed: number, dash: string) => {
  const period = dash.split(/\s+/).map(Number).filter((n) => Number.isFinite(n) && n > 0).reduce((a, b) => a + b, 0) || 20;
  return -((time * speed) % period);
};

export const LensHookGraphic: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const time = frame / (fps || 30);
  const wave = (speed: number, delay = 0) => 0.42 + 0.52 * (0.5 + 0.5 * Math.sin(time * speed - delay));
  const layerColors = ["#FFB454", "#7fb2ff", "#9be0a8", "#c79bff"];
  const rays = [
    { y: 250, front: 445, rear: 515 },
    { y: 340, front: 423, rear: 537 },
    { y: 430, front: 415, rear: 545 },
    { y: 520, front: 423, rear: 537 },
  ];
  const incidentDash = "24 16";
  const transmittedDash = "24 14";
  const residualDash = "12 10";
  return (
    <svg viewBox="0 0 900 780" width="100%" style={{ display: "block", height: "auto" }} xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Lente biconvexa com raios de luz incidentes, reflexo fraco e luz transmitida; camadas antirreflexo ultrafinas pulsam nas duas faces.">
      <rect x="12" y="12" width="876" height="756" rx="36" fill="#111722" stroke="#263247" strokeWidth="2" />
      <text x="56" y="78" fontFamily="ui-monospace, Menlo, monospace" fontSize="20" letterSpacing="2.4" fill="#FFB454">CORTE ÓPTICO · CAMADAS NANOMÉTRICAS</text>
      <path d="M480 170 Q 350 400 480 630 Q 610 400 480 170 Z" fill="rgba(127,178,255,0.12)" stroke="#7fb2ff" strokeWidth="4" />
      <path d="M480 205 Q 392 400 480 595" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="3" />
      {[0, 1, 2, 3].map((k) => {
        const off = 8 * (k + 1);
        const op = wave(2.1, k * 0.82).toFixed(3);
        return (
          <g key={`hook-layer-${k}`} opacity={op}>
            <path d={`M480 170 Q ${350 - off} 400 480 630`} fill="none" stroke={layerColors[k]} strokeWidth="3.4" />
            <path d={`M480 170 Q ${610 + off} 400 480 630`} fill="none" stroke={layerColors[k]} strokeWidth="3.4" />
          </g>
        );
      })}
      <text x="72" y="214" fontFamily="ui-sans-serif, system-ui, sans-serif" fontSize="21" fontWeight="600" fill="#FFB454">luz incidente</text>
      <text x="828" y="214" textAnchor="end" fontFamily="ui-sans-serif, system-ui, sans-serif" fontSize="21" fontWeight="600" fill="#9be0a8">luz transmitida</text>
      {rays.map((r, i) => (
        <g key={`hook-ray-${i}`}>
          <path d={`M70 ${r.y} L${r.front - 2} ${r.y}`} fill="none" stroke="#FFB454" strokeWidth="4.5" strokeLinecap="round" strokeDasharray={incidentDash} strokeDashoffset={flowOffset(time, 180, incidentDash)} />
          <polygon points={arrowPoly(r.front - 2, r.y, 0, 12)} fill="#FFB454" />
          <circle cx={r.front} cy={r.y} r="6" fill="#FFB454" opacity={0.4 + 0.5 * (0.5 + 0.5 * Math.sin(time * 2.6 - i * 0.5))} />
          <path d={`M${r.rear + 2} ${r.y} L830 ${r.y}`} fill="none" stroke="#9be0a8" strokeWidth="4.2" strokeLinecap="round" strokeDasharray={transmittedDash} strokeDashoffset={flowOffset(time, 200, transmittedDash)} opacity="0.92" />
          <polygon points={arrowPoly(830, r.y, 0, 11)} fill="#9be0a8" />
        </g>
      ))}
      {[
        { x1: 445, y1: 250, x2: 265, y2: 183, angle: 200 },
        { x1: 423, y1: 340, x2: 268, y2: 285, angle: 200 },
      ].map((r, i) => (
        <g key={`hook-residual-${i}`}>
          <path d={`M${r.x1} ${r.y1} L${r.x2} ${r.y2}`} fill="none" stroke="#ff8a5c" strokeWidth="3" strokeLinecap="round" strokeDasharray={residualDash} strokeDashoffset={flowOffset(time, 120, residualDash)} opacity="0.72" />
          <polygon points={arrowPoly(r.x2, r.y2, r.angle, 11)} fill="#ff8a5c" opacity="0.85" />
        </g>
      ))}
      <rect x="96" y="664" width="320" height="66" rx="18" fill="rgba(255,138,92,0.10)" stroke="#ff8a5c" strokeWidth="2" />
      <text x="256" y="703" textAnchor="middle" fontFamily="ui-sans-serif, system-ui, sans-serif" fontSize="20" fontWeight="650" fill="#ff8a5c">≈4% refletido por face</text>
      <rect x="484" y="664" width="320" height="66" rx="18" fill="rgba(155,224,168,0.10)" stroke="#9be0a8" strokeWidth="2" />
      <text x="644" y="703" textAnchor="middle" fontFamily="ui-sans-serif, system-ui, sans-serif" fontSize="20" fontWeight="650" fill="#9be0a8">93–97% transmitida</text>
    </svg>
  );
};

export const LensSummaryGraphic: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const time = frame / (fps || 30);
  const wave = (speed: number, delay = 0) => 0.42 + 0.52 * (0.5 + 0.5 * Math.sin(time * speed - delay));
  const layerColors = ["#FFB454", "#7fb2ff", "#9be0a8", "#c79bff"];
  const rays = [
    { y: 170, front: 433, rear: 507 },
    { y: 230, front: 411, rear: 529 },
    { y: 290, front: 416, rear: 524 },
    { y: 345, front: 442, rear: 498 },
  ];
  const incidentDash = "22 14";
  const transmittedDash = "22 14";
  const residualDash = "10 10";
  return (
    <svg viewBox="0 0 900 560" width="100%" style={{ display: "block", height: "auto" }} xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Síntese do efeito antirreflexo: camadas ultrafinas nas duas faces, raios transmitidos e reflexo residual, com barras comparando 92% sem tratamento e 93 a 97% com antirreflexo.">
      <rect x="12" y="12" width="876" height="536" rx="34" fill="#111722" stroke="#263247" strokeWidth="2" />
      <text x="46" y="58" fontFamily="ui-monospace, Menlo, monospace" fontSize="19" letterSpacing="2.2" fill="#FFB454">LENTE COM ANTIRREFLEXO · SÍNTESE</text>
      <text x="46" y="98" fontFamily="ui-sans-serif, system-ui, sans-serif" fontSize="18" fontWeight="600" fill="#FFB454">luz incidente</text>
      <text x="286" y="98" fontFamily="ui-sans-serif, system-ui, sans-serif" fontSize="18" fontWeight="600" fill="#ff8a5c">reflexo residual</text>
      <text x="854" y="98" textAnchor="end" fontFamily="ui-sans-serif, system-ui, sans-serif" fontSize="18" fontWeight="600" fill="#9be0a8">93–97% transmitida</text>
      <path d="M470 120 Q 350 250 470 380 Q 590 250 470 120 Z" fill="rgba(127,178,255,0.12)" stroke="#7fb2ff" strokeWidth="4" />
      <path d="M470 148 Q 385 250 470 352" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="2.5" />
      {[0, 1, 2, 3].map((k) => {
        const off = 7 * (k + 1);
        const op = wave(2.1, k * 0.82).toFixed(3);
        return (
          <g key={`summary-layer-${k}`} opacity={op}>
            <path d={`M470 120 Q ${350 - off} 250 470 380`} fill="none" stroke={layerColors[k]} strokeWidth="3" />
            <path d={`M470 120 Q ${590 + off} 250 470 380`} fill="none" stroke={layerColors[k]} strokeWidth="3" />
          </g>
        );
      })}
      {rays.map((r, i) => (
        <g key={`summary-ray-${i}`}>
          <path d={`M48 ${r.y} L${r.front - 2} ${r.y}`} fill="none" stroke="#FFB454" strokeWidth="4" strokeLinecap="round" strokeDasharray={incidentDash} strokeDashoffset={flowOffset(time, 190, incidentDash)} />
          <polygon points={arrowPoly(r.front - 2, r.y, 0, 11)} fill="#FFB454" />
          <circle cx={r.front} cy={r.y} r="5" fill="#FFB454" opacity={0.4 + 0.5 * (0.5 + 0.5 * Math.sin(time * 2.6 - i * 0.5))} />
          <path d={`M${r.rear + 2} ${r.y} L852 ${r.y}`} fill="none" stroke="#9be0a8" strokeWidth="3.8" strokeLinecap="round" strokeDasharray={transmittedDash} strokeDashoffset={flowOffset(time, 210, transmittedDash)} opacity="0.92" />
          <polygon points={arrowPoly(852, r.y, 0, 10)} fill="#9be0a8" />
        </g>
      ))}
      {[
        { x1: 433, y1: 170, x2: 320, y2: 126, angle: 201 },
        { x1: 411, y1: 230, x2: 300, y2: 188, angle: 201 },
      ].map((r, i) => (
        <g key={`summary-residual-${i}`}>
          <path d={`M${r.x1} ${r.y1} L${r.x2} ${r.y2}`} fill="none" stroke="#ff8a5c" strokeWidth="2.6" strokeLinecap="round" strokeDasharray={residualDash} strokeDashoffset={flowOffset(time, 130, residualDash)} opacity="0.7" />
          <polygon points={arrowPoly(r.x2, r.y2, r.angle, 10)} fill="#ff8a5c" opacity="0.85" />
        </g>
      ))}
      <text x="46" y="430" fontFamily="ui-sans-serif, system-ui, sans-serif" fontSize="20" fill="#9BA9BC">Sem tratamento</text>
      <text x="854" y="430" textAnchor="end" fontFamily="ui-monospace, Menlo, monospace" fontSize="22" fontWeight="700" fill="#F2EDE3">92%</text>
      <rect x="46" y="442" width="808" height="22" rx="11" fill="#1b2637" stroke="#263247" strokeWidth="2" />
      <rect x="46" y="442" width={808 * 0.92} height="22" rx="11" fill="#7b8698" />
      <rect x={46 + 808 * 0.92} y="442" width={808 * 0.08} height="22" rx="11" fill="#d9534f" opacity="0.75" />
      <text x="46" y="496" fontFamily="ui-sans-serif, system-ui, sans-serif" fontSize="20" fontWeight="650" fill="#9be0a8">Com antirreflexo</text>
      <text x="854" y="496" textAnchor="end" fontFamily="ui-monospace, Menlo, monospace" fontSize="22" fontWeight="700" fill="#9be0a8">93–97%</text>
      <rect x="46" y="508" width="808" height="22" rx="11" fill="#1b2637" stroke="#263247" strokeWidth="2" />
      <rect x="46" y="508" width={808 * 0.93} height="22" rx="11" fill="#2f6b4f" />
      <rect x={46 + 808 * 0.93} y="508" width={808 * 0.04} height="22" fill="#9be0a8" opacity={wave(2.6, 0.4).toFixed(3)} />
      <rect x={46 + 808 * 0.97} y="508" width={808 * 0.03} height="22" rx="11" fill="#FFB454" opacity="0.55" />
    </svg>
  );
};
