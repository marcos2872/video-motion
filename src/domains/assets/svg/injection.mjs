// Bespoke technical SVG diagrams for "Como funciona a injeção eletrônica".
// Every explanatory scene animates its working parts through data-anim hooks
// consumed by AnimatedSvg in apps/remotion/src/components/AnimatedSvg.tsx:
//   spin | pulse | flow | oscillate
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const theme = JSON.parse(readFileSync(join(HERE, "../../../../templates/styles/tech_dark.json"), "utf8")).colors;

const MONO = 'font-family="ui-monospace, Menlo, monospace"';
const SANS = 'font-family="ui-sans-serif, system-ui, sans-serif"';
const SERIF = 'font-family="Georgia, serif"';

const K = {
  page: theme.page,
  card: theme.card,
  panel: "#121A26",
  panel2: "#0C131F",
  deeper: "#090E16",
  face: theme.face,
  hi: theme.hi,
  mid: theme.mid,
  lo: theme.lo,
  line: theme.line,
  blue: "#7FB2FF",
  green: "#9BE0A8",
  red: "#FF8A5C",
  violet: "#C79BFF",
  copper: "#D98B52",
  steel: "#8FA3BF",
  steelHi: "#D6E1F0",
  steelLo: "#33445C",
  gas: "#FFB454",
  air: "#7FB2FF",
};

function escapeXml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function wrap(text, maxChars) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = "";
  for (const word of words) {
    if (!line) line = word;
    else if (line.length + 1 + word.length <= maxChars) line += ` ${word}`;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function isInjectionTopic(topic = "") {
  return /inje[cç][aã]o/i.test(String(topic));
}

function T(x, y, str, o = {}) {
  const { size = 18, fill = K.mid, anchor = "start", weight = 400, mono = false, spacing = null, opacity = null, serif = false } = o;
  const fam = serif ? SERIF : mono ? MONO : SANS;
  const attrs = [
    `x="${x}"`,
    `y="${y}"`,
    fam,
    `font-size="${size}"`,
    weight !== 400 ? `font-weight="${weight}"` : "",
    `fill="${fill}"`,
    anchor !== "start" ? `text-anchor="${anchor}"` : "",
    spacing ? `letter-spacing="${spacing}"` : "",
    opacity !== null ? `opacity="${opacity}"` : "",
  ].filter(Boolean).join(" ");
  return `<text ${attrs}>${escapeXml(str)}</text>`;
}

function flowPath(d, o = {}) {
  const { stroke = K.blue, width = 3, dash = "9 11", speed = 55, opacity = 1 } = o;
  return [
    `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width + 2}" stroke-linecap="round" opacity="${(0.14 * opacity).toFixed(2)}"/>`,
    `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" data-anim="flow" data-dash="${dash}" data-flow="${speed}" opacity="${opacity}"/>`,
  ].join("");
}

function tip(x, y, angleDeg, color, size = 11) {
  const a = (angleDeg * Math.PI) / 180;
  const p2x = x - Math.cos(a + 0.46) * size;
  const p2y = y - Math.sin(a + 0.46) * size;
  const p3x = x - Math.cos(a - 0.46) * size;
  const p3y = y - Math.sin(a - 0.46) * size;
  return `<path d="M${x.toFixed(1)} ${y.toFixed(1)} L${p2x.toFixed(1)} ${p2y.toFixed(1)} L${p3x.toFixed(1)} ${p3y.toFixed(1)} Z" fill="${color}"/>`;
}

function arrow(x1, y1, x2, y2, o = {}) {
  const { stroke = K.face, width = 3, dash = "8 10", speed = 58, size = 11 } = o;
  const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  const a = (angle * Math.PI) / 180;
  const ex = x2 - Math.cos(a) * size * 0.7;
  const ey = y2 - Math.sin(a) * size * 0.7;
  return flowPath(`M${x1} ${y1} L${ex.toFixed(1)} ${ey.toFixed(1)}`, { stroke, width, dash, speed }) + tip(x2, y2, angle, stroke, size);
}

function pulse(delay = 0, period = 4, min = 0.45) {
  return `data-anim="pulse" data-delay="${delay}" data-period="${period}" data-min="${min}"`;
}

function dotPulse(x, y, r, fill, delay = 0, period = 4, min = 0.35) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${pulse(delay, period, min)}/>`;
}

function defs(uid) {
  return `<defs>
<linearGradient id="${uid}metal" x1="0" y1="0" x2="1" y2="0">
  <stop offset="0" stop-color="#142131"/><stop offset="0.2" stop-color="#58718f"/><stop offset="0.44" stop-color="#2a3b53"/><stop offset="0.72" stop-color="#182739"/><stop offset="1" stop-color="#0b131f"/>
</linearGradient>
<linearGradient id="${uid}metalHi" x1="0" y1="0" x2="1" y2="0">
  <stop offset="0" stop-color="#9cb0ca"/><stop offset="0.5" stop-color="#5e7694"/><stop offset="1" stop-color="#31445e"/>
</linearGradient>
<linearGradient id="${uid}copper" x1="0" y1="0" x2="1" y2="0">
  <stop offset="0" stop-color="#a85f2c"/><stop offset="0.5" stop-color="#ffb26b"/><stop offset="1" stop-color="#7d4319"/>
</linearGradient>
<linearGradient id="${uid}pipe" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#33465f"/><stop offset="0.45" stop-color="#1a2738"/><stop offset="1" stop-color="#0b131f"/>
</linearGradient>
<linearGradient id="${uid}steelV" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#7288a4"/><stop offset="0.4" stop-color="#3a4d66"/><stop offset="1" stop-color="#1a2636"/>
</linearGradient>
<radialGradient id="${uid}glow" cx="0.5" cy="0.5" r="0.5">
  <stop offset="0" stop-color="#ffb454" stop-opacity="0.55"/><stop offset="1" stop-color="#ffb454" stop-opacity="0"/>
</radialGradient>
<radialGradient id="${uid}blueGlow" cx="0.5" cy="0.5" r="0.5">
  <stop offset="0" stop-color="#7fb2ff" stop-opacity="0.42"/><stop offset="1" stop-color="#7fb2ff" stop-opacity="0"/>
</radialGradient>
<radialGradient id="${uid}hot" cx="0.5" cy="0.62" r="0.6">
  <stop offset="0" stop-color="#ffe09a" stop-opacity="0.92"/><stop offset="0.42" stop-color="#ffb454" stop-opacity="0.6"/><stop offset="1" stop-color="#ff6a3c" stop-opacity="0"/>
</radialGradient>
</defs>`;
}

function shell({ uid, eyebrow, title, subtitle, footer }) {
  const parts = [defs(uid)];
  parts.push(`<rect width="1000" height="1000" fill="${K.page}"/>`);
  for (let x = 100; x <= 900; x += 100) {
    parts.push(`<path d="M${x} 280 V900" stroke="${K.line}" stroke-width="1" opacity="0.26"/>`);
  }
  for (let y = 300; y <= 900; y += 100) {
    parts.push(`<path d="M72 ${y} H928" stroke="${K.line}" stroke-width="1" opacity="0.26"/>`);
  }
  parts.push(`<rect x="44" y="44" width="912" height="912" rx="34" fill="${K.card}" stroke="${K.line}" stroke-width="2"/>`);
  parts.push(T(88, 94, eyebrow, { size: 19, fill: K.face, mono: true, spacing: 2.4 }));
  const lines = wrap(title, 26).slice(0, 2);
  lines.forEach((line, i) => parts.push(T(88, 146 + i * 48, line, { size: 44, fill: K.hi, weight: 700, serif: true })));
  const subY = 146 + (lines.length - 1) * 48 + 38;
  if (subtitle) parts.push(T(88, subY, subtitle, { size: 21, fill: K.mid }));
  parts.push(`<path d="M88 ${subY + 14} H912" stroke="${K.line}" stroke-width="1.5" opacity="0.85"/>`);
  if (footer) parts.push(T(88, 930, footer, { size: 12.5, fill: K.lo, mono: true, spacing: 0.4 }));
  parts.push(T(912, 930, "INJEÇÃO ELETRÔNICA", { size: 12, fill: K.lo, mono: true, spacing: 0.8, anchor: "end" }));
  return parts;
}

// ---------------------------------------------------------------------------
// Injector cutaway in local coordinates: connector y -30..0, body 0..240,
// nozzle 236..272. Wrap in translate(cx, topY) scale(s). Moving group lifts the
// needle/armature upward when the coil is energized.
// ---------------------------------------------------------------------------
function injectorCutaway(uid, cx, topY, s = 1, o = {}) {
  const { coilPulse = true, needleAmp = -18, needleTurns = 4, label = true } = o;
  const pins = [];
  for (const px of [-17, 17]) {
    pins.push(`<rect x="${px - 3}" y="-40" width="6" height="14" rx="2" fill="${K.steelHi}" stroke="#6e83a0" stroke-width="1"/>`);
  }
  const coilBands = [];
  for (let i = 0; i < 5; i += 1) {
    const y = 54 + i * 17;
    coilBands.push(`<rect x="-47" y="${y}" width="29" height="11" rx="4" fill="url(#${uid}copper)" stroke="#844a20" stroke-width="1"/>`);
    coilBands.push(`<rect x="18" y="${y}" width="29" height="11" rx="4" fill="url(#${uid}copper)" stroke="#844a20" stroke-width="1"/>`);
  }
  const coilWrap = coilPulse
    ? `<g ${pulse(0.1, 4.5, 0.55)}>${coilBands.join("")}</g>`
    : coilBands.join("");
  const moving = [
    `<rect x="-24" y="114" width="48" height="30" rx="7" fill="url(#${uid}metalHi)" stroke="#93a8c4" stroke-width="2"/>`,
    `<rect x="-5" y="144" width="10" height="96" fill="#cfdbea" stroke="#7f93ad" stroke-width="1"/>`,
    `<path d="M-7 240 L7 240 L0 258 Z" fill="#e6eef8" stroke="#8ea2bd" stroke-width="1"/>`,
  ].join("");
  const spring = `<path d="M-13 96 L13 101 L-13 106 L13 111 L-13 116 L13 121 L-13 126 L13 131 L0 134" fill="none" stroke="#9bb0c8" stroke-width="2.4" stroke-linecap="round"/>`;
  const body = [
    `<rect x="-34" y="-30" width="68" height="32" rx="8" fill="#1b2738" stroke="${K.steelLo}" stroke-width="2"/>`,
    `<rect x="-20" y="-22" width="40" height="12" rx="4" fill="#0b131f" stroke="#3a4c66" stroke-width="1"/>`,
    pins.join(""),
    `<rect x="-68" y="0" width="136" height="240" rx="26" fill="url(#${uid}metal)" stroke="#5d7696" stroke-width="3"/>`,
    `<path d="M-53 18 V222" stroke="#a9bdd7" stroke-width="2" opacity="0.35"/>`,
    `<rect x="-48" y="18" width="96" height="204" rx="14" fill="#0a1019" stroke="#2c3d56" stroke-width="2"/>`,
    coilWrap,
    spring,
    `<g data-anim="oscillate" data-axis="y" data-amp="${needleAmp}" data-turns="${needleTurns}">${moving}</g>`,
    `<rect x="-31" y="238" width="62" height="18" rx="6" fill="url(#${uid}metalHi)" stroke="#7e93ae" stroke-width="2"/>`,
    `<rect x="-3" y="246" width="6" height="12" rx="2" fill="#04070c"/>`,
    `<path d="M-17 256 L17 256 L11 272 L-11 272 Z" fill="url(#${uid}metal)" stroke="#5d7696" stroke-width="2"/>`,
    `<rect x="-5" y="262" width="3" height="9" rx="1" fill="#04070c"/>`,
    `<rect x="3" y="262" width="3" height="9" rx="1" fill="#04070c"/>`,
    needleAmp !== 0 ? `<circle cx="0" cy="70" r="36" fill="url(#${uid}glow)" ${pulse(0.2, 4.5, 0.15)}/>` : "",
  ].join("");
  const labelSvg = label ? "" : "";
  return `<g transform="translate(${cx} ${topY}) scale(${s})">${body}${labelSvg}</g>`;
}

function engineStatusRow(parts, labels) {
  // small reusable footer for callouts (unused placeholder kept for symmetry)
  void labels;
  return parts;
}

// ---------------------------------------------------------------------------
// Scene 1 — Hook: ECU + fuel rail + solenoid injector + intake port + reluctor
// wheel spinning once per engine cycle.
// ---------------------------------------------------------------------------
function buildInjHook({ uid, title }) {
  const parts = shell({
    uid,
    eyebrow: "SISTEMA DE INJEÇÃO ELETRÔNICA · VISÃO GERAL",
    title,
    subtitle: "A cada volta do motor, a ECU decide quanto combustível injetar",
    footer: "FONTES · Bosch M-Motronic · Pearson/AutoTec · TotalEnergies",
  });

  // Fuel rail
  parts.push(`<rect x="372" y="290" width="548" height="32" rx="16" fill="url(#${uid}pipe)" stroke="#4d6584" stroke-width="2"/>`);
  parts.push(flowPath("M388 306 H904", { stroke: K.gas, width: 4, dash: "14 14", speed: 38 }));
  parts.push(T(372, 280, "COMBUSTÍVEL SOB PRESSÃO", { size: 14, fill: K.mid, mono: true, spacing: 1 }));
  parts.push(T(908, 280, "→ BICO", { size: 13, fill: K.face, mono: true, anchor: "end" }));

  // Injector
  parts.push(injectorCutaway(uid, 600, 352, 0.95, { needleAmp: -17, needleTurns: 4.5 }));

  // ECU module
  parts.push(`<rect x="84" y="340" width="268" height="188" rx="24" fill="${K.panel}" stroke="${K.face}" stroke-width="2.4"/>`);
  parts.push(T(106, 372, "ECU", { size: 24, fill: K.face, mono: true, weight: 700, spacing: 2 }));
  parts.push(T(106, 394, "central eletrônica", { size: 15, fill: K.mid }));
  parts.push(`<rect x="104" y="408" width="228" height="98" rx="14" fill="${K.panel2}" stroke="${K.line}" stroke-width="1.6"/>`);
  parts.push(`<rect x="196" y="420" width="84" height="58" rx="10" fill="#162236" stroke="${K.face}" stroke-width="2"/>`);
  parts.push(`<rect x="196" y="420" width="84" height="58" rx="10" fill="${K.face}" opacity="0.16" ${pulse(0.05, 4, 0.2)}/>`);
  parts.push(T(238, 456, "µP", { size: 26, fill: K.face, mono: true, weight: 700, anchor: "middle" }));
  for (let i = 0; i < 4; i += 1) {
    const px = 118 + i * 56;
    parts.push(dotPulse(px, 426, 5, i % 2 ? K.green : K.blue, 0.1 * i, 3.5, 0.3));
  }
  parts.push(flowPath("M116 490 H152 V478 H184 V490 H204", { stroke: K.blue, width: 2.6, dash: "6 8", speed: 62 }));
  parts.push(T(280, 494, "PULSO", { size: 12, fill: K.blue, mono: true, anchor: "end" }));

  // Command wire ECU -> injector coil
  parts.push(flowPath("M352 430 C 420 430, 486 344, 568 344", { stroke: K.face, width: 3.4, dash: "9 11", speed: 62 }));
  parts.push(tip(570, 344, 0, K.face, 11));
  parts.push(T(364, 472, "COMANDO ELÉTRICO", { size: 13, fill: K.face, mono: true }));

  // Reluctor wheel + sensor
  const wheelCx = 196;
  const wheelCy = 752;
  const teeth = [];
  for (let i = 0; i < 18; i += 1) {
    if (i === 3) continue; // missing-tooth reference gap
    teeth.push(`<rect x="${wheelCx - 4}" y="${wheelCy - 82}" width="8" height="16" rx="2" fill="${K.steel}" transform="rotate(${i * 20} ${wheelCx} ${wheelCy})"/>`);
  }
  parts.push(`<circle cx="${wheelCx}" cy="${wheelCy}" r="84" fill="url(#${uid}blueGlow)" opacity="0.5"/>`);
  const wheel = [
    `<circle cx="${wheelCx}" cy="${wheelCy}" r="66" fill="url(#${uid}metal)" stroke="#6a83a3" stroke-width="3"/>`,
    `<circle cx="${wheelCx}" cy="${wheelCy}" r="44" fill="#0d1622" stroke="#3d526f" stroke-width="2"/>`,
    `<circle cx="${wheelCx}" cy="${wheelCy}" r="18" fill="url(#${uid}metalHi)" stroke="#93a8c4" stroke-width="2"/>`,
    `<circle cx="${wheelCx}" cy="${wheelCy}" r="6" fill="${K.face}"/>`,
    teeth.join(""),
    `<path d="M${wheelCx} ${wheelCy} L${wheelCx + 38} ${wheelCy - 30}" stroke="${K.face}" stroke-width="4" stroke-linecap="round"/>`,
    `<circle cx="${wheelCx + 38}" cy="${wheelCy - 30}" r="6" fill="${K.face}"/>`,
  ];
  parts.push(`<g data-anim="spin" data-cx="${wheelCx}" data-cy="${wheelCy}" data-turns="2" data-direction="1">${wheel.join("")}</g>`);
  parts.push(`<rect x="282" y="730" width="30" height="44" rx="8" fill="#1b2a40" stroke="${K.blue}" stroke-width="2"/>`);
  parts.push(dotPulse(297, 752, 6, K.blue, 0.1, 3.2, 0.25));
  parts.push(flowPath("M297 728 C 262 656, 220 592, 200 532", { stroke: K.blue, width: 3, dash: "8 10", speed: 55 }));
  parts.push(T(196, 876, "RODA FÔNICA", { size: 14, fill: K.mid, mono: true, anchor: "middle", spacing: 1 }));
  parts.push(T(196, 896, "1 volta = referência de ciclo", { size: 14, fill: K.lo, anchor: "middle" }));
  parts.push(`<path d="M128 752 A 68 68 0 0 1 196 684" fill="none" stroke="${K.face}" stroke-width="2" stroke-dasharray="6 7" opacity="0.7"/>`);

  // Intake port duct under injector
  parts.push(`<rect x="404" y="696" width="500" height="84" rx="22" fill="${K.panel2}" stroke="${K.line}" stroke-width="2"/>`);
  parts.push(`<path d="M430 716 H770" stroke="${K.line}" stroke-width="1" opacity="0.7"/>`);
  parts.push(flowPath("M428 752 H520", { stroke: K.blue, width: 3.4, dash: "10 12", speed: 55 }));
  parts.push(T(430, 738, "AR", { size: 17, fill: K.blue, mono: true, weight: 700 }));
  // Spray cone inside/above duct
  const sprayTargets = [
    [538, 694],
    [566, 688],
    [594, 686],
    [622, 688],
    [650, 694],
  ];
  sprayTargets.forEach(([tx, ty], i) => {
    parts.push(flowPath(`M600 612 Q ${(600 + tx) / 2 + (i - 2) * 4} ${(612 + ty) / 2 - 10} ${tx} ${ty}`, { stroke: K.gas, width: 2.6, dash: "6 8", speed: 64 }));
    parts.push(dotPulse(tx, ty + 16, 4.2, K.gas, i * 0.12, 3.2, 0.25));
  });
  parts.push(T(682, 664, "NÉVOA FINA", { size: 13, fill: K.face, mono: true, spacing: 1.2 }));
  // intake valve at duct end
  const valveGroup = [
    `<rect x="788" y="612" width="12" height="106" rx="5" fill="url(#${uid}metalHi)" stroke="#7f93ad" stroke-width="1.5"/>`,
    `<rect x="760" y="708" width="68" height="14" rx="7" fill="url(#${uid}metal)" stroke="#7f93ad" stroke-width="1.5"/>`,
  ];
  parts.push(`<g data-anim="oscillate" data-axis="y" data-amp="6" data-turns="4">${valveGroup.join("")}</g>`);
  parts.push(T(794, 806, "VÁLVULA DE ADMISSÃO", { size: 12, fill: K.mid, mono: true, anchor: "middle", spacing: 0.8 }));
  // Mixture out arrow
  parts.push(arrow(646, 752, 744, 752, { stroke: K.gas, width: 3, dash: "9 10", speed: 55, size: 10 }));
  parts.push(T(700, 738, "MISTURA", { size: 13, fill: K.face, mono: true, anchor: "middle" }));

  // Callout injector label
  parts.push(`<path d="M668 470 H742" stroke="${K.mid}" stroke-width="1.4" opacity="0.8"/>`);
  parts.push(`<circle cx="668" cy="470" r="3.4" fill="${K.mid}"/>`);
  parts.push(T(750, 464, "BICO INJETOR", { size: 15, fill: K.hi, mono: true, weight: 700 }));
  parts.push(T(750, 484, "solenoide + agulha", { size: 14, fill: K.mid }));
  parts.push(T(750, 506, "abre com corrente", { size: 13, fill: K.face }));

  return parts.join("\n");
}

// ---------------------------------------------------------------------------
// Scene 2 — Sensors -> ECU -> Actuators
// ---------------------------------------------------------------------------
function sensorIcon(kind, cx, cy) {
  if (kind === "maf") {
    return [
      `<rect x="${cx - 17}" y="${cy - 12}" width="34" height="24" rx="6" fill="none" stroke="${K.blue}" stroke-width="2"/>`,
      `<path d="M${cx - 12} ${cy - 4} H${cx + 12}" stroke="${K.blue}" stroke-width="2" stroke-linecap="round"/>`,
      `<path d="M${cx - 12} ${cy + 4} H${cx + 12}" stroke="${K.blue}" stroke-width="2" stroke-linecap="round"/>`,
      tip(cx + 30, cy, 0, K.blue, 7),
    ].join("");
  }
  if (kind === "map") {
    return [
      `<path d="M${cx - 15} ${cy + 8} A 17 17 0 0 1 ${cx + 15} ${cy + 8}" fill="none" stroke="${K.face}" stroke-width="2.4"/>`,
      `<path d="M${cx} ${cy + 8} L${cx + 9} ${cy - 8}" stroke="${K.face}" stroke-width="2.2" stroke-linecap="round"/>`,
      `<circle cx="${cx}" cy="${cy + 8}" r="3" fill="${K.face}"/>`,
    ].join("");
  }
  if (kind === "tps") {
    return [
      `<path d="M${cx - 14} ${cy - 10} L${cx + 10} ${cy + 8}" stroke="${K.blue}" stroke-width="2.6" stroke-linecap="round" data-anim="oscillate" data-axis="y" data-amp="4" data-turns="3"/>`,
      `<circle cx="${cx + 11}" cy="${cy + 9}" r="4" fill="${K.blue}"/>`,
      `<path d="M${cx - 16} ${cy + 10} H${cx + 4}" stroke="${K.lo}" stroke-width="2"/>`,
    ].join("");
  }
  if (kind === "rpm") {
    const teeth = [];
    for (let i = 0; i < 8; i += 1) {
      teeth.push(`<rect x="${cx - 2}" y="${cy - 19}" width="4" height="6" rx="1" fill="${K.blue}" transform="rotate(${i * 45} ${cx} ${cy})"/>`);
    }
    return [
      `<g data-anim="spin" data-cx="${cx}" data-cy="${cy}" data-turns="2.5">`,
      `<circle cx="${cx}" cy="${cy}" r="13" fill="none" stroke="${K.blue}" stroke-width="2.2"/>`,
      `<circle cx="${cx}" cy="${cy}" r="4" fill="${K.blue}"/>`,
      `<path d="M${cx} ${cy} L${cx + 9} ${cy - 7}" stroke="${K.blue}" stroke-width="2.2"/>`,
      teeth.join(""),
      `</g>`,
    ].join("");
  }
  return [
    `<circle cx="${cx}" cy="${cy}" r="15" fill="none" stroke="${K.blue}" stroke-width="2.2"/>`,
    T(cx, cy + 6, "O₂", { size: 15, fill: K.blue, mono: true, weight: 700, anchor: "middle" }),
  ].join("");
}

function buildInjSensors({ uid }) {
  const parts = shell({
    uid,
    eyebrow: "FLUXO DE INFORMAÇÃO · SENSORES → ECU → ATUADORES",
    title: "Sensores → ECU → Atuadores",
    subtitle: "Sinais elétricos entram; o microprocessador comanda os atuadores",
    footer: "FONTES · Gauss TecGauss · Bosch M-Motronic",
  });

  parts.push(T(84, 286, "SENSORES", { size: 16, fill: K.blue, mono: true, spacing: 2, weight: 700 }));
  parts.push(T(716, 286, "ATUADORES", { size: 16, fill: K.face, mono: true, spacing: 2, weight: 700, anchor: "start" }));

  const sensors = [
    { label: "MAF", sub: "massa de ar", icon: "maf" },
    { label: "MAP", sub: "pressão do coletor", icon: "map" },
    { label: "TPS", sub: "posição da borboleta", icon: "tps" },
    { label: "Rotação", sub: "roda fônica", icon: "rpm" },
    { label: "Sonda λ", sub: "oxigênio no escape", icon: "o2" },
  ];
  const nodeX = 84;
  const nodeW = 226;
  const nodeH = 78;
  const sensorY = [300, 392, 484, 576, 668];
  const ecuPorts = [382, 440, 498, 556, 614];
  sensors.forEach((s, i) => {
    const y = sensorY[i];
    const cy = y + nodeH / 2;
    parts.push(`<rect x="${nodeX}" y="${y}" width="${nodeW}" height="${nodeH}" rx="18" fill="${K.panel}" stroke="${K.line}" stroke-width="1.8"/>`);
    parts.push(`<circle cx="${nodeX + 38}" cy="${cy}" r="23" fill="#16243a" stroke="${K.line}" stroke-width="1.6"/>`);
    parts.push(sensorIcon(s.icon, nodeX + 38, cy));
    parts.push(T(nodeX + 72, cy - 4, s.label, { size: 21, fill: K.hi, weight: 650 }));
    parts.push(T(nodeX + 72, cy + 19, s.sub, { size: 13.5, fill: K.mid, mono: true }));
    parts.push(dotPulse(nodeX + nodeW - 16, cy, 5, K.blue, i * 0.12, 3.6, 0.25));
    // signal wire to ECU
    const d = `M${nodeX + nodeW} ${cy} C ${nodeX + nodeW + 56} ${cy}, 372 ${ecuPorts[i]}, 430 ${ecuPorts[i]}`;
    parts.push(flowPath(d, { stroke: K.blue, width: 2.8, dash: "9 11", speed: 52 }));
    parts.push(`<circle cx="430" cy="${ecuPorts[i]}" r="4.5" fill="${K.blue}"/>`);
  });

  // ECU box
  parts.push(`<rect x="430" y="318" width="220" height="352" rx="26" fill="${K.panel}" stroke="${K.face}" stroke-width="2.6"/>`);
  parts.push(T(452, 352, "ECU", { size: 25, fill: K.face, mono: true, weight: 700, spacing: 2 }));
  parts.push(T(452, 376, "central eletrônica", { size: 14.5, fill: K.mid }));
  parts.push(`<rect x="448" y="392" width="184" height="256" rx="16" fill="${K.panel2}" stroke="${K.line}" stroke-width="1.6"/>`);
  // PCB traces
  parts.push(`<path d="M466 420 H478 V440 H500 M632 420 H620 V440 H598 M468 604 H500 V586 H520 M632 604 H600 V586 H580" fill="none" stroke="${K.line}" stroke-width="2"/>`);
  parts.push(`<rect x="478" y="424" width="124" height="104" rx="14" fill="#162236" stroke="${K.face}" stroke-width="2.3"/>`);
  parts.push(`<rect x="478" y="424" width="124" height="104" rx="14" fill="${K.face}" opacity="0.15" ${pulse(0.05, 4, 0.18)}/>`);
  parts.push(T(540, 474, "µP", { size: 34, fill: K.face, mono: true, weight: 700, anchor: "middle" }));
  parts.push(T(540, 498, "microprocessador", { size: 11, fill: K.mid, mono: true, anchor: "middle" }));
  // chip pins
  for (let i = 0; i < 4; i += 1) {
    const py = 440 + i * 22;
    parts.push(`<path d="M466 ${py} H478 M602 ${py} H614" stroke="${K.face}" stroke-width="2.4" stroke-linecap="round"/>`);
  }
  // waveform + LEDs
  parts.push(flowPath("M466 576 H492 V560 H522 V576 H560 V560 H596 V576 H618", { stroke: K.blue, width: 2.6, dash: "6 8", speed: 58 }));
  parts.push(dotPulse(496, 618, 6, K.blue, 0, 3.4, 0.25));
  parts.push(dotPulse(540, 618, 6, K.green, 0.14, 3.4, 0.25));
  parts.push(dotPulse(584, 618, 6, K.face, 0.28, 3.4, 0.25));
  parts.push(T(540, 652, "ADC → CÁLCULO → DRIVER", { size: 11.5, fill: K.lo, mono: true, anchor: "middle", spacing: 0.5 }));

  // Outputs
  const actuators = [
    { label: "Bico injetor", sub: "pulso de injeção", icon: "inj" },
    { label: "Bobina", sub: "faísca de ignição", icon: "coil" },
    { label: "Bomba", sub: "pressão de linha", icon: "pump" },
  ];
  const actX = 704;
  const actW = 220;
  const actH = 96;
  const actY = [300, 462, 624];
  const outPorts = [350, 510, 670];
  actuators.forEach((a, i) => {
    const y = actY[i];
    const cy = y + actH / 2;
    const ic = actX + 42;
    parts.push(`<rect x="${actX}" y="${y}" width="${actW}" height="${actH}" rx="20" fill="${K.panel}" stroke="${K.line}" stroke-width="1.8"/>`);
    parts.push(`<rect x="${actX + 8}" y="${y + 10}" width="70" height="${actH - 20}" rx="14" fill="#16243a" stroke="${K.line}" stroke-width="1.4"/>`);
    if (a.icon === "inj") {
      parts.push(`<rect x="${ic - 7}" y="${y + 22}" width="14" height="30" rx="4" fill="url(#${uid}metal)" stroke="${K.steel}" stroke-width="1.4"/>`);
      parts.push(`<rect x="${ic - 10}" y="${y + 52}" width="20" height="8" rx="2" fill="${K.steel}"/>`);
      for (let j = -1; j <= 1; j += 1) {
        parts.push(flowPath(`M${ic} ${y + 62} L${ic + j * 12} ${y + 80}`, { stroke: K.gas, width: 2.2, dash: "5 6", speed: 70 }));
      }
      parts.push(dotPulse(ic, y + 78, 4, K.gas, 0.1, 3, 0.25));
    } else if (a.icon === "coil") {
      parts.push(`<path d="M${ic - 18} ${y + 64} L${ic - 9} ${y + 36} L${ic} ${y + 64} L${ic + 9} ${y + 36} L${ic + 18} ${y + 64}" fill="none" stroke="${K.face}" stroke-width="3" stroke-linejoin="round"/>`);
      parts.push(dotPulse(ic, y + 28, 5, K.face, 0.2, 3.2, 0.2));
    } else {
      const gear = [];
      for (let t = 0; t < 6; t += 1) {
        gear.push(`<rect x="${ic - 4}" y="${y + 28}" width="8" height="10" rx="2" fill="${K.green}" transform="rotate(${t * 60} ${ic} ${y + 50})"/>`);
      }
      gear.push(`<circle cx="${ic}" cy="${y + 50}" r="16" fill="none" stroke="${K.green}" stroke-width="2.6"/>`);
      gear.push(`<circle cx="${ic}" cy="${y + 50}" r="5" fill="${K.green}"/>`);
      parts.push(`<g data-anim="spin" data-cx="${ic}" data-cy="${y + 50}" data-turns="2.5">${gear.join("")}</g>`);
    }
    parts.push(T(actX + 86, cy - 4, a.label, { size: 19, fill: K.hi, weight: 650 }));
    parts.push(T(actX + 86, cy + 19, a.sub, { size: 11.5, fill: K.mid, mono: true }));
    parts.push(dotPulse(actX + actW - 14, y + 20, 4.5, K.face, i * 0.15, 3.6, 0.25));
    const d = `M650 ${outPorts[i]} C 676 ${outPorts[i]}, 680 ${cy}, 704 ${cy}`;
    parts.push(flowPath(d, { stroke: K.face, width: 2.8, dash: "9 11", speed: 58 }));
    parts.push(`<circle cx="650" cy="${outPorts[i]}" r="4.5" fill="${K.face}"/>`);
  });

  // Bottom summary band
  parts.push(`<rect x="84" y="796" width="832" height="86" rx="20" fill="${K.panel}" stroke="${K.line}" stroke-width="1.6"/>`);
  parts.push(T(112, 834, "SENSORES", { size: 15, fill: K.blue, mono: true, spacing: 1.6, weight: 700 }));
  parts.push(T(112, 858, "monitoram o motor → sinais elétricos", { size: 14.5, fill: K.mid }));
  parts.push(arrow(380, 838, 442, 838, { stroke: K.blue, width: 2.8, dash: "7 9", speed: 60, size: 9 }));
  parts.push(T(460, 834, "ECU", { size: 15, fill: K.face, mono: true, spacing: 1.6, weight: 700 }));
  parts.push(T(460, 858, "processa e amplifica", { size: 14.5, fill: K.mid }));
  parts.push(arrow(700, 838, 750, 838, { stroke: K.face, width: 2.8, dash: "7 9", speed: 60, size: 9 }));
  parts.push(T(764, 834, "ATUADORES", { size: 15, fill: K.face, mono: true, spacing: 1.6, weight: 700 }));
  parts.push(T(764, 858, "executam o comando", { size: 14.5, fill: K.mid }));

  return parts.join("\n");
}

// ---------------------------------------------------------------------------
// Scene 3 — Injector solenoid + pulse width
// ---------------------------------------------------------------------------
function buildInjInjector({ uid }) {
  const parts = shell({
    uid,
    eyebrow: "ATUADOR · BICO INJETOR SOLENOIDE",
    title: "Largura de pulso",
    subtitle: "O tempo em que o bico fica aberto define quanto combustível entra",
    footer: "FONTES · Bosch M-Motronic · Pearson/AutoTec (Halderman)",
  });

  // Fuel rail
  parts.push(`<rect x="96" y="294" width="374" height="28" rx="14" fill="url(#${uid}pipe)" stroke="#4d6584" stroke-width="2"/>`);
  parts.push(flowPath("M108 308 H458", { stroke: K.gas, width: 3.6, dash: "12 13", speed: 40 }));
  parts.push(T(96, 284, "COMBUSTÍVEL SOB PRESSÃO", { size: 14, fill: K.mid, mono: true, spacing: 1 }));

  // Injector
  const cx = 280;
  const topY = 352;
  parts.push(injectorCutaway(uid, cx, topY, 1.18, { needleAmp: -22, needleTurns: 4.2 }));

  // ECU command box + wire
  parts.push(`<rect x="88" y="376" width="80" height="46" rx="13" fill="${K.panel}" stroke="${K.face}" stroke-width="2"/>`);
  parts.push(T(128, 406, "ECU", { size: 18, fill: K.face, mono: true, weight: 700, anchor: "middle", spacing: 1.2 }));
  parts.push(flowPath("M168 400 C 198 400, 216 340, 242 340", { stroke: K.face, width: 3, dash: "8 10", speed: 62 }));
  parts.push(tip(244, 340, 0, K.face, 10));
  parts.push(T(90, 444, "COMANDO", { size: 11.5, fill: K.face, mono: true }));
  parts.push(T(90, 459, "ELÉTRICO", { size: 11.5, fill: K.face, mono: true }));

  // Callouts on injector
  parts.push(`<path d="M222 500 H172" stroke="${K.mid}" stroke-width="1.4" opacity="0.85"/>`);
  parts.push(`<circle cx="222" cy="500" r="3.2" fill="${K.mid}"/>`);
  parts.push(T(92, 496, "BOBINA", { size: 13.5, fill: K.hi, mono: true, weight: 700 }));
  parts.push(T(92, 514, "SOLENOIDE", { size: 13, fill: K.mid, mono: true }));

  parts.push(`<path d="M266 588 H176" stroke="${K.mid}" stroke-width="1.4" opacity="0.85"/>`);
  parts.push(`<circle cx="266" cy="588" r="3.2" fill="${K.mid}"/>`);
  parts.push(T(96, 586, "AGULHA +", { size: 13, fill: K.hi, mono: true, weight: 700 }));
  parts.push(T(96, 604, "ARMADURA", { size: 13, fill: K.hi, mono: true, weight: 700 }));

  // Armature lift callout
  parts.push(`<path d="M312 508 H402" stroke="${K.face}" stroke-width="1.4" opacity="0.85"/>`);
  parts.push(`<circle cx="312" cy="508" r="3.2" fill="${K.face}"/>`);
  parts.push(T(408, 504, "ABERTURA", { size: 13, fill: K.face, mono: true }));
  parts.push(T(408, 523, "≈ 60–100 µm", { size: 14, fill: K.mid, mono: true }));

  // Spray cone
  const sprayTargets = [
    [226, 764],
    [253, 772],
    [280, 778],
    [307, 772],
    [334, 764],
  ];
  sprayTargets.forEach(([tx, ty], i) => {
    parts.push(flowPath(`M280 678 Q ${(280 + tx) / 2 + (i - 2) * 3} ${(678 + ty) / 2 - 8} ${tx} ${ty}`, { stroke: K.gas, width: 2.6, dash: "6 8", speed: 66 }));
    parts.push(dotPulse(tx, ty + 14, 4.4, K.gas, i * 0.11, 3, 0.22));
  });
  parts.push(T(280, 816, "NÉVOA FINA DE COMBUSTÍVEL", { size: 13, fill: K.face, mono: true, anchor: "middle", spacing: 1 }));

  // Right: PWM command card
  parts.push(`<rect x="516" y="288" width="412" height="226" rx="22" fill="${K.panel}" stroke="${K.line}" stroke-width="1.8"/>`);
  parts.push(T(538, 318, "COMANDO DA ECU · ONDA QUADRADA", { size: 15, fill: K.face, mono: true, spacing: 1.2, weight: 700 }));
  parts.push(T(538, 340, "pulso liga-desliga do solenoide", { size: 14, fill: K.mid }));
  // guide lines
  parts.push(`<path d="M540 376 H904" stroke="${K.line}" stroke-width="1.2" stroke-dasharray="4 7" opacity="0.8"/>`);
  parts.push(`<path d="M540 432 H904" stroke="${K.line}" stroke-width="1.2" stroke-dasharray="4 7" opacity="0.8"/>`);
  parts.push(T(904, 368, "LIGADO", { size: 12, fill: K.face, mono: true, anchor: "end" }));
  parts.push(T(904, 450, "DESLIGADO", { size: 12, fill: K.lo, mono: true, anchor: "end" }));
  // ON blocks
  parts.push(`<rect x="578" y="374" width="42" height="60" rx="4" fill="#4a3318" ${pulse(0, 4, 0.35)}/>`);
  parts.push(`<rect x="684" y="374" width="142" height="60" rx="4" fill="#4a3318" ${pulse(0.22, 4, 0.35)}/>`);
  // waveform
  const waveD = "M540 434 H578 V374 H620 V434 H684 V374 H826 V434 H904";
  parts.push(`<path d="${waveD}" fill="none" stroke="${K.face}" stroke-width="3" stroke-linejoin="round" opacity="0.22"/>`);
  parts.push(`<path d="${waveD}" fill="none" stroke="${K.face}" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round" data-anim="flow" data-dash="7 9" data-flow="58"/>`);
  // dimension arrows
  const dim = (x1, x2, y, color) => [
    `<path d="M${x1} ${y} H${x2}" stroke="${color}" stroke-width="2"/>`,
    `<path d="M${x1} ${y - 6} V${y + 6} M${x2} ${y - 6} V${y + 6}" stroke="${color}" stroke-width="2"/>`,
    tip(x1, y, 180, color, 8),
    tip(x2, y, 0, color, 8),
  ].join("");
  parts.push(dim(578, 620, 462, K.blue));
  parts.push(dim(684, 826, 462, K.face));
  parts.push(T(599, 486, "5 ms", { size: 13.5, fill: K.blue, mono: true, anchor: "middle" }));
  parts.push(T(755, 486, "15 ms", { size: 13.5, fill: K.face, mono: true, anchor: "middle" }));
  parts.push(T(884, 486, "largura", { size: 12.5, fill: K.mid, mono: true, anchor: "end" }));

  // Middle card: fuel amount bars
  parts.push(`<rect x="516" y="530" width="412" height="150" rx="22" fill="${K.panel}" stroke="${K.line}" stroke-width="1.8"/>`);
  parts.push(T(538, 558, "DOSE DE COMBUSTÍVEL", { size: 15, fill: K.face, mono: true, spacing: 1.2, weight: 700 }));
  parts.push(T(538, 594, "pulso curto", { size: 15, fill: K.mid }));
  parts.push(`<rect x="660" y="578" width="248" height="22" rx="11" fill="#1b2637" stroke="${K.line}" stroke-width="1.2"/>`);
  parts.push(`<rect x="660" y="578" width="74" height="22" rx="11" fill="${K.gas}" opacity="0.85" ${pulse(0.05, 4, 0.55)}/>`);
  parts.push(T(538, 638, "pulso longo", { size: 15, fill: K.hi }));
  parts.push(`<rect x="660" y="622" width="248" height="22" rx="11" fill="#1b2637" stroke="${K.line}" stroke-width="1.2"/>`);
  parts.push(`<rect x="660" y="622" width="212" height="22" rx="11" fill="${K.gas}" opacity="0.95" ${pulse(0.3, 4, 0.65)}/>`);
  parts.push(T(720, 668, "mais tempo aberto → mais combustível", { size: 13.5, fill: K.face, mono: true, anchor: "middle" }));

  // Bottom highlight
  parts.push(`<rect x="516" y="700" width="412" height="172" rx="24" fill="${K.panel2}" stroke="${K.face}" stroke-width="2.2"/>`);
  parts.push(T(722, 738, "TEMPO DE INJEÇÃO", { size: 15, fill: K.mid, mono: true, spacing: 2, anchor: "middle" }));
  parts.push(T(722, 804, "5 a 15 ms", { size: 60, fill: K.face, weight: 800, anchor: "middle" }));
  parts.push(T(722, 834, "o injetor pulsa em liga-desliga", { size: 15, fill: K.hi, anchor: "middle" }));
  parts.push(T(722, 856, "e nunca fica 100% aberto", { size: 14, fill: K.mid, anchor: "middle" }));

  return parts.join("\n");
}

// ---------------------------------------------------------------------------
// Scene 4 — Stoichiometric mixture 14.7:1 and lambda gauge
// ---------------------------------------------------------------------------
function buildInjMix({ uid }) {
  const parts = shell({
    uid,
    eyebrow: "DOSAGEM · MISTURA AR-COMBUSTÍVEL",
    title: "Mistura ar-combustível",
    subtitle: "14,7 partes de ar para 1 de gasolina: a mistura estequiométrica",
    footer: "FONTES · TotalEnergies · MS Motorservice (Pierburg) · Wikipédia",
  });

  // Left card
  parts.push(`<rect x="80" y="292" width="520" height="594" rx="24" fill="${K.panel}" stroke="${K.line}" stroke-width="1.8"/>`);
  parts.push(T(104, 326, "AR + GASOLINA", { size: 15, fill: K.face, mono: true, spacing: 1.6, weight: 700 }));
  parts.push(T(104, 350, "a dose certa para queimar tudo", { size: 14.5, fill: K.mid }));

  // Fuel rail + mini injector
  parts.push(`<rect x="380" y="354" width="186" height="20" rx="10" fill="url(#${uid}pipe)" stroke="#4d6584" stroke-width="1.6"/>`);
  parts.push(flowPath("M390 364 H556", { stroke: K.gas, width: 2.6, dash: "10 10", speed: 48 }));
  parts.push(T(380, 344, "GASOLINA · 1 PARTE", { size: 13, fill: K.face, mono: true, spacing: 0.8 }));
  parts.push(injectorCutaway(uid, 430, 382, 0.42, { needleAmp: -10, needleTurns: 5, coilPulse: true }));

  // Air duct
  parts.push(`<rect x="104" y="492" width="216" height="76" rx="18" fill="${K.panel2}" stroke="${K.line}" stroke-width="1.8"/>`);
  parts.push(T(120, 526, "AR", { size: 24, fill: K.blue, mono: true, weight: 700 }));
  parts.push(T(120, 548, "14,7 partes", { size: 11.5, fill: K.mid, mono: true }));
  parts.push(flowPath("M204 516 H306", { stroke: K.blue, width: 3.2, dash: "9 11", speed: 60 }));
  parts.push(flowPath("M204 546 H306", { stroke: K.blue, width: 3.2, dash: "9 11", speed: 60 }));
  parts.push(tip(312, 516, 0, K.blue, 9));
  parts.push(tip(312, 546, 0, K.blue, 9));

  // Mixing chamber
  parts.push(`<rect x="314" y="430" width="252" height="250" rx="38" fill="${K.panel2}" stroke="${K.blue}" stroke-width="2"/>`);
  parts.push(`<rect x="314" y="430" width="252" height="250" rx="38" fill="url(#${uid}blueGlow)" opacity="0.45"/>`);
  // swirl group
  const swirl = [];
  for (let r = 0; r < 3; r += 1) {
    const rad = 82 - r * 24;
    swirl.push(`<path d="M${445 - rad} ${568} A ${rad} ${rad} 0 0 1 ${445 + rad} ${568}" fill="none" stroke="${r === 1 ? K.gas : K.blue}" stroke-width="2.2" opacity="0.55" stroke-dasharray="10 12"/>`);
    swirl.push(`<path d="M${445 + rad} ${568} A ${rad} ${rad} 0 0 1 ${445 - rad} ${568}" fill="none" stroke="${r === 1 ? K.gas : K.blue}" stroke-width="2.2" opacity="0.35" stroke-dasharray="7 13"/>`);
  }
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    const rad = 38 + (i % 3) * 22;
    const fill = i % 4 === 0 ? K.gas : i % 2 ? K.blue : "#cfe2ff";
    swirl.push(`<circle cx="${(445 + Math.cos(a) * rad).toFixed(1)}" cy="${(568 + Math.sin(a) * rad).toFixed(1)}" r="${i % 4 === 0 ? 5.5 : 4.2}" fill="${fill}" opacity="0.92"/>`);
  }
  parts.push(`<g data-anim="spin" data-cx="445" data-cy="568" data-turns="3">${swirl.join("")}</g>`);
  // spray into chamber
  parts.push(flowPath("M430 498 Q 418 520 424 544", { stroke: K.gas, width: 2.4, dash: "5 7", speed: 64 }));
  parts.push(flowPath("M430 498 Q 438 522 442 546", { stroke: K.gas, width: 2.4, dash: "5 7", speed: 64 }));
  parts.push(dotPulse(424, 550, 4, K.gas, 0.1, 3, 0.25));
  parts.push(dotPulse(444, 552, 4, K.gas, 0.3, 3, 0.25));
  parts.push(T(440, 704, "MISTURA HOMOGÊNEA", { size: 14.5, fill: K.green, mono: true, spacing: 1.2, weight: 700, anchor: "middle" }));

  // Ratio card
  parts.push(`<rect x="104" y="722" width="472" height="142" rx="20" fill="${K.panel2}" stroke="${K.face}" stroke-width="1.8"/>`);
  parts.push(T(128, 782, "14,7", { size: 56, fill: K.blue, weight: 800 }));
  parts.push(T(286, 778, ":", { size: 50, fill: K.mid, weight: 700 }));
  parts.push(T(318, 782, "1", { size: 56, fill: K.face, weight: 800 }));
  parts.push(T(128, 812, "partes de ar : parte de gasolina", { size: 14.5, fill: K.mid }));
  for (let i = 0; i < 14; i += 1) {
    parts.push(`<rect x="${128 + i * 21}" y="828" width="15" height="15" rx="4" fill="${K.blue}" opacity="0.82" ${pulse(i * 0.05, 4, 0.45)}/>`);
  }
  parts.push(`<rect x="426" y="828" width="15" height="15" rx="4" fill="${K.face}" ${pulse(0.7, 4, 0.55)}/>`);

  // Right gauge card
  parts.push(`<rect x="620" y="292" width="308" height="594" rx="24" fill="${K.panel}" stroke="${K.line}" stroke-width="1.8"/>`);
  parts.push(T(774, 326, "ÍNDICE LAMBDA (λ)", { size: 15, fill: K.face, mono: true, spacing: 1.4, weight: 700, anchor: "middle" }));
  parts.push(T(774, 350, "relação ar / combustível", { size: 14, fill: K.mid, anchor: "middle" }));
  const gx = 760;
  const gy = 520;
  const R = 118;
  const pt = (deg, rad = R) => [gx + Math.cos((deg * Math.PI) / 180) * rad, gy + Math.sin((deg * Math.PI) / 180) * rad];
  const [rx, ry] = pt(150);
  const [sx1, sy1] = pt(250);
  const [sx2, sy2] = pt(290);
  const [lx, ly] = pt(30);
  parts.push(`<path d="M${rx.toFixed(1)} ${ry.toFixed(1)} A ${R} ${R} 0 1 1 ${lx.toFixed(1)} ${ly.toFixed(1)}" fill="none" stroke="#1b2637" stroke-width="20" stroke-linecap="round"/>`);
  parts.push(`<path d="M${rx.toFixed(1)} ${ry.toFixed(1)} A ${R} ${R} 0 0 1 ${sx1.toFixed(1)} ${sy1.toFixed(1)}" fill="none" stroke="${K.red}" stroke-width="14" stroke-linecap="round" opacity="0.88"/>`);
  parts.push(`<path d="M${sx1.toFixed(1)} ${sy1.toFixed(1)} A ${R} ${R} 0 0 1 ${sx2.toFixed(1)} ${sy2.toFixed(1)}" fill="none" stroke="${K.green}" stroke-width="16" stroke-linecap="butt"/>`);
  parts.push(`<path d="M${sx2.toFixed(1)} ${sy2.toFixed(1)} A ${R} ${R} 0 0 1 ${lx.toFixed(1)} ${ly.toFixed(1)}" fill="none" stroke="${K.blue}" stroke-width="14" stroke-linecap="round" opacity="0.88"/>`);
  // ticks
  for (const [deg, label] of [[150, "0,8"], [210, "0,9"], [270, "1,0"], [330, "1,1"], [30, "1,2"]]) {
    const [ax, ay] = pt(deg, R - 14);
    const [bx, by] = pt(deg, R + 6);
    const [tx, ty] = pt(deg, R + 28);
    parts.push(`<path d="M${ax.toFixed(1)} ${ay.toFixed(1)} L${bx.toFixed(1)} ${by.toFixed(1)}" stroke="${K.mid}" stroke-width="2"/>`);
    parts.push(T(tx.toFixed(1), (ty + 5).toFixed(1), label, { size: 12.5, fill: K.mid, mono: true, anchor: "middle" }));
  }
  parts.push(T(rx - 8, ry + 32, "RICA", { size: 11.5, fill: K.red, mono: true, anchor: "middle", spacing: 1 }));
  parts.push(T(lx + 8, ly + 32, "POBRE", { size: 11.5, fill: K.blue, mono: true, anchor: "middle", spacing: 1 }));
  // needle (small horizontal wobble around lambda=1)
  parts.push(`<g data-anim="oscillate" data-axis="x" data-amp="8" data-turns="6"><path d="M${gx} ${gy} L${gx} ${gy - 96}" stroke="${K.hi}" stroke-width="4.5" stroke-linecap="round"/><circle cx="${gx}" cy="${gy - 96}" r="6" fill="${K.hi}"/></g>`);
  parts.push(`<circle cx="${gx}" cy="${gy}" r="12" fill="${K.face}" stroke="${K.panel}" stroke-width="3"/>`);
  parts.push(`<rect x="702" y="642" width="116" height="40" rx="20" fill="${K.panel2}" stroke="${K.face}" stroke-width="2"/>`);
  parts.push(T(760, 669, "λ = 1,00", { size: 20, fill: K.face, mono: true, weight: 700, anchor: "middle" }));
  parts.push(T(774, 726, "ESTEQUIOMÉTRICA", { size: 15.5, fill: K.green, mono: true, spacing: 1.4, weight: 700, anchor: "middle" }));
  parts.push(T(774, 752, "queima completa, menos consumo", { size: 13.5, fill: K.mid, anchor: "middle" }));
  parts.push(`<path d="M654 786 H894" stroke="${K.line}" stroke-width="1.2"/>`);
  parts.push(T(774, 818, "λ < 1: rica em combustível", { size: 14, fill: K.mid, anchor: "middle" }));
  parts.push(T(774, 842, "λ > 1: pobre em combustível", { size: 14, fill: K.mid, anchor: "middle" }));
  parts.push(T(774, 866, "λ = 1: 14,7 : 1", { size: 14, fill: K.face, mono: true, anchor: "middle" }));

  return parts.join("\n");
}

// ---------------------------------------------------------------------------
// Scene 5 — Closed loop: lambda sensor + 3-way catalyst
// ---------------------------------------------------------------------------
function buildInjClosedLoop({ uid }) {
  const parts = shell({
    uid,
    eyebrow: "CONTROLE EM MALHA FECHADA · SONDA LAMBDA + CATALISADOR",
    title: "Malha fechada",
    subtitle: "A sonda lê o oxigênio, a ECU corrige o pulso; o catalisador converte os poluentes",
    footer: "FONTES · Bosch M-Motronic · MS Motorservice · Gauss",
  });

  // ECU
  parts.push(`<rect x="88" y="292" width="230" height="126" rx="22" fill="${K.panel}" stroke="${K.face}" stroke-width="2.4"/>`);
  parts.push(T(106, 322, "ECU", { size: 22, fill: K.face, mono: true, weight: 700, spacing: 1.8 }));
  parts.push(T(106, 342, "µP · correção λ", { size: 13, fill: K.mid }));
  parts.push(`<rect x="102" y="354" width="202" height="52" rx="12" fill="${K.panel2}" stroke="${K.line}" stroke-width="1.4"/>`);
  parts.push(flowPath("M166 386 H186 V368 H208 V386 H234 V366 H266 V386 H294", { stroke: K.blue, width: 2.6, dash: "6 8", speed: 62 }));
  parts.push(T(132, 386, "PULSO", { size: 11.5, fill: K.face, mono: true }));
  parts.push(dotPulse(116, 368, 4.5, K.green, 0.1, 3.4, 0.25));

  // command wire ECU -> injector
  parts.push(flowPath("M318 368 C 372 368, 392 390, 442 390", { stroke: K.face, width: 3.2, dash: "8 10", speed: 62 }));
  parts.push(tip(446, 390, 0, K.face, 10));
  parts.push(T(330, 344, "CORRIGE O PULSO", { size: 13, fill: K.face, mono: true, spacing: 0.6 }));

  // Injector + engine chamber
  parts.push(injectorCutaway(uid, 456, 392, 0.4, { needleAmp: -10, needleTurns: 4.5 }));
  parts.push(`<rect x="330" y="470" width="212" height="184" rx="26" fill="${K.panel2}" stroke="${K.line}" stroke-width="2"/>`);
  parts.push(`<ellipse cx="438" cy="592" rx="82" ry="62" fill="url(#${uid}hot)" ${pulse(0.15, 4, 0.45)}/>`);
  parts.push(`<path d="M400 600 Q 420 566 438 588 Q 456 560 478 600" fill="none" stroke="${K.face}" stroke-width="3" stroke-linecap="round" opacity="0.8" ${pulse(0.3, 3, 0.35)}/>`);
  parts.push(T(438, 674, "CÂMARA DE COMBUSTÃO", { size: 12.5, fill: K.lo, mono: true, anchor: "middle", spacing: 0.8 }));

  // Exhaust pipe from chamber to right edge
  parts.push(`<rect x="534" y="536" width="396" height="70" rx="20" fill="url(#${uid}pipe)" stroke="#4d6584" stroke-width="2"/>`);
  parts.push(flowPath("M542 556 H924", { stroke: "#c58a5a", width: 2.8, dash: "11 13", speed: 54 }));
  parts.push(flowPath("M542 586 H924", { stroke: "#c58a5a", width: 2.8, dash: "11 13", speed: 54 }));

  // Lambda sensor
  const scx = 652;
  parts.push(`<path d="M${scx - 22} 506 L${scx + 22} 506 L${scx + 16} 548 L${scx - 16} 548 Z" fill="url(#${uid}metalHi)" stroke="#8ba0bc" stroke-width="2"/>`);
  parts.push(`<rect x="${scx - 7}" y="548" width="14" height="34" rx="6" fill="${K.steelHi}" stroke="#7f93ad" stroke-width="1.5"/>`);
  parts.push(`<rect x="${scx - 4}" y="566" width="8" height="10" rx="3" fill="${K.panel2}" stroke="${K.blue}" stroke-width="1.4" ${pulse(0.1, 3.6, 0.3)}/>`);
  parts.push(`<rect x="${scx - 18}" y="472" width="36" height="36" rx="9" fill="${K.panel}" stroke="${K.blue}" stroke-width="2"/>`);
  parts.push(T(scx, 497, "O₂", { size: 17, fill: K.blue, mono: true, weight: 700, anchor: "middle" }));
  parts.push(dotPulse(scx, 468, 4.5, K.blue, 0.25, 3.2, 0.25));
  parts.push(T(scx, 438, "SONDA LAMBDA", { size: 13, fill: K.blue, mono: true, anchor: "middle", weight: 700, spacing: 1 }));

  // Feedback wire sensor -> ECU (blue)
  parts.push(flowPath(`M${scx} 436 V 270 Q ${scx} 256 ${scx - 14} 256 H 314 Q 300 256 300 270 V 286`, { stroke: K.blue, width: 3.2, dash: "9 11", speed: 62 }));
  parts.push(tip(300, 290, 90, K.blue, 11));
  parts.push(T(474, 248, "SINAL λ · 100–800 mV", { size: 13, fill: K.blue, mono: true, anchor: "middle", spacing: 0.6 }));

  // Catalyst canister
  parts.push(`<rect x="736" y="486" width="168" height="150" rx="18" fill="#162233" stroke="#7188a8" stroke-width="2.6"/>`);
  parts.push(`<path d="M730 546 L748 520 M730 590 L748 612 M910 546 L892 520 M910 590 L892 612" stroke="#7188a8" stroke-width="2.4"/>`);
  parts.push(T(820, 472, "CATALISADOR 3 VIAS", { size: 13.5, fill: K.face, mono: true, anchor: "middle", weight: 700, spacing: 1 }));
  parts.push(`<rect x="754" y="506" width="132" height="110" rx="8" fill="${K.panel2}" stroke="${K.line}" stroke-width="1.4"/>`);
  const cellCols = [K.red, K.violet, K.blue, K.green];
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 6; col += 1) {
      const x = 762 + col * 20;
      const y = 514 + row * 32;
      parts.push(`<rect x="${x}" y="${y}" width="14" height="24" rx="4" fill="${cellCols[(row + col) % cellCols.length]}" opacity="0.55" ${pulse(((row * 6 + col) % 6) * 0.14, 3.6, 0.22)}/>`);
    }
  }
  parts.push(T(592, 634, "CO · HC · NOx", { size: 13.5, fill: K.red, mono: true, anchor: "middle" }));
  parts.push(T(820, 654, "CO₂ · H₂O · N₂", { size: 13.5, fill: K.green, mono: true, anchor: "middle" }));

  // Bottom-left lambda voltage graph
  parts.push(`<rect x="88" y="700" width="470" height="184" rx="22" fill="${K.panel}" stroke="${K.line}" stroke-width="1.8"/>`);
  parts.push(T(110, 730, "TENSÃO DA SONDA λ", { size: 15, fill: K.face, mono: true, spacing: 1.2, weight: 700 }));
  parts.push(T(110, 752, "pobre ≈ 100 mV · rica ≈ 800 mV", { size: 13.5, fill: K.mid }));
  // plot
  parts.push(`<path d="M160 772 V846 H530" fill="none" stroke="${K.line}" stroke-width="1.6"/>`);
  parts.push(`<path d="M160 809 H530" fill="none" stroke="${K.green}" stroke-width="1.4" stroke-dasharray="5 6" opacity="0.85"/>`);
  const wave = "M160 842 H190 V778 H222 V842 H254 V778 H286 V842 H318 V778 H350 V842 H382 V778 H414 V842 H446 V778 H478 V842 H510 V778 H530";
  parts.push(`<path d="${wave}" fill="none" stroke="${K.face}" stroke-width="2.8" stroke-linejoin="round" opacity="0.22"/>`);
  parts.push(`<path d="${wave}" fill="none" stroke="${K.face}" stroke-width="2.8" stroke-linejoin="round" data-anim="flow" data-dash="7 9" data-flow="64"/>`);
  parts.push(T(154, 782, "800", { size: 11.5, fill: K.mid, mono: true, anchor: "end" }));
  parts.push(T(154, 847, "100", { size: 11.5, fill: K.mid, mono: true, anchor: "end" }));
  parts.push(T(534, 807, "λ=1", { size: 11.5, fill: K.green, mono: true, anchor: "end" }));
  parts.push(T(345, 870, "a tensão salta em torno de λ = 1", { size: 13, fill: K.lo, anchor: "middle" }));

  // Bottom-right closed-loop steps card
  parts.push(`<rect x="580" y="700" width="348" height="184" rx="22" fill="${K.panel2}" stroke="${K.blue}" stroke-width="1.8"/>`);
  parts.push(T(602, 730, "MALHA FECHADA", { size: 15, fill: K.blue, mono: true, spacing: 1.4, weight: 700 }));
  const steps = [
    "1  Sonda lê o O₂ no escape",
    "2  ECU compara com λ = 1",
    "3  Corrige a largura de pulso",
    "4  Mistura volta a λ ≈ 1",
  ];
  steps.forEach((s, i) => {
    parts.push(T(602, 764 + i * 28, s, { size: 15, fill: i === 2 ? K.face : K.hi }));
  });
  parts.push(T(602, 874, "sensores antes e depois monitoram", { size: 11.5, fill: K.lo, mono: true }));

  return parts.join("\n");
}

// ---------------------------------------------------------------------------
// Scene 6 — Indirect (port) vs direct injection
// ---------------------------------------------------------------------------
function buildInjCompare({ uid }) {
  const parts = shell({
    uid,
    eyebrow: "ARQUITETURAS DE INJEÇÃO · INDIRETA × DIRETA",
    title: "Indireta × Direta",
    subtitle: "Onde o combustível é injetado muda a pressão e a formação da mistura",
    footer: "FONTES · Pearson/AutoTec (Halderman) · Wikipédia (Fuel injection; GDI)",
  });

  // panels
  parts.push(`<rect x="64" y="286" width="412" height="520" rx="24" fill="${K.panel}" stroke="${K.blue}" stroke-width="2"/>`);
  parts.push(`<rect x="524" y="286" width="412" height="520" rx="24" fill="${K.panel}" stroke="${K.face}" stroke-width="2"/>`);
  parts.push(`<path d="M500 300 V796" stroke="${K.line}" stroke-width="2" stroke-dasharray="8 10"/>`);
  parts.push(`<circle cx="500" cy="540" r="24" fill="${K.card}" stroke="${K.face}" stroke-width="2"/>`);
  parts.push(T(500, 549, "×", { size: 28, fill: K.face, weight: 700, anchor: "middle" }));

  // LEFT: port injection
  parts.push(T(88, 322, "INDIRETA · MULTIPONTO", { size: 15, fill: K.blue, mono: true, spacing: 1.4, weight: 700 }));
  // intake runner
  parts.push(`<rect x="88" y="388" width="220" height="76" rx="18" fill="${K.panel2}" stroke="${K.line}" stroke-width="1.8"/>`);
  parts.push(flowPath("M96 414 H286", { stroke: K.blue, width: 2.8, dash: "9 11", speed: 56 }));
  parts.push(flowPath("M96 446 H180", { stroke: K.blue, width: 2.8, dash: "9 11", speed: 56 }));
  // neck to chamber
  parts.push(`<rect x="184" y="452" width="82" height="78" rx="14" fill="${K.panel2}" stroke="${K.line}" stroke-width="1.6"/>`);
  // mini injector on runner
  parts.push(injectorCutaway(uid, 140, 346, 0.34, { needleAmp: -8, needleTurns: 5 }));
  parts.push(T(182, 366, "BICO NO COLETOR", { size: 11.5, fill: K.blue, mono: true }));
  // spray into runner
  const sprayL = [
    [176, 458],
    [196, 468],
    [214, 460],
    [226, 474],
  ];
  sprayL.forEach(([tx, ty], i) => {
    parts.push(flowPath(`M140 440 Q 166 ${448 + (i - 1) * 3} ${tx} ${ty}`, { stroke: K.gas, width: 2.4, dash: "5 7", speed: 66 }));
    parts.push(dotPulse(tx, ty + 8, 3.6, K.gas, i * 0.12, 3, 0.22));
  });
  // pressure badge
  parts.push(`<rect x="320" y="330" width="136" height="40" rx="20" fill="${K.panel2}" stroke="${K.blue}" stroke-width="1.8"/>`);
  parts.push(T(388, 355, "200–350 kPa", { size: 15, fill: K.blue, mono: true, weight: 700, anchor: "middle" }));
  // chamber + piston
  parts.push(`<rect x="150" y="520" width="264" height="200" rx="20" fill="${K.panel2}" stroke="${K.line}" stroke-width="2"/>`);
  // intake valve
  const valveL = [
    `<rect x="216" y="428" width="10" height="94" rx="4" fill="url(#${uid}metalHi)" stroke="#7f93ad" stroke-width="1.4"/>`,
    `<rect x="192" y="514" width="58" height="12" rx="6" fill="url(#${uid}metal)" stroke="#7f93ad" stroke-width="1.4"/>`,
  ];
  parts.push(`<g data-anim="oscillate" data-axis="y" data-amp="7" data-turns="4">${valveL.join("")}</g>`);
  // mixed charge entering chamber
  for (let i = 0; i < 6; i += 1) {
    parts.push(dotPulse(238 + (i % 3) * 28, 558 + Math.floor(i / 3) * 26, 5, i % 3 === 0 ? K.gas : K.blue, i * 0.1, 3.4, 0.28));
  }
  parts.push(flowPath("M224 540 Q 250 560 262 590", { stroke: K.gas, width: 2.4, dash: "6 8", speed: 60 }));
  // piston
  const pistonL = [
    `<rect x="178" y="632" width="208" height="56" rx="10" fill="url(#${uid}steelV)" stroke="#7f93ad" stroke-width="2"/>`,
    `<path d="M180 648 H384 M180 664 H384" stroke="#223247" stroke-width="2" opacity="0.8"/>`,
    `<rect x="256" y="688" width="52" height="26" rx="6" fill="#1b293c" stroke="#4d6584" stroke-width="1.6"/>`,
  ];
  parts.push(`<g data-anim="oscillate" data-axis="y" data-amp="-11" data-turns="3">${pistonL.join("")}</g>`);
  parts.push(T(422, 664, "PISTÃO", { size: 11.5, fill: K.lo, mono: true }));
  // pill
  parts.push(`<rect x="88" y="756" width="364" height="34" rx="17" fill="${K.panel2}" stroke="${K.line}" stroke-width="1.4"/>`);
  parts.push(T(270, 779, "mistura formada FORA da câmara", { size: 13.5, fill: K.blue, anchor: "middle", mono: true }));

  // RIGHT: direct injection
  parts.push(T(548, 322, "DIRETA · GDI", { size: 15, fill: K.face, mono: true, spacing: 1.4, weight: 700 }));
  // air runner
  parts.push(`<rect x="548" y="360" width="160" height="70" rx="18" fill="${K.panel2}" stroke="${K.line}" stroke-width="1.8"/>`);
  parts.push(flowPath("M558 384 H692", { stroke: K.blue, width: 2.8, dash: "9 11", speed: 56 }));
  parts.push(flowPath("M558 414 H640", { stroke: K.blue, width: 2.8, dash: "9 11", speed: 56 }));
  parts.push(T(558, 350, "ADMISSÃO: SÓ AR", { size: 12, fill: K.blue, mono: true, spacing: 0.8 }));
  // neck + valve
  parts.push(`<rect x="608" y="430" width="72" height="76" rx="14" fill="${K.panel2}" stroke="${K.line}" stroke-width="1.6"/>`);
  const valveR = [
    `<rect x="635" y="430" width="10" height="82" rx="4" fill="url(#${uid}metalHi)" stroke="#7f93ad" stroke-width="1.4"/>`,
    `<rect x="611" y="502" width="58" height="12" rx="6" fill="url(#${uid}metal)" stroke="#7f93ad" stroke-width="1.4"/>`,
  ];
  parts.push(`<g data-anim="oscillate" data-axis="y" data-amp="7" data-turns="4">${valveR.join("")}</g>`);
  // high pressure injector mounted in chamber
  parts.push(injectorCutaway(uid, 750, 388, 0.4, { needleAmp: -9, needleTurns: 4.5 }));
  parts.push(T(786, 384, "ALTA PRESSÃO", { size: 12, fill: K.face, mono: true, spacing: 0.8 }));
  // pressure badge
  parts.push(`<rect x="784" y="400" width="140" height="50" rx="14" fill="${K.panel2}" stroke="${K.face}" stroke-width="1.8"/>`);
  parts.push(T(854, 422, "8.000–13.000 kPa", { size: 12.5, fill: K.face, mono: true, weight: 700, anchor: "middle" }));
  parts.push(T(854, 440, "1.200–1.950 psi", { size: 12, fill: K.mid, mono: true, anchor: "middle" }));
  // chamber
  parts.push(`<rect x="580" y="500" width="280" height="220" rx="20" fill="${K.panel2}" stroke="${K.line}" stroke-width="2"/>`);
  // direct spray fan
  for (let i = 0; i < 7; i += 1) {
    const tx = 690 + i * 20;
    const ty = 592 + (i % 2) * 12;
    parts.push(flowPath(`M750 504 Q ${742 + (i - 3) * 5} 548 ${tx} ${ty}`, { stroke: K.gas, width: 2.4, dash: "5 7", speed: 70 }));
    parts.push(dotPulse(tx, ty + 8, 3.4, K.gas, i * 0.09, 2.8, 0.22));
  }
  // in-chamber swirl
  const swirlR = [];
  for (let r = 0; r < 2; r += 1) {
    const rad = 62 - r * 26;
    swirlR.push(`<path d="M${720 - rad} 590 A ${rad} ${rad} 0 0 1 ${720 + rad} 590" fill="none" stroke="${r ? K.gas : K.blue}" stroke-width="2.2" opacity="0.6" stroke-dasharray="9 11"/>`);
  }
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    swirlR.push(`<circle cx="${(720 + Math.cos(a) * 46).toFixed(1)}" cy="${(590 + Math.sin(a) * 32).toFixed(1)}" r="4" fill="${i % 3 === 0 ? K.gas : K.blue}" opacity="0.9"/>`);
  }
  parts.push(`<g data-anim="spin" data-cx="720" data-cy="590" data-turns="3">${swirlR.join("")}</g>`);
  // piston
  const pistonR = [
    `<rect x="610" y="642" width="220" height="58" rx="10" fill="url(#${uid}steelV)" stroke="#7f93ad" stroke-width="2"/>`,
    `<path d="M612 658 H828 M612 674 H828" stroke="#223247" stroke-width="2" opacity="0.8"/>`,
    `<rect x="694" y="700" width="52" height="22" rx="6" fill="#1b293c" stroke="#4d6584" stroke-width="1.6"/>`,
  ];
  parts.push(`<g data-anim="oscillate" data-axis="y" data-amp="-13" data-turns="3">${pistonR.join("")}</g>`);
  parts.push(T(868, 664, "PISTÃO", { size: 11.5, fill: K.lo, mono: true }));
  // pill
  parts.push(`<rect x="548" y="756" width="364" height="34" rx="17" fill="${K.panel2}" stroke="${K.line}" stroke-width="1.4"/>`);
  parts.push(T(730, 779, "mistura formada DENTRO da câmara", { size: 13.5, fill: K.face, anchor: "middle", mono: true }));

  // Bottom note
  parts.push(T(500, 846, "INDIRETA: bico no coletor · pressão menor", { size: 15, fill: K.blue, anchor: "middle" }));
  parts.push(T(500, 874, "DIRETA: bico na câmara · alta pressão e mistura mais pobre", { size: 15, fill: K.face, anchor: "middle" }));

  return parts.join("\n");
}

// ---------------------------------------------------------------------------
// Scene 7 — Recap chain with closed-loop feedback
// ---------------------------------------------------------------------------
function buildInjRecap({ uid }) {
  const parts = shell({
    uid,
    eyebrow: "SÍNTESE · RECAPITULANDO",
    title: "Recapitulando",
    subtitle: "Sensores, ECU e bico trabalham juntos pela mistura ideal e pelo catalisador eficiente",
    footer: "FONTES · Bosch M-Motronic · Pearson/AutoTec · MS Motorservice",
  });

  const row1Y = 316;
  const row1H = 152;
  const row2Y = 636;
  const row2H = 150;

  const node = (x, y, w, h, title, sub, accent, extra = "", subY = y + h - 22) => [
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="22" fill="${K.panel}" stroke="${accent}" stroke-width="2"/>`,
    `<circle cx="${x + 26}" cy="${y + 26}" r="5" fill="${accent}" ${pulse(0.1, 4, 0.3)}/>`,
    T(x + w / 2, y + 40, title, { size: 16.5, fill: K.hi, mono: true, weight: 700, anchor: "middle", spacing: 0.8 }),
    sub ? T(x + w / 2, subY, sub, { size: 12.5, fill: K.mid, mono: true, anchor: "middle" }) : "",
    extra,
  ].join("");

  // Node 1 sensors
  const n1 = 80;
  const w1 = 176;
  const cx1 = n1 + w1 / 2;
  const extra1 = [
    `<circle cx="${cx1 - 38}" cy="398" r="12" fill="#16243a" stroke="${K.blue}" stroke-width="1.6"/>`,
    T(cx1 - 38, 403, "λ", { size: 14, fill: K.blue, mono: true, weight: 700, anchor: "middle" }),
    `<circle cx="${cx1}" cy="398" r="12" fill="#16243a" stroke="${K.blue}" stroke-width="1.6"/>`,
    flowPath(`M${cx1 - 5} 398 H${cx1 + 5}`, { stroke: K.blue, width: 2, dash: "3 4", speed: 50 }),
    `<circle cx="${cx1 + 38}" cy="398" r="12" fill="#16243a" stroke="${K.blue}" stroke-width="1.6"/>`,
    T(cx1 + 38, 403, "T", { size: 14, fill: K.blue, mono: true, weight: 700, anchor: "middle" }),
  ].join("");
  parts.push(node(n1, row1Y, w1, row1H, "SENSORES", "MAF · MAP · TPS · λ", K.blue, extra1));

  // Node 2 ECU
  const n2 = 296;
  const w2 = 160;
  const cx2 = n2 + w2 / 2;
  const extra2 = [
    `<rect x="${cx2 - 30}" y="386" width="60" height="42" rx="8" fill="${K.panel2}" stroke="${K.face}" stroke-width="1.8"/>`,
    `<rect x="${cx2 - 30}" y="386" width="60" height="42" rx="8" fill="${K.face}" opacity="0.16" ${pulse(0.05, 4, 0.2)}/>`,
    T(cx2, 414, "µP", { size: 20, fill: K.face, mono: true, weight: 700, anchor: "middle" }),
  ].join("");
  parts.push(node(n2, row1Y, w2, row1H, "ECU", "processa e corrige", K.face, extra2));

  // Node 3 injector
  const n3 = 490;
  const w3 = 190;
  const cx3 = n3 + w3 / 2;
  const extra3 = [
    `<rect x="${cx3 - 9}" y="380" width="18" height="30" rx="5" fill="url(#${uid}metal)" stroke="${K.steel}" stroke-width="1.6"/>`,
    `<rect x="${cx3 - 14}" y="410" width="28" height="8" rx="3" fill="${K.steel}"/>`,
    flowPath(`M${cx3 - 6} 420 Q ${cx3 - 16} 430 ${cx3 - 18} 438`, { stroke: K.gas, width: 2.2, dash: "5 6", speed: 68 }),
    flowPath(`M${cx3} 420 V 438`, { stroke: K.gas, width: 2.2, dash: "5 6", speed: 68 }),
    flowPath(`M${cx3 + 6} 420 Q ${cx3 + 16} 430 ${cx3 + 18} 438`, { stroke: K.gas, width: 2.2, dash: "5 6", speed: 68 }),
    dotPulse(cx3 - 18, 441, 3, K.gas, 0.1, 2.8, 0.22),
    dotPulse(cx3, 442, 3, K.gas, 0.25, 2.8, 0.22),
    dotPulse(cx3 + 18, 441, 3, K.gas, 0.4, 2.8, 0.22),
  ].join("");
  parts.push(node(n3, row1Y, w3, row1H, "BICO INJETOR", "pulso 5–15 ms", K.face, extra3, row1Y + row1H - 10));

  // Node 4 mixture
  const n4 = 714;
  const w4 = 206;
  const cx4 = n4 + w4 / 2;
  const swirlR = [
    `<path d="M${cx4 - 25} 406 A 25 25 0 0 1 ${cx4 + 25} 406" fill="none" stroke="${K.blue}" stroke-width="2.2" stroke-dasharray="7 8"/>`,
    `<path d="M${cx4 + 25} 406 A 25 25 0 0 1 ${cx4 - 25} 406" fill="none" stroke="${K.gas}" stroke-width="2.2" stroke-dasharray="6 8"/>`,
    `<circle cx="${cx4}" cy="406" r="5" fill="${K.gas}"/>`,
    `<circle cx="${cx4 - 14}" cy="400" r="3.4" fill="${K.blue}"/>`,
    `<circle cx="${cx4 + 13}" cy="412" r="3.4" fill="${K.blue}"/>`,
  ].join("");
  const extra4 = [
    `<g data-anim="spin" data-cx="${cx4}" data-cy="406" data-turns="3">${swirlR}</g>`,
    T(cx4, 449, "14,7 : 1 · λ = 1", { size: 13, fill: K.green, mono: true, weight: 700, anchor: "middle" }),
  ].join("");
  parts.push(node(n4, row1Y, w4, row1H, "MISTURA", "", K.green, extra4));

  // row1 arrows
  parts.push(arrow(n1 + w1 + 6, 392, n2 - 8, 392, { stroke: K.blue, width: 3, dash: "8 10", speed: 58 }));
  parts.push(arrow(n2 + w2 + 6, 392, n3 - 8, 392, { stroke: K.face, width: 3, dash: "8 10", speed: 58 }));
  parts.push(arrow(n3 + w3 + 6, 392, n4 - 8, 392, { stroke: K.gas, width: 3, dash: "8 10", speed: 58 }));

  // Exhaust path down from mixture to sonda (right node row2)
  parts.push(flowPath("M817 468 V 628", { stroke: "#c58a5a", width: 3, dash: "9 11", speed: 55 }));
  parts.push(tip(817, 632, 90, "#c58a5a", 10));
  parts.push(T(830, 540, "ESCAPE", { size: 12, fill: K.mid, mono: true, spacing: 0.8 }));

  // row2 right -> left: sonda -> catalisador -> escape limpo
  const n5 = 704;
  const w5 = 220;
  const cx5 = n5 + w5 / 2;
  const extra5 = [
    `<path d="M${cx5 - 52} 696 H${cx5 - 36} V 708 L${cx5 - 44} 718 L${cx5 - 52} 708 Z" fill="${K.panel2}" stroke="${K.blue}" stroke-width="2"/>`,
    `<circle cx="${cx5 - 44}" cy="690" r="4.5" fill="${K.blue}" ${pulse(0.1, 3.4, 0.25)}/>`,
    flowPath(`M${cx5 - 18} 730 H${cx5 + 4} V 708 H${cx5 + 18} V 730 H${cx5 + 32} V 706 H${cx5 + 50}`, { stroke: K.face, width: 2.6, dash: "6 7", speed: 64 }),
  ].join("");
  parts.push(node(n5, row2Y, w5, row2H, "SONDA LAMBDA", "100–800 mV", K.blue, extra5));

  const n6 = 390;
  const w6 = 264;
  const cx6 = n6 + w6 / 2;
  const cells = [];
  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < 5; col += 1) {
      const x = cx6 - 55 + col * 22;
      const y = 694 + row * 22;
      cells.push(`<rect x="${x}" y="${y}" width="16" height="16" rx="4" fill="${[K.red, K.violet, K.blue, K.green][(row + col) % 4]}" opacity="0.55" ${pulse(((row * 5 + col) % 5) * 0.14, 3.6, 0.24)}/>`);
    }
  }
  parts.push(node(n6, row2Y, w6, row2H, "CATALISADOR 3 VIAS", "CO·HC·NOx → CO₂·H₂O·N₂", K.face, cells.join("")));

  const n7 = 80;
  const w7 = 256;
  const cx7 = n7 + w7 / 2;
  const extra7 = [
    `<circle cx="${cx7 - 28}" cy="710" r="14" fill="none" stroke="${K.green}" stroke-width="2.2" opacity="0.9" ${pulse(0.1, 4, 0.45)}/>`,
    `<circle cx="${cx7}" cy="704" r="17" fill="none" stroke="${K.green}" stroke-width="2.2" opacity="0.75" ${pulse(0.3, 4, 0.45)}/>`,
    `<circle cx="${cx7 + 28}" cy="710" r="13" fill="none" stroke="${K.green}" stroke-width="2.2" opacity="0.9" ${pulse(0.5, 4, 0.45)}/>`,
  ].join("");
  parts.push(node(n7, row2Y, w7, row2H, "ESCAPE LIMPO", "CO₂ · H₂O · N₂", K.green, extra7));

  // row2 arrows right -> left
  parts.push(arrow(n5 - 8, 706, n6 + w6 + 8, 706, { stroke: "#c58a5a", width: 3, dash: "8 10", speed: 56 }));
  parts.push(arrow(n6 - 8, 706, n7 + w7 + 8, 706, { stroke: K.green, width: 3, dash: "8 10", speed: 56 }));

  // feedback loop sonda -> ECU
  parts.push(flowPath("M740 634 V 568 Q 740 552 724 552 H 392 Q 376 552 376 536 V 476", { stroke: K.blue, width: 3.2, dash: "9 11", speed: 62 }));
  parts.push(tip(376, 472, -90, K.blue, 11));
  parts.push(T(554, 540, "MALHA FECHADA · SINAL λ → ECU", { size: 13, fill: K.blue, mono: true, anchor: "middle", spacing: 0.8, weight: 700 }));

  // footer strip
  parts.push(`<rect x="80" y="824" width="840" height="54" rx="18" fill="${K.panel}" stroke="${K.line}" stroke-width="1.4"/>`);
  parts.push(T(500, 858, "SENSORES → ECU → BICO → MISTURA → SONDA λ → CATALISADOR", { size: 14, fill: K.mid, mono: true, anchor: "middle", spacing: 1 }));

  return parts.join("\n");
}

export function buildInjectionSvg({ title = "", subtitle = "", bullets = [], sceneNumber = "01", variant = "", eyebrow = "DIAGRAMA TÉCNICO" }) {
  void bullets;
  void eyebrow;
  const num = Number(String(sceneNumber).replace(/\D/g, "")) || 1;
  const uid = `inj${num}`;
  const byVariant = {
    hook: buildInjHook,
    sensors_ecu: buildInjSensors,
    injector_pulse: buildInjInjector,
    stoich_mix: buildInjMix,
    closed_loop: buildInjClosedLoop,
    port_vs_direct: buildInjCompare,
    recap: buildInjRecap,
  };
  const byNumber = [buildInjHook, buildInjSensors, buildInjInjector, buildInjMix, buildInjClosedLoop, buildInjCompare, buildInjRecap];
  const builder = byVariant[variant] || byNumber[Math.min(Math.max(num, 1), 7) - 1];
  const body = builder({ uid, title, subtitle, sceneNumber, bullets });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000" role="img" aria-label="${escapeXml(title)}">\n${body}\n</svg>\n`;
}
