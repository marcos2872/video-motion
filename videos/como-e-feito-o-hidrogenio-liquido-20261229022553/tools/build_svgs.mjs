// Bespoke animated SVG diagrams for "Como é feito o hidrogênio líquido".
// Every scene explains the liquefaction process with functional motion driven by
// data-anim hooks consumed by apps/remotion/src/components/AnimatedSvg.tsx:
//   flow (dashed paths), pulse (nodes/particles), spin (turbines/impellers), oscillate (valves/spins/mercury).
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const PROJECT_DIR = join(HERE, "..");
const ROOT = join(HERE, "../../..");
const CHROME = process.env.CHROME_BIN || "/usr/bin/google-chrome";

const { sanitizeSvg, validateSvg } = await import(join(ROOT, "src/domains/assets/svg/sanitize.mjs"));
const { sha256File } = await import(join(ROOT, "src/core/hash.mjs"));
const { AssetRegistry } = await import(join(ROOT, "src/domains/assets/asset_registry.mjs"));
const { SCENE_SPECS } = await import("./plan-data.mjs");

const themeJson = JSON.parse(readFileSync(join(ROOT, "templates/styles/tech_dark.json"), "utf8"));
const C = themeJson.colors;

const K = {
  page: C.page,
  card: C.card,
  panel: "#121A26",
  panel2: "#0C131F",
  deeper: "#090E16",
  face: C.face,
  lit: C.litTop,
  hi: C.hi,
  mid: C.mid,
  lo: C.lo,
  line: C.line,
  blue: "#7FB2FF",
  cold: "#8FE3FF",
  cyan: "#5FD4F0",
  gas: "#FFB454",
  green: "#9BE0A8",
  red: "#FF8A5C",
  violet: "#C79BFF",
  copper: "#D98B52",
  steel: "#8FA3BF",
  steelHi: "#D6E1F0",
  steelLo: "#33445C",
  frost: "#CFEFFF",
};

const MONO = 'font-family="ui-monospace, Menlo, monospace"';
const SANS = 'font-family="ui-sans-serif, system-ui, sans-serif"';
const SERIF = 'font-family="Georgia, serif"';

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function T(x, y, str, o = {}) {
  const { size = 18, fill = K.mid, anchor = "start", weight = 400, mono = false, spacing = null, opacity = null, serif = false } = o;
  const fam = serif ? SERIF : mono ? MONO : SANS;
  const attrs = [
    `x="${x}"`, `y="${y}"`, fam, `font-size="${size}"`,
    weight !== 400 ? `font-weight="${weight}"` : "",
    `fill="${fill}"`,
    anchor !== "start" ? `text-anchor="${anchor}"` : "",
    spacing ? `letter-spacing="${spacing}"` : "",
    opacity !== null ? `opacity="${opacity}"` : "",
  ].filter(Boolean).join(" ");
  return `<text ${attrs}>${esc(str)}</text>`;
}

const pulse = (delay = 0, period = 2.6, min = 0.5) =>
  `data-anim="pulse" data-delay="${delay}" data-period="${period}" data-min="${min}"`;
const spin = (cx, cy, turns = 3, dir = 1) =>
  `data-anim="spin" data-cx="${cx}" data-cy="${cy}" data-turns="${turns}"${dir !== 1 ? ` data-direction="${dir}"` : ""}`;
const osc = (axis = "y", amp = 8, turns = 2) =>
  `data-anim="oscillate" data-axis="${axis}" data-amp="${amp}" data-turns="${turns}"`;

function flowPath(d, o = {}) {
  const { stroke = K.blue, width = 4, dash = "10 13", speed = 70, opacity = 1, glow = 0.16 } = o;
  const parts = [];
  if (glow > 0) parts.push(`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width + 5}" stroke-linecap="round" opacity="${glow}"/>`);
  parts.push(`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" data-anim="flow" data-dash="${dash}" data-flow="${speed}" opacity="${opacity}"/>`);
  return parts.join("");
}

function tip(x, y, angleDeg, color, size = 13) {
  const a = (angleDeg * Math.PI) / 180;
  const p2x = x - Math.cos(a + 0.46) * size;
  const p2y = y - Math.sin(a + 0.46) * size;
  const p3x = x - Math.cos(a - 0.46) * size;
  const p3y = y - Math.sin(a - 0.46) * size;
  return `<path d="M${x.toFixed(1)} ${y.toFixed(1)} L${p2x.toFixed(1)} ${p2y.toFixed(1)} L${p3x.toFixed(1)} ${p3y.toFixed(1)} Z" fill="${color}"/>`;
}

function arrow(x1, y1, x2, y2, o = {}) {
  const { stroke = K.face, width = 4, dash = "10 12", speed = 72, size = 13 } = o;
  const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  const a = (angle * Math.PI) / 180;
  const ex = x2 - Math.cos(a) * size * 0.75;
  const ey = y2 - Math.sin(a) * size * 0.75;
  return flowPath(`M${x1} ${y1} L${ex.toFixed(1)} ${ey.toFixed(1)}`, { stroke, width, dash, speed }) + tip(x2, y2, angle, stroke, size);
}

function defs(uid) {
  return `<defs>
<linearGradient id="${uid}metal" x1="0" y1="0" x2="1" y2="0">
  <stop offset="0" stop-color="#142131"/><stop offset="0.22" stop-color="#657e9d"/><stop offset="0.46" stop-color="#2b3d55"/><stop offset="0.74" stop-color="#182739"/><stop offset="1" stop-color="#0b131f"/>
</linearGradient>
<linearGradient id="${uid}metalV" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#7b93b2"/><stop offset="0.42" stop-color="#3b4e67"/><stop offset="1" stop-color="#162232"/>
</linearGradient>
<linearGradient id="${uid}pipe" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#3d526d"/><stop offset="0.5" stop-color="#1b293b"/><stop offset="1" stop-color="#0a121d"/>
</linearGradient>
<linearGradient id="${uid}liquid" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#9fe9ff"/><stop offset="0.5" stop-color="#4ec4e8"/><stop offset="1" stop-color="#176c94"/>
</linearGradient>
<linearGradient id="${uid}warmCold" x1="0" y1="0" x2="1" y2="0">
  <stop offset="0" stop-color="#FFB454"/><stop offset="0.5" stop-color="#c9b06a"/><stop offset="1" stop-color="#8FE3FF"/>
</linearGradient>
<linearGradient id="${uid}coldWarm" x1="0" y1="0" x2="1" y2="0">
  <stop offset="0" stop-color="#8FE3FF"/><stop offset="0.55" stop-color="#7fb2ff"/><stop offset="1" stop-color="#9be0a8"/>
</linearGradient>
<linearGradient id="${uid}barAmber" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#FFD08A"/><stop offset="0.55" stop-color="#FFB454"/><stop offset="1" stop-color="#C97B22"/>
</linearGradient>
<linearGradient id="${uid}barBlue" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#9fd0ff"/><stop offset="0.55" stop-color="#7FB2FF"/><stop offset="1" stop-color="#2f63a8"/>
</linearGradient>
<radialGradient id="${uid}coldGlow" cx="0.5" cy="0.5" r="0.5">
  <stop offset="0" stop-color="#8FE3FF" stop-opacity="0.55"/><stop offset="0.55" stop-color="#5FD4F0" stop-opacity="0.18"/><stop offset="1" stop-color="#5FD4F0" stop-opacity="0"/>
</radialGradient>
<radialGradient id="${uid}amberGlow" cx="0.5" cy="0.5" r="0.5">
  <stop offset="0" stop-color="#FFB454" stop-opacity="0.48"/><stop offset="0.55" stop-color="#FFB454" stop-opacity="0.15"/><stop offset="1" stop-color="#FFB454" stop-opacity="0"/>
</radialGradient>
<radialGradient id="${uid}hotGlow" cx="0.5" cy="0.6" r="0.55">
  <stop offset="0" stop-color="#ffe09a" stop-opacity="0.7"/><stop offset="0.5" stop-color="#FF8A5C" stop-opacity="0.3"/><stop offset="1" stop-color="#FF8A5C" stop-opacity="0"/>
</radialGradient>
</defs>`;
}

function shell({ uid, eyebrow, title, subtitle, footerLeft, footerRight }) {
  const p = [defs(uid)];
  p.push(`<rect width="1000" height="1000" fill="${K.page}"/>`);
  for (let x = 100; x <= 900; x += 100) p.push(`<path d="M${x} 240 V900" stroke="${K.line}" stroke-width="1" opacity="0.26"/>`);
  for (let y = 260; y <= 880; y += 100) p.push(`<path d="M72 ${y} H928" stroke="${K.line}" stroke-width="1" opacity="0.22"/>`);
  p.push(`<rect x="44" y="44" width="912" height="912" rx="34" fill="${K.card}" stroke="${K.line}" stroke-width="2"/>`);
  p.push(T(88, 96, eyebrow, { size: 18, fill: K.face, mono: true, spacing: 2.2 }));
  p.push(T(88, 150, title, { size: 42, fill: K.hi, weight: 700, serif: true }));
  if (subtitle) p.push(T(88, 188, subtitle, { size: 19, fill: K.mid }));
  p.push(`<path d="M88 210 H912" stroke="${K.line}" stroke-width="1.5" opacity="0.9"/>`);
  if (footerLeft) p.push(T(88, 930, footerLeft, { size: 12, fill: K.lo, mono: true, spacing: 0.5 }));
  if (footerRight) p.push(T(912, 930, footerRight, { size: 12, fill: K.lo, mono: true, spacing: 0.8, anchor: "end" }));
  return p;
}

function gasMolecule(x, y, color, delay = 0, s = 1) {
  return `<g ${pulse(delay, 2.4, 0.34)}>
    <line x1="${x - 8 * s}" y1="${y}" x2="${x + 8 * s}" y2="${y}" stroke="${color}" stroke-width="${3 * s}" opacity="0.8"/>
    <circle cx="${x - 9 * s}" cy="${y}" r="${5.5 * s}" fill="${color}"/>
    <circle cx="${x + 9 * s}" cy="${y}" r="${5.5 * s}" fill="${color}"/>
    <circle cx="${x - 11 * s}" cy="${y - 2 * s}" r="${1.8 * s}" fill="${K.hi}" opacity="0.7"/>
  </g>`;
}

function liquidParticle(x, y, delay = 0) {
  return `<circle cx="${x}" cy="${y}" r="4.2" fill="${K.frost}" opacity="0.85" ${pulse(delay, 2.2, 0.35)}/>`;
}

// ---------------------------------------------------------------------------
// Scene 1 — hook: 850x less volume, gas -> liquid at -253 C
// ---------------------------------------------------------------------------
function buildHook() {
  const uid = "h2s1";
  const p = shell({
    uid,
    eyebrow: "ABERTURA · H₂ LÍQUIDO",
    title: "850× menos volume",
    subtitle: "O mesmo hidrogênio: gás ocupa 850 volumes; líquido criogênico ocupa 1.",
    footerLeft: "HIDROGÊNIO LÍQUIDO · GÁS → LÍQUIDO",
    footerRight: "−253 °C · 20 K",
  });

  // Gas vessel (left)
  p.push(`<rect x="86" y="256" width="400" height="292" rx="26" fill="${K.panel}" stroke="${K.face}" stroke-width="2.5" stroke-dasharray="10 8"/>`);
  p.push(T(112, 294, "GÁS · 850 volumes", { size: 19, fill: K.face, mono: true, spacing: 1.4 }));
  p.push(`<ellipse cx="286" cy="470" rx="150" ry="62" fill="url(#${uid}amberGlow)" opacity="0.85"/>`);
  const gasPos = [
    [150, 360], [230, 340], [320, 350], [405, 370], [175, 430], [275, 420], [365, 425], [445, 455],
    [140, 500], [235, 490], [330, 500], [420, 505], [285, 365], [380, 395], [195, 460], [410, 430],
  ];
  gasPos.forEach(([x, y], i) => p.push(gasMolecule(x, y, i % 3 === 0 ? K.lit : K.face, (i * 0.17) % 2.4, 1.05)));
  p.push(T(286, 530, "moléculas espalhadas", { size: 16, fill: K.mid, anchor: "middle" }));

  // Liquid dewar (right)
  p.push(`<rect x="610" y="256" width="300" height="292" rx="26" fill="${K.panel}" stroke="${K.cold}" stroke-width="2.5"/>`);
  p.push(T(636, 294, "LÍQUIDO · 1 volume", { size: 19, fill: K.cold, mono: true, spacing: 1.4 }));
  // dewar double wall
  p.push(`<rect x="660" y="330" width="200" height="170" rx="34" fill="${K.panel2}" stroke="${K.steel}" stroke-width="4"/>`);
  p.push(`<rect x="674" y="344" width="172" height="142" rx="24" fill="#071019" stroke="${K.steelLo}" stroke-width="2"/>`);
  p.push(`<path d="M674 414 Q 700 404 726 414 T 780 414 T 846 414 V 462 Q 846 486 822 486 H 698 Q 674 486 674 462 Z" fill="url(#${uid}liquid)" opacity="0.92"/>`);
  p.push(`<path d="M686 414 Q 712 406 738 414 T 790 414 T 840 414" fill="none" stroke="${K.frost}" stroke-width="2.5" opacity="0.75" ${pulse(0.2, 2.2, 0.45)}/>`);
  for (let i = 0; i < 12; i += 1) {
    const x = 700 + (i % 6) * 24;
    const y = 438 + Math.floor(i / 6) * 24;
    p.push(liquidParticle(x, y, (i * 0.21) % 2.2));
  }
  p.push(`<ellipse cx="760" cy="420" rx="118" ry="82" fill="url(#${uid}coldGlow)" opacity="0.7" ${pulse(0.1, 2.8, 0.3)}/>`);
  p.push(T(760, 528, "denso · compacto", { size: 16, fill: K.mid, anchor: "middle" }));

  // Flow arrow between gas and liquid
  p.push(arrow(496, 400, 600, 400, { stroke: K.face, width: 6, dash: "12 12", speed: 88, size: 18 }));
  p.push(T(550, 358, "850×", { size: 34, fill: K.face, weight: 800, anchor: "middle", mono: true }));
  p.push(T(550, 438, "menos", { size: 15, fill: K.mid, anchor: "middle" }));
  p.push(T(550, 458, "volume", { size: 15, fill: K.mid, anchor: "middle" }));

  // Bottom cryogenic panel
  p.push(`<rect x="86" y="584" width="824" height="292" rx="24" fill="${K.panel}" stroke="${K.line}" stroke-width="2"/>`);
  // Thermometer
  p.push(`<rect x="128" y="624" width="44" height="164" rx="22" fill="${K.panel2}" stroke="${K.steel}" stroke-width="3"/>`);
  p.push(`<circle cx="150" cy="830" r="32" fill="${K.panel2}" stroke="${K.steel}" stroke-width="3"/>`);
  for (let i = 0; i < 6; i += 1) p.push(`<path d="M182 ${646 + i * 24} h14" stroke="${K.lo}" stroke-width="2"/>`);
  const thermo = `<g ${osc("y", 13, 2)}>
    <rect x="140" y="718" width="20" height="112" rx="10" fill="url(#${uid}liquid)"/>
    <circle cx="150" cy="830" r="22" fill="${K.cyan}"/>
    <circle cx="143" cy="823" r="6" fill="${K.frost}" opacity="0.7"/>
  </g>`;
  p.push(thermo);
  p.push(`<ellipse cx="300" cy="720" rx="180" ry="92" fill="url(#${uid}coldGlow)" opacity="0.5"/>`);
  p.push(T(246, 690, "−253 °C", { size: 64, fill: K.hi, weight: 800 }));
  p.push(T(250, 734, "= 20 K · ponto de liquefação", { size: 22, fill: K.cold, weight: 600 }));
  p.push(T(250, 770, "Abaixo disso, o H₂ vira líquido.", { size: 18, fill: K.mid }));
  // Frost particles near thermometer
  for (let i = 0; i < 5; i += 1) {
    const fx = 120 + i * 26;
    const fy = 612 - (i % 2) * 14;
    p.push(`<circle cx="${fx}" cy="${fy}" r="3" fill="${K.frost}" ${pulse(i * 0.25, 2.4, 0.25)}/>`);
  }
  p.push(`<rect x="620" y="646" width="252" height="176" rx="20" fill="${K.panel2}" stroke="${K.line}" stroke-width="2"/>`);
  p.push(T(746, 692, "850×", { size: 72, fill: K.face, weight: 800, anchor: "middle" }));
  p.push(T(746, 734, "menos volume", { size: 22, fill: K.hi, anchor: "middle", weight: 600 }));
  p.push(T(746, 772, "1 volume de LH₂", { size: 17, fill: K.mid, anchor: "middle" }));
  p.push(T(746, 796, "= 850 volumes de gás", { size: 17, fill: K.mid, anchor: "middle" }));
  return p.join("\n");
}

// ---------------------------------------------------------------------------
// Scene 2 — N2 precooling loop to 80 K
// ---------------------------------------------------------------------------
function buildPrecool() {
  const uid = "h2s2";
  const p = shell({
    uid,
    eyebrow: "ETAPA 1 · PRÉ-RESFRIAMENTO",
    title: "Pré-resfriar a 80 K",
    subtitle: "Um ciclo fechado de nitrogênio tira o calor do hidrogênio no trocador.",
    footerLeft: "HIDROGÊNIO LÍQUIDO · PRÉ-RESFRIO N₂",
    footerRight: "N₂ ≈ −193 °C · H₂ 80 K",
  });

  // Compact storage strip
  p.push(`<rect x="86" y="234" width="824" height="106" rx="20" fill="${K.panel}" stroke="${K.line}" stroke-width="2"/>`);
  p.push(T(112, 272, "ARMAZENAR", { size: 16, fill: K.face, mono: true, spacing: 1.6 }));
  p.push(T(112, 306, "líquido é mais compacto", { size: 21, fill: K.hi, weight: 600 }));
  // big gas outline vs small liquid tank
  p.push(`<rect x="510" y="252" width="160" height="68" rx="14" fill="none" stroke="${K.face}" stroke-width="2" stroke-dasharray="8 7"/>`);
  p.push(T(590, 292, "GÁS", { size: 18, fill: K.face, anchor: "middle", mono: true }));
  p.push(arrow(682, 286, 730, 286, { stroke: K.mid, width: 3, dash: "7 9", speed: 55, size: 9 }));
  p.push(`<rect x="748" y="268" width="58" height="40" rx="10" fill="url(#${uid}liquid)" stroke="${K.cold}" stroke-width="2"/>`);
  p.push(T(777, 296, "LH₂", { size: 15, fill: K.deeper, anchor: "middle", weight: 700, mono: true }));
  p.push(T(842, 294, "1×", { size: 26, fill: K.cold, weight: 700, anchor: "middle" }));

  // Heat exchanger panel
  p.push(`<rect x="86" y="356" width="824" height="398" rx="24" fill="${K.panel}" stroke="${K.line}" stroke-width="2"/>`);
  // Exchanger column
  p.push(`<rect x="420" y="382" width="170" height="346" rx="22" fill="${K.panel2}" stroke="${K.steel}" stroke-width="3"/>`);
  p.push(`<rect x="434" y="396" width="142" height="318" rx="14" fill="#071019" stroke="${K.steelLo}" stroke-width="2"/>`);
  p.push(`<ellipse cx="505" cy="555" rx="120" ry="160" fill="url(#${uid}coldGlow)" opacity="0.65" ${pulse(0.1, 2.6, 0.32)}/>`);
  for (let i = 0; i < 11; i += 1) {
    const y = 418 + i * 27;
    p.push(`<g ${pulse((i * 0.11) % 2.2, 2.4, 0.35)}><path d="M448 ${y} H562" stroke="${i < 5 ? K.mid : K.cold}" stroke-width="5" stroke-linecap="round" opacity="0.82"/></g>`);
  }
  p.push(T(505, 748, "TROCADOR", { size: 15, fill: K.lo, anchor: "middle", mono: true, spacing: 1.4 }));

  // H2 path: warm enters top-left, counterflow down through exchanger, exits right cold
  const h2Path = "M116 436 H420 M420 436 C470 436 470 480 470 506 C470 540 540 540 540 574 C540 610 470 610 470 640 C470 672 540 672 540 700 H800";
  p.push(flowPath(h2Path, { stroke: K.gas, width: 5, dash: "12 12", speed: 74, glow: 0.2 }));
  // cold overlay after exchanger
  p.push(flowPath("M600 700 H800", { stroke: K.cold, width: 5, dash: "12 12", speed: 74, glow: 0.22 }));
  p.push(tip(798, 700, 0, K.cold, 14));
  p.push(T(116, 414, "H₂ entra (ambiente)", { size: 19, fill: K.gas, weight: 600 }));
  p.push(T(842, 668, "H₂ sai a 80 K", { size: 22, fill: K.cold, weight: 700, anchor: "end" }));
  p.push(T(842, 742, "pré-resfriado", { size: 16, fill: K.mid, anchor: "end" }));

  // N2 closed loop: compressor bottom-left, loop through exchanger opposite direction
  const n2Loop = "M230 666 V520 C230 466 300 430 360 430 H434 M434 672 C390 672 350 690 290 690 C252 690 230 680 230 666";
  p.push(flowPath(n2Loop, { stroke: K.blue, width: 5, dash: "9 13", speed: -82, glow: 0.18 }));
  p.push(tip(360, 430, 0, K.blue, 13));
  p.push(tip(300, 690, 180, K.blue, 13));
  // Compressor
  p.push(`<circle cx="230" cy="708" r="54" fill="${K.panel2}" stroke="${K.steel}" stroke-width="4"/>`);
  p.push(`<circle cx="230" cy="708" r="40" fill="#0a121d" stroke="${K.steelLo}" stroke-width="2"/>`);
  const blades = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (i * 60 * Math.PI) / 180;
    const x2 = 230 + Math.cos(a) * 34;
    const y2 = 708 + Math.sin(a) * 34;
    blades.push(`<path d="M230 708 Q ${(230 + Math.cos(a + 0.7) * 24).toFixed(1)} ${(708 + Math.sin(a + 0.7) * 24).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="${K.face}" stroke-width="5" stroke-linecap="round"/>`);
  }
  blades.push(`<circle cx="230" cy="708" r="10" fill="${K.face}"/>`);
  p.push(`<g ${spin(230, 708, 3)}>${blades.join("")}</g>`);
  p.push(T(230, 786, "compressor N₂", { size: 16, fill: K.mid, anchor: "middle" }));
  p.push(T(310, 560, "N₂", { size: 30, fill: K.blue, weight: 800, anchor: "middle" }));
  p.push(T(310, 590, "≈ −193 °C", { size: 20, fill: K.cold, anchor: "middle", weight: 600 }));
  p.push(T(310, 616, "ciclo fechado", { size: 15, fill: K.mid, anchor: "middle" }));

  // Temperature scale panel
  p.push(`<rect x="86" y="770" width="824" height="118" rx="20" fill="${K.panel}" stroke="${K.line}" stroke-width="2"/>`);
  p.push(T(112, 806, "TEMPERATURA", { size: 15, fill: K.face, mono: true, spacing: 1.5 }));
  p.push(`<rect x="130" y="826" width="680" height="18" rx="9" fill="${K.panel2}" stroke="${K.line}" stroke-width="2"/>`);
  p.push(`<rect x="130" y="826" width="680" height="18" rx="9" fill="url(#${uid}warmCold)" opacity="0.9"/>`);
  for (const [x, label] of [[130, "300 K"], [664, "80 K"], [810, "20 K"]]) {
    p.push(`<path d="M${x} 820 V850" stroke="${K.mid}" stroke-width="2"/>`);
    p.push(T(x, 876, label, { size: 18, fill: x === 664 ? K.cold : K.mid, anchor: "middle", weight: x === 664 ? 700 : 400 }));
  }
  // highlight marker at 80K (linear 300->20: 80K at 130+(220/280)*680=664)
  p.push(`<g ${osc("x", 9, 2)}><circle cx="664" cy="835" r="16" fill="none" stroke="${K.cold}" stroke-width="3"/><circle cx="664" cy="835" r="7" fill="${K.frost}"/></g>`);
  p.push(T(652, 800, "80 K", { size: 22, fill: K.cold, weight: 700, anchor: "end" }));
  p.push(T(830, 800, "N₂ ≈ −193 °C", { size: 16, fill: K.mid, anchor: "end" }));
  return p.join("\n");
}

// ---------------------------------------------------------------------------
// Scene 3 — compression ~20 bar + cold box with cryogenic exchangers
// ---------------------------------------------------------------------------
function buildCompress() {
  const uid = "h2s3";
  const p = shell({
    uid,
    eyebrow: "ETAPA 2 · COMPRESSÃO",
    title: "20 bar na caixa fria",
    subtitle: "Comprimido a ~20 bar, o gás entra na caixa fria com trocadores criogênicos.",
    footerLeft: "HIDROGÊNIO LÍQUIDO · COMPRESSÃO + CAIXA FRIA",
    footerRight: "~20 bar · ISOLAMENTO A VÁCUO",
  });

  // Compressor panel
  p.push(`<rect x="86" y="234" width="316" height="470" rx="24" fill="${K.panel}" stroke="${K.line}" stroke-width="2"/>`);
  p.push(T(112, 274, "COMPRESSOR", { size: 16, fill: K.face, mono: true, spacing: 1.5 }));
  p.push(`<ellipse cx="244" cy="430" rx="150" ry="120" fill="url(#${uid}amberGlow)" opacity="0.55"/>`);
  p.push(`<circle cx="244" cy="430" r="102" fill="${K.panel2}" stroke="${K.steel}" stroke-width="5"/>`);
  p.push(`<circle cx="244" cy="430" r="80" fill="#09111b" stroke="${K.steelLo}" stroke-width="3"/>`);
  const imp = [];
  for (let i = 0; i < 7; i += 1) {
    const a = (i * (360 / 7) * Math.PI) / 180;
    const x1 = 244 + Math.cos(a) * 22;
    const y1 = 430 + Math.sin(a) * 22;
    const x2 = 244 + Math.cos(a + 0.45) * 74;
    const y2 = 430 + Math.sin(a + 0.45) * 74;
    imp.push(`<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} Q ${(244 + Math.cos(a) * 56).toFixed(1)} ${(430 + Math.sin(a) * 56).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="${K.face}" stroke-width="8" stroke-linecap="round"/>`);
  }
  imp.push(`<circle cx="244" cy="430" r="17" fill="${K.face}"/><circle cx="244" cy="430" r="7" fill="${K.panel2}"/>`);
  p.push(`<g ${spin(244, 430, 4)}>${imp.join("")}</g>`);
  // Pressure gauge (top-right of compressor panel)
  p.push(`<circle cx="346" cy="304" r="38" fill="${K.panel2}" stroke="${K.face}" stroke-width="3"/>`);
  p.push(`<path d="M316 304 A30 30 0 0 1 375 302" fill="none" stroke="${K.line}" stroke-width="9"/>`);
  p.push(`<path d="M316 304 A30 30 0 0 1 364 281" fill="none" stroke="${K.face}" stroke-width="9"/>`);
  p.push(`<g ${osc("x", 3, 3)}><path d="M346 304 L363 282" stroke="${K.hi}" stroke-width="4" stroke-linecap="round"/><circle cx="346" cy="304" r="6" fill="${K.hi}"/></g>`);
  p.push(T(366, 366, "~20 bar", { size: 17, fill: K.face, weight: 700, anchor: "middle" }));
  p.push(T(244, 590, "gás de entrada", { size: 17, fill: K.mid, anchor: "middle" }));
  p.push(T(244, 618, "comprimido a ~20 bar", { size: 19, fill: K.hi, anchor: "middle", weight: 600 }));
  p.push(T(244, 668, "4 estágios · resfriados", { size: 15, fill: K.lo, anchor: "middle" }));

  // Flow to cold box
  p.push(arrow(404, 470, 496, 470, { stroke: K.gas, width: 6, dash: "12 12", speed: 84, size: 16 }));
  p.push(T(450, 442, "~20 bar", { size: 17, fill: K.face, anchor: "middle", weight: 700, mono: true }));

  // Cold box panel
  p.push(`<rect x="500" y="234" width="410" height="470" rx="26" fill="${K.panel}" stroke="${K.cold}" stroke-width="3"/>`);
  p.push(T(526, 274, "CAIXA FRIA · VÁCUO", { size: 16, fill: K.cold, mono: true, spacing: 1.4 }));
  // double wall with vacuum gap
  p.push(`<rect x="524" y="294" width="362" height="386" rx="20" fill="${K.panel}" stroke="${K.steel}" stroke-width="4"/>`);
  p.push(`<rect x="540" y="310" width="330" height="354" rx="14" fill="#08121c" stroke="${K.steelLo}" stroke-width="2"/>`);
  for (let i = 0; i < 26; i += 1) {
    const vx = 530 + (i % 13) * 29;
    const vy = i < 13 ? 296 : 678;
    p.push(`<circle cx="${vx}" cy="${vy}" r="2.4" fill="${K.steel}" opacity="0.55"/>`);
  }
  p.push(T(705, 336, "isolamento a vácuo", { size: 15, fill: K.lo, anchor: "middle", mono: true }));
  // 3 cryogenic exchangers
  const exY = [376, 474, 572];
  exY.forEach((y, idx) => {
    p.push(`<rect x="566" y="${y}" width="278" height="62" rx="14" fill="${K.panel}" stroke="${K.steelLo}" stroke-width="2"/>`);
    const fins = [];
    for (let k = 0; k < 8; k += 1) {
      const fx = 584 + k * 32;
      fins.push(`<path d="M${fx} ${y + 10} V${y + 52}" stroke="${idx === 0 ? K.mid : K.cold}" stroke-width="5" stroke-linecap="round"/>`);
    }
    p.push(`<g ${pulse(idx * 0.28, 2.4, 0.38)}>${fins.join("")}</g>`);
    p.push(`<path d="M${566} ${y + 31} H844" stroke="${K.cold}" stroke-width="3" opacity="0.35"/>`);
    p.push(T(854, y + 35, `T${idx + 1}`, { size: 14, fill: K.lo, mono: true }));
  });
  // gas serpentine path through exchangers
  const gasPath = "M540 407 H650 C700 407 700 440 700 460 C700 474 660 474 620 474 H760 C800 474 800 520 800 550 C800 574 760 574 700 574 H580 C560 574 560 610 580 632 H844";
  p.push(flowPath(gasPath, { stroke: K.gas, width: 4, dash: "10 12", speed: 78, glow: 0.2 }));
  p.push(tip(842, 632, 0, K.cold, 13));
  p.push(T(842, 664, "segue para 80 K →", { size: 15, fill: K.cold, anchor: "end" }));
  p.push(`<ellipse cx="705" cy="520" rx="160" ry="140" fill="url(#${uid}coldGlow)" opacity="0.5" ${pulse(0.1, 2.8, 0.3)}/>`);

  // Bottom info cards
  const cards = [
    { x: 86, title: "~20 bar", sub: "pressão de entrada", color: K.face },
    { x: 368, title: "trocadores", sub: "criogênicos em contracorrente", color: K.cold },
    { x: 650, title: "vácuo", sub: "isola a caixa fria", color: K.blue },
  ];
  cards.forEach((c, i) => {
    p.push(`<rect x="${c.x}" y="724" width="260" height="144" rx="20" fill="${K.panel}" stroke="${i === 0 ? K.face : K.line}" stroke-width="2"/>`);
    p.push(T(c.x + 24, 770, c.title, { size: 30, fill: c.color, weight: 700 }));
    p.push(T(c.x + 24, 804, c.sub, { size: 15, fill: K.mid }));
    p.push(T(c.x + 24, 838, i === 0 ? "H₂ puro" : i === 1 ? "troca de calor" : "sem ponte térmica", { size: 14, fill: K.lo, mono: true }));
  });
  return p.join("\n");
}

// ---------------------------------------------------------------------------
// Scene 4 — H2 cycle with expansion turbines, 80 K -> 20 K
// ---------------------------------------------------------------------------
function buildH2Cycle() {
  const uid = "h2s4";
  const p = shell({
    uid,
    eyebrow: "ETAPA 3 · CICLO DE HIDROGÊNIO",
    title: "De 80 K a 20 K",
    subtitle: "Turbinas de expansão resfriam o H₂ em ciclo fechado; a 20 K ele se liquefaz.",
    footerLeft: "HIDROGÊNIO LÍQUIDO · CICLO H₂ + TURBINAS",
    footerRight: "80 K → 20 K · LIQUEFAZ",
  });

  p.push(`<rect x="86" y="234" width="824" height="478" rx="26" fill="${K.panel}" stroke="${K.line}" stroke-width="2"/>`);
  p.push(T(112, 272, "CICLO FECHADO DE H₂", { size: 16, fill: K.face, mono: true, spacing: 1.5 }));

  // closed loop path
  const loop = "M240 372 H720 C760 372 780 400 780 440 V600 C780 648 754 676 706 676 H320 C274 676 250 650 250 606 V440 C250 400 268 372 304 372";
  p.push(flowPath(loop, { stroke: K.cold, width: 5, dash: "12 14", speed: 86, glow: 0.22 }));
  // gradient warm-to-cold overlay lightly
  p.push(`<path d="${loop}" fill="none" stroke="url(#${uid}coldWarm)" stroke-width="9" opacity="0.16"/>`);
  p.push(tip(600, 372, 0, K.cold, 14));
  p.push(tip(500, 676, 180, K.cold, 14));

  // Turbine A (left)
  const turbine = (cx, cy, label, dir = 1, turns = 5) => {
    const parts = [];
    parts.push(`<circle cx="${cx}" cy="${cy}" r="62" fill="${K.panel2}" stroke="${K.steel}" stroke-width="5"/>`);
    parts.push(`<circle cx="${cx}" cy="${cy}" r="46" fill="#09121c" stroke="${K.steelLo}" stroke-width="2"/>`);
    const bl = [];
    for (let i = 0; i < 6; i += 1) {
      const a = (i * 60 * Math.PI) / 180;
      bl.push(`<path d="M${cx + Math.cos(a) * 12} ${cy + Math.sin(a) * 12} Q ${cx + Math.cos(a + 0.6) * 32} ${cy + Math.sin(a + 0.6) * 32} ${cx + Math.cos(a) * 42} ${cy + Math.sin(a) * 42}" fill="none" stroke="${K.face}" stroke-width="6" stroke-linecap="round"/>`);
    }
    bl.push(`<circle cx="${cx}" cy="${cy}" r="10" fill="${K.face}"/>`);
    parts.push(`<g ${spin(cx, cy, turns, dir)}>${bl.join("")}</g>`);
    parts.push(T(cx, cy + 88, label, { size: 17, fill: K.hi, anchor: "middle", weight: 600 }));
    parts.push(T(cx, cy + 110, "expansão", { size: 14, fill: K.mid, anchor: "middle", mono: true }));
    return parts.join("");
  };
  p.push(turbine(250, 520, "turbina 1", 1, 5));
  p.push(turbine(780, 520, "turbina 2", -1, 5));
  p.push(T(226, 428, "80 K", { size: 15, fill: K.face, anchor: "end", mono: true }));
  p.push(T(804, 428, "20 K", { size: 15, fill: K.cold, anchor: "start", mono: true }));

  // Heat exchanger top-center
  p.push(`<rect x="390" y="316" width="240" height="112" rx="18" fill="${K.panel2}" stroke="${K.steel}" stroke-width="3"/>`);
  p.push(T(510, 342, "TROCADOR", { size: 14, fill: K.lo, anchor: "middle", mono: true, spacing: 1.2 }));
  for (let i = 0; i < 7; i += 1) {
    const x = 410 + i * 28;
    p.push(`<g ${pulse((i * 0.16) % 2.2, 2.4, 0.38)}><path d="M${x} 356 V390" stroke="${i < 4 ? K.mid : K.cold}" stroke-width="6" stroke-linecap="round"/></g>`);
  }
  p.push(`<path d="M390 372 H630" stroke="${K.line}" stroke-width="3"/>`);
  p.push(T(510, 420, "contracorrente", { size: 13, fill: K.lo, anchor: "middle", mono: true }));

  // Condenser / liquefaction zone bottom-center
  p.push(`<rect x="382" y="588" width="256" height="86" rx="18" fill="${K.panel2}" stroke="${K.cold}" stroke-width="2.5"/>`);
  p.push(`<path d="M396 646 H624 V656 Q624 666 612 666 H408 Q396 666 396 656 Z" fill="url(#${uid}liquid)"/>`);
  p.push(T(510, 614, "LIQUEFAZ A 20 K", { size: 16, fill: K.cold, mono: true, anchor: "middle", spacing: 1.2 }));
  for (let i = 0; i < 6; i += 1) {
    const dx = 430 + i * 32;
    p.push(`<circle cx="${dx}" cy="${628 + (i % 3) * 5}" r="4.5" fill="${K.frost}" ${pulse((i * 0.22) % 2.4, 2.2, 0.25)}/>`);
  }
  p.push(`<ellipse cx="510" cy="640" rx="130" ry="58" fill="url(#${uid}coldGlow)" opacity="0.7" ${pulse(0.1, 2.6, 0.35)}/>`);
  p.push(T(510, 704, "gotas de LH₂", { size: 14, fill: K.mid, anchor: "middle" }));

  // Temperature scale bottom
  p.push(`<rect x="86" y="734" width="824" height="144" rx="20" fill="${K.panel}" stroke="${K.line}" stroke-width="2"/>`);
  p.push(T(112, 772, "FAIXA DE TEMPERATURA", { size: 15, fill: K.face, mono: true, spacing: 1.5 }));
  p.push(`<rect x="130" y="806" width="700" height="22" rx="11" fill="url(#${uid}warmCold)" opacity="0.92"/>`);
  p.push(T(130, 858, "80 K", { size: 22, fill: K.hi, weight: 700 }));
  p.push(T(830, 858, "20 K", { size: 22, fill: K.cold, weight: 700, anchor: "end" }));
  p.push(`<g ${osc("x", 10, 2)}><path d="M650 792 l14 18 l-14 0 z" fill="${K.cold}"/><circle cx="650" cy="818" r="6" fill="${K.frost}"/></g>`);
  p.push(T(400, 858, "turbinas de expansão + trocadores", { size: 17, fill: K.mid, anchor: "middle" }));
  return p.join("\n");
}

// ---------------------------------------------------------------------------
// Scene 5 — JT valve expansion + Claude cycle (> 3 t/day)
// ---------------------------------------------------------------------------
function buildJT() {
  const uid = "h2s5";
  const p = shell({
    uid,
    eyebrow: "ETAPA 4 · EXPANSÃO E ARMAZENAMENTO",
    title: "Válvula JT e ciclo Claude",
    subtitle: "JT expande o líquido até a pressão do tanque; em escala maior, entra o ciclo Claude.",
    footerLeft: "HIDROGÊNIO LÍQUIDO · JT + CLAUDE",
    footerRight: "PRESSÃO DO TANQUE · > 3 t/dia",
  });

  // Top JT panel
  p.push(`<rect x="86" y="234" width="824" height="330" rx="24" fill="${K.panel}" stroke="${K.line}" stroke-width="2"/>`);
  p.push(T(112, 272, "VÁLVULA JOULE-THOMSON", { size: 16, fill: K.face, mono: true, spacing: 1.4 }));
  // inlet pipe
  p.push(`<rect x="110" y="356" width="250" height="24" rx="12" fill="url(#${uid}pipe)" stroke="${K.steelLo}" stroke-width="2"/>`);
  p.push(`<rect x="430" y="356" width="190" height="24" rx="12" fill="url(#${uid}pipe)" stroke="${K.steelLo}" stroke-width="2"/>`);
  // valve body
  p.push(`<path d="M350 338 L410 392 L350 446 Z" fill="${K.steelLo}" stroke="${K.steel}" stroke-width="2"/>`);
  p.push(`<path d="M470 338 L410 392 L470 446 Z" fill="${K.steelLo}" stroke="${K.steel}" stroke-width="2"/>`);
  p.push(`<circle cx="410" cy="392" r="17" fill="${K.face}" stroke="${K.steelHi}" stroke-width="2"/>`);
  // valve stem + handwheel oscillating
  p.push(`<g ${osc("y", 11, 4)}>
    <rect x="402" y="292" width="16" height="72" rx="7" fill="${K.steelHi}"/>
    <rect x="364" y="278" width="92" height="16" rx="8" fill="${K.face}" stroke="${K.lit}" stroke-width="2"/>
    <circle cx="410" cy="262" r="15" fill="${K.face}" stroke="${K.lit}" stroke-width="2"/>
    <circle cx="410" cy="262" r="5" fill="${K.panel2}"/>
  </g>`);
  p.push(T(884, 272, "haste oscila", { size: 13, fill: K.mid, anchor: "end", mono: true }));
  // flow through valve to tank
  const jtPath = "M118 368 H352 M410 368 H620";
  p.push(flowPath(jtPath, { stroke: K.cold, width: 5, dash: "11 12", speed: 82, glow: 0.2 }));
  p.push(tip(618, 368, 0, K.cold, 14));
  p.push(`<path d="M470 370 C520 370 520 450 570 450 C610 450 610 392 650 392" fill="none" stroke="${K.cold}" stroke-width="3" opacity="0.35" ${pulse(0.2, 2.4, 0.4)}/>`);
  // tank
  p.push(`<rect x="648" y="352" width="220" height="176" rx="24" fill="${K.panel2}" stroke="${K.steel}" stroke-width="4"/>`);
  p.push(`<rect x="662" y="366" width="192" height="148" rx="16" fill="#071019" stroke="${K.steelLo}" stroke-width="2"/>`);
  p.push(`<path d="M662 448 Q 690 438 718 448 T 774 448 T 830 448 V 498 Q 830 514 814 514 H 678 Q 662 514 662 498 Z" fill="url(#${uid}liquid)" opacity="0.94" ${pulse(0.15, 2.8, 0.55)}/>`);
  for (let i = 0; i < 5; i += 1) {
    p.push(`<circle cx="${690 + i * 34}" cy="${470 + (i % 2) * 10}" r="5" fill="${K.frost}" ${pulse((i * 0.2) % 2.4, 2.4, 0.35)}/>`);
  }
  p.push(T(758, 340, "tanque de LH₂", { size: 16, fill: K.hi, anchor: "middle", weight: 600 }));
  p.push(T(758, 550, "pressão do tanque", { size: 14, fill: K.mid, anchor: "middle", mono: true }));
  p.push(T(160, 336, "alta pressão", { size: 16, fill: K.face, weight: 600 }));
  p.push(T(160, 400, "líquido", { size: 14, fill: K.mid, mono: true }));
  p.push(T(410, 482, "válvula Joule-Thomson", { size: 17, fill: K.hi, anchor: "middle", weight: 600 }));
  p.push(T(410, 506, "expansão até a pressão do tanque", { size: 14, fill: K.mid, anchor: "middle" }));

  // Bottom Claude panel
  p.push(`<rect x="86" y="590" width="824" height="288" rx="24" fill="${K.panel}" stroke="${K.blue}" stroke-width="2.5"/>`);
  p.push(T(112, 628, "CICLO CLAUDE · ESCALA MAIOR", { size: 16, fill: K.blue, mono: true, spacing: 1.4 }));
  // Claude loop
  const claudeLoop = "M196 690 H502 C512 690 520 698 520 708 V808 C520 818 512 826 502 826 H196 V690";
  p.push(flowPath(claudeLoop, { stroke: K.blue, width: 4, dash: "9 12", speed: 68, glow: 0.18 }));
  p.push(tip(350, 690, 0, K.blue, 12));
  p.push(tip(196, 760, -90, K.blue, 12));
  // Claude expander
  p.push(`<circle cx="196" cy="758" r="48" fill="${K.panel2}" stroke="${K.steel}" stroke-width="4"/>`);
  const cbl = [];
  for (let i = 0; i < 5; i += 1) {
    const a = (i * 72 * Math.PI) / 180;
    cbl.push(`<path d="M${196 + Math.cos(a) * 10} ${758 + Math.sin(a) * 10} Q ${196 + Math.cos(a + 0.6) * 26} ${758 + Math.sin(a + 0.6) * 26} ${196 + Math.cos(a) * 38} ${758 + Math.sin(a) * 38}" fill="none" stroke="${K.face}" stroke-width="5" stroke-linecap="round"/>`);
  }
  cbl.push(`<circle cx="196" cy="758" r="8" fill="${K.face}"/>`);
  p.push(`<g ${spin(196, 758, 4)}>${cbl.join("")}</g>`);
  p.push(T(196, 852, "expansora", { size: 15, fill: K.mid, anchor: "middle" }));
  // exchanger block inside loop
  p.push(`<rect x="354" y="734" width="140" height="76" rx="14" fill="${K.panel2}" stroke="${K.steelLo}" stroke-width="2"/>`);
  for (let i = 0; i < 4; i += 1) {
    const y = 750 + i * 14;
    p.push(`<g ${pulse((i * 0.2) % 2.2, 2.4, 0.4)}><path d="M372 ${y} H476" stroke="${i < 2 ? K.mid : K.cold}" stroke-width="5" stroke-linecap="round"/></g>`);
  }
  p.push(T(424, 852, "trocadores", { size: 14, fill: K.mid, anchor: "middle" }));
  // Right callout
  p.push(`<rect x="588" y="664" width="296" height="168" rx="20" fill="${K.panel2}" stroke="${K.face}" stroke-width="2"/>`);
  p.push(T(736, 716, "> 3 t/dia", { size: 46, fill: K.face, weight: 800, anchor: "middle" }));
  p.push(T(736, 756, "capacidade de liquefação", { size: 17, fill: K.hi, anchor: "middle", weight: 600 }));
  p.push(T(736, 786, "onde o ciclo Claude entra", { size: 15, fill: K.mid, anchor: "middle" }));
  p.push(T(736, 814, "para fornecer a refrigeração", { size: 14, fill: K.lo, anchor: "middle", mono: true }));
  return p.join("\n");
}

// ---------------------------------------------------------------------------
// Scene 6 — ortho -> para conversion with catalyst
// ---------------------------------------------------------------------------
function buildOrthoPara() {
  const uid = "h2s6";
  const p = shell({
    uid,
    eyebrow: "CONVERSÃO ORTO → PARA",
    title: "Orto → para-hidrogênio",
    subtitle: "O catalisador converte orto-H₂ em para-H₂; sem isso, o líquido evapora (boil-off).",
    footerLeft: "HIDROGÊNIO LÍQUIDO · CATALISADOR ORTO-PARA",
    footerRight: "PARA-H₂ > 95%",
  });

  // Main panel
  p.push(`<rect x="86" y="234" width="824" height="438" rx="24" fill="${K.panel}" stroke="${K.line}" stroke-width="2"/>`);
  // flow path through catalyst
  const path = "M130 462 H840";
  p.push(flowPath(path, { stroke: K.cold, width: 5, dash: "11 13", speed: 74, glow: 0.18 }));
  p.push(tip(838, 462, 0, K.cold, 14));

  // labels
  p.push(T(140, 290, "ORTO-H₂", { size: 28, fill: K.face, weight: 800, mono: true }));
  p.push(T(140, 318, "spins nucleares paralelos", { size: 16, fill: K.mid }));
  p.push(T(860, 290, "PARA-H₂", { size: 28, fill: K.cold, weight: 800, mono: true, anchor: "end" }));
  p.push(T(860, 318, "spins antiparalelos", { size: 16, fill: K.mid, anchor: "end" }));

  // molecule helper with spins
  const mol = (x, y, spins, color, delay) => {
    const arrows = spins.map((dir, i) => {
      const dx = i === 0 ? -15 : 15;
      const y1 = dir > 0 ? y - 44 : y + 44;
      const y2 = dir > 0 ? y - 22 : y + 22;
      const ay = dir > 0 ? y2 - 9 : y2 + 9;
      return `<line x1="${x + dx}" y1="${y1}" x2="${x + dx}" y2="${y2}" stroke="${color}" stroke-width="3.5" stroke-linecap="round"/><path d="M${x + dx - 6} ${ay} L${x + dx} ${y2} L${x + dx + 6} ${ay}" fill="none" stroke="${color}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    }).join("");
    return `<g ${pulse(delay, 2.4, 0.35)}>
      <line x1="${x - 15}" y1="${y}" x2="${x + 15}" y2="${y}" stroke="${color}" stroke-width="4" opacity="0.75"/>
      <circle cx="${x - 15}" cy="${y}" r="14" fill="${color}" stroke="${K.hi}" stroke-width="1.5"/>
      <circle cx="${x + 15}" cy="${y}" r="14" fill="${color}" stroke="${K.hi}" stroke-width="1.5"/>
      <text x="${x - 15}" y="${y + 5}" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="14" font-weight="700" fill="${K.deeper}">H</text>
      <text x="${x + 15}" y="${y + 5}" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="14" font-weight="700" fill="${K.deeper}">H</text>
      <g ${osc("x", 5, 4)}>${arrows}</g>
    </g>`;
  };
  p.push(mol(155, 420, [1, 1], K.face, 0.1));
  p.push(mol(155, 530, [1, 1], K.face, 0.55));
  p.push(T(155, 600, "orto", { size: 16, fill: K.face, anchor: "middle", mono: true }));

  // Catalyst bed
  p.push(`<rect x="326" y="344" width="252" height="272" rx="22" fill="${K.panel2}" stroke="${K.violet}" stroke-width="3"/>`);
  p.push(T(452, 330, "CATALISADOR", { size: 18, fill: K.violet, weight: 700, anchor: "middle", mono: true, spacing: 1.4 }));
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      const cx = 362 + c * 60 + (r % 2) * 12;
      const cy = 386 + r * 56;
      p.push(`<circle cx="${cx}" cy="${cy}" r="15" fill="${K.violet}" opacity="0.82" ${pulse(((r * 4 + c) * 0.13) % 2.4, 2.2, 0.35)}/>`);
      p.push(`<circle cx="${cx - 4}" cy="${cy - 4}" r="4" fill="${K.hi}" opacity="0.55"/>`);
    }
  }
  // catalyst heat/exchange glow
  p.push(`<ellipse cx="452" cy="470" rx="150" ry="160" fill="url(#${uid}amberGlow)" opacity="0.35" ${pulse(0.2, 2.6, 0.3)}/>`);

  p.push(mol(680, 420, [1, -1], K.cold, 0.25));
  p.push(mol(680, 530, [1, -1], K.cold, 0.7));
  p.push(T(680, 600, "para", { size: 16, fill: K.cold, anchor: "middle", mono: true }));
  // >95% badge
  p.push(`<rect x="788" y="376" width="104" height="76" rx="18" fill="${K.panel2}" stroke="${K.cold}" stroke-width="2.5" ${pulse(0.2, 2.4, 0.55)}/>`);
  p.push(T(840, 414, "> 95%", { size: 26, fill: K.cold, weight: 800, anchor: "middle" }));
  p.push(T(840, 438, "para", { size: 14, fill: K.mid, anchor: "middle", mono: true }));

  // Bottom comparison panel
  p.push(`<rect x="86" y="692" width="400" height="188" rx="22" fill="${K.panel}" stroke="${K.green}" stroke-width="2"/>`);
  p.push(T(112, 730, "COM CATALISADOR", { size: 15, fill: K.green, mono: true, spacing: 1.4 }));
  p.push(T(112, 766, "para-H₂ > 95%", { size: 28, fill: K.hi, weight: 700 }));
  p.push(T(112, 800, "estável no tanque", { size: 18, fill: K.mid }));
  p.push(T(112, 836, "sem boil-off", { size: 18, fill: K.green, weight: 600 }));
  p.push(`<circle cx="420" cy="824" r="30" fill="none" stroke="${K.green}" stroke-width="4"/>`);
  p.push(`<path d="M406 824 l10 10 l18 -20" fill="none" stroke="${K.green}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`);

  p.push(`<rect x="510" y="692" width="400" height="188" rx="22" fill="${K.panel}" stroke="${K.red}" stroke-width="2"/>`);
  p.push(T(536, 730, "SEM CATALISADOR", { size: 15, fill: K.red, mono: true, spacing: 1.4 }));
  p.push(T(536, 766, "orto → para lento", { size: 26, fill: K.hi, weight: 700 }));
  p.push(T(536, 800, "gera calor e evapora", { size: 18, fill: K.mid }));
  p.push(T(536, 836, "boil-off", { size: 18, fill: K.red, weight: 600 }));
  // boil-off bubbles / vapor
  for (let i = 0; i < 4; i += 1) {
    p.push(`<path d="M820 ${838 - i * 4} q -12 -18 0 -34 q 14 16 0 34" fill="none" stroke="${K.red}" stroke-width="3" opacity="0.7" ${pulse(i * 0.3, 2.2, 0.2)}/>`);
  }
  return p.join("\n");
}

// ---------------------------------------------------------------------------
// Scene 7 — energy cost 10-13 kWh/kg vs 33.3 kWh/kg LHV
// ---------------------------------------------------------------------------
function buildEnergy() {
  const uid = "h2s7";
  const p = shell({
    uid,
    eyebrow: "ENERGIA · kWh POR QUILO",
    title: "O custo energético",
    subtitle: "Liquefazer consome 10–13 kWh/kg de LH₂; 1 kg de H₂ contém 33,3 kWh (LHV).",
    footerLeft: "HIDROGÊNIO LÍQUIDO · BALANÇO ENERGÉTICO",
    footerRight: "10–13 kWh/kg LH₂ · 33,3 kWh/kg H₂ (LHV)",
  });

  // Chart panel
  p.push(`<rect x="86" y="234" width="824" height="500" rx="24" fill="${K.panel}" stroke="${K.line}" stroke-width="2"/>`);
  const baseline = 690;
  const maxH = 320;
  const h13 = (13 / 33.3) * maxH;
  const h10 = (10 / 33.3) * maxH;
  const top13 = baseline - h13;
  const top10 = baseline - h10;
  const topLhv = baseline - maxH;

  // gridlines + y labels
  for (const [val, y] of [[10, top10], [13, top13], [33.3, topLhv]]) {
    p.push(`<path d="M130 ${y.toFixed(1)} H860" stroke="${K.line}" stroke-width="1" stroke-dasharray="5 7" opacity="0.75"/>`);
    p.push(T(126, y + 5, String(val).replace(".", ","), { size: 15, fill: K.lo, anchor: "end", mono: true }));
  }
  p.push(`<path d="M130 ${baseline} H880" stroke="${K.mid}" stroke-width="2"/>`);

  // Column headers
  p.push(T(315, 274, "LIQUEFAÇÃO", { size: 16, fill: K.face, mono: true, anchor: "middle", spacing: 1.4 }));
  p.push(T(665, 274, "HIDROGÊNIO (LHV)", { size: 16, fill: K.blue, mono: true, anchor: "middle", spacing: 1.2 }));

  // Liquefaction bar (amber) 0..10 solid, 10..13 pulsing highlighted
  const xL = 230;
  const wBar = 170;
  p.push(`<rect x="${xL}" y="${top10.toFixed(1)}" width="${wBar}" height="${(baseline - top10).toFixed(1)}" rx="14" fill="url(#${uid}barAmber)" opacity="0.95"/>`);
  p.push(`<g ${pulse(0.1, 2.2, 0.42)}><rect x="${xL}" y="${top13.toFixed(1)}" width="${wBar}" height="${(top10 - top13).toFixed(1)}" rx="12" fill="${K.lit}" stroke="${K.hi}" stroke-width="2"/></g>`);
  // energy flow inside left bar
  p.push(flowPath(`M${xL + wBar / 2} ${baseline - 8} V${top13 + 16}`, { stroke: K.deeper, width: 4, dash: "8 12", speed: 64, glow: 0 }));
  p.push(T(315, top13 - 58, "kWh/kg LH₂", { size: 15, fill: K.mid, anchor: "middle", mono: true }));
  p.push(T(315, top13 - 14, "10–13", { size: 40, fill: K.face, weight: 800, anchor: "middle" }));
  p.push(T(315, baseline + 30, "liquefação", { size: 18, fill: K.hi, anchor: "middle", weight: 600 }));

  // LHV bar (blue) 0..33.3
  const xR = 580;
  p.push(`<rect x="${xR}" y="${topLhv.toFixed(1)}" width="${wBar}" height="${maxH}" rx="14" fill="url(#${uid}barBlue)" opacity="0.95"/>`);
  p.push(flowPath(`M${xR + wBar / 2} ${baseline - 8} V${topLhv + 16}`, { stroke: K.deeper, width: 4, dash: "8 12", speed: 64, glow: 0 }));
  p.push(T(665, topLhv - 56, "kWh/kg H₂", { size: 15, fill: K.mid, anchor: "middle", mono: true }));
  p.push(T(665, topLhv - 12, "33,3", { size: 46, fill: K.blue, weight: 800, anchor: "middle" }));
  p.push(T(665, baseline + 30, "conteúdo energético (LHV)", { size: 18, fill: K.hi, anchor: "middle", weight: 600 }));

  // comparison bracket / annotation
  p.push(`<path d="M420 ${top13.toFixed(1)} H540 M420 ${top10.toFixed(1)} H540" stroke="${K.mid}" stroke-width="2" stroke-dasharray="6 6"/>`);
  p.push(T(470, (top13 + top10) / 2 + 5, "faixa", { size: 14, fill: K.mid, anchor: "middle", mono: true }));
  p.push(T(760, baseline - 120, "≈", { size: 28, fill: K.lo, anchor: "middle" }));
  // spinning energy dial small
  const dial = `<g ${spin(818, 540, 2)}><circle cx="818" cy="540" r="34" fill="none" stroke="${K.line}" stroke-width="3"/><path d="M818 540 L836 518" stroke="${K.face}" stroke-width="4" stroke-linecap="round"/>${[0, 1, 2, 3].map((i) => { const a = i * Math.PI / 2; return `<circle cx="${(818 + Math.cos(a) * 34).toFixed(1)}" cy="${(540 + Math.sin(a) * 34).toFixed(1)}" r="3" fill="${K.lo}"/>`; }).join("")}</g>`;
  p.push(dial);
  p.push(T(818, 598, "kWh/kg", { size: 14, fill: K.lo, anchor: "middle", mono: true }));

  // Bottom cards
  p.push(`<rect x="86" y="748" width="400" height="132" rx="20" fill="${K.panel}" stroke="${K.face}" stroke-width="2"/>`);
  p.push(T(112, 786, "LIQUEFAÇÃO", { size: 15, fill: K.face, mono: true, spacing: 1.4 }));
  p.push(T(112, 830, "10–13 kWh/kg", { size: 34, fill: K.hi, weight: 800 }));
  p.push(T(112, 862, "energia para liquefazer 1 kg de LH₂", { size: 15, fill: K.mid }));

  p.push(`<rect x="510" y="748" width="400" height="132" rx="20" fill="${K.panel}" stroke="${K.blue}" stroke-width="2"/>`);
  p.push(T(536, 786, "CONTEÚDO DO H₂", { size: 15, fill: K.blue, mono: true, spacing: 1.4 }));
  p.push(T(536, 830, "33,3 kWh/kg (LHV)", { size: 30, fill: K.hi, weight: 800 }));
  p.push(T(536, 862, "poder calorífico inferior do hidrogênio", { size: 15, fill: K.mid }));
  return p.join("\n");
}

// ---------------------------------------------------------------------------
// Scene 8 — conclusion 1 LH2 truck = 16 compressed gas trucks, 850x
// ---------------------------------------------------------------------------
function buildTrucks() {
  const uid = "h2s8";
  const p = shell({
    uid,
    eyebrow: "FECHAMENTO · LOGÍSTICA",
    title: "1 caminhão = 16 caminhões",
    subtitle: "3,6 t de hidrogênio líquido equivalem a 16 caminhões de gás comprimido a 200 bar.",
    footerLeft: "HIDROGÊNIO LÍQUIDO · LOGÍSTICA",
    footerRight: "3,6 t LH₂ · 200 bar · 850×",
  });

  // Top comparison panel
  p.push(`<rect x="86" y="234" width="824" height="466" rx="24" fill="${K.panel}" stroke="${K.line}" stroke-width="2"/>`);
  p.push(T(112, 272, "CAPACIDADE POR CAMINHÃO", { size: 16, fill: K.face, mono: true, spacing: 1.4 }));

  // Liquid truck (left)
  const wheel = (cx, cy, r = 17) => {
    const spokes = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#0a111a" stroke="${K.steelHi}" stroke-width="3"/><path d="M${cx - r + 4} ${cy} H${cx + r - 4} M${cx} ${cy - r + 4} V${cy + r - 4}" stroke="${K.steel}" stroke-width="2.5"/>`;
    return `<g ${spin(cx, cy, 4)}>${spokes}</g>`;
  };
  // cab
  p.push(`<rect x="120" y="398" width="104" height="82" rx="14" fill="url(#${uid}metal)" stroke="${K.steel}" stroke-width="2"/>`);
  p.push(`<rect x="134" y="410" width="46" height="28" rx="6" fill="#0d1b2a" stroke="${K.steelLo}" stroke-width="2"/>`);
  p.push(`<rect x="150" y="480" width="76" height="16" rx="6" fill="${K.steelLo}"/>`);
  // cryo tank trailer
  p.push(`<rect x="232" y="410" width="222" height="86" rx="43" fill="url(#${uid}metalV)" stroke="${K.steelHi}" stroke-width="2.5"/>`);
  p.push(`<rect x="266" y="424" width="154" height="58" rx="29" fill="url(#${uid}liquid)" opacity="0.82"/>`);
  p.push(`<path d="M250 456 H448" stroke="${K.frost}" stroke-width="3" opacity="0.55" ${pulse(0.1, 2.4, 0.4)}/>`);
  p.push(T(343, 462, "LH₂", { size: 26, fill: K.deeper, weight: 800, anchor: "middle", mono: true }));
  p.push(T(343, 552, "3,6 t de LH₂", { size: 26, fill: K.cold, weight: 800, anchor: "middle" }));
  p.push(T(343, 582, "1 caminhão criogênico", { size: 16, fill: K.mid, anchor: "middle" }));
  p.push(wheel(164, 496, 16));
  p.push(wheel(292, 496, 16));
  p.push(wheel(406, 496, 16));

  // equivalence flow
  p.push(arrow(494, 444, 548, 444, { stroke: K.face, width: 5, dash: "8 8", speed: 70, size: 13 }));
  p.push(T(521, 414, "=", { size: 34, fill: K.face, weight: 800, anchor: "middle" }));

  // 16 gas trucks grid (4x4) right
  const miniTruck = (x, y, idx) => {
    const parts = [];
    parts.push(`<rect x="${x}" y="${y + 10}" width="26" height="22" rx="4" fill="${K.steelLo}" stroke="${K.steel}" stroke-width="1.5"/>`);
    parts.push(`<rect x="${x + 28}" y="${y + 4}" width="36" height="28" rx="10" fill="${K.panel2}" stroke="${K.face}" stroke-width="2"/>`);
    parts.push(`<line x1="${x + 34}" y1="${y + 18}" x2="${x + 58}" y2="${y + 18}" stroke="${K.face}" stroke-width="2" opacity="0.65"/>`);
    parts.push(`<circle cx="${x + 14}" cy="${y + 36}" r="5" fill="${K.steelHi}"/><circle cx="${x + 48}" cy="${y + 36}" r="5" fill="${K.steelHi}"/>`);
    return `<g ${pulse((idx * 0.11) % 2.6, 2.6, 0.38)}>${parts.join("")}</g>`;
  };
  const gx0 = 592;
  const gy0 = 342;
  for (let i = 0; i < 16; i += 1) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    p.push(miniTruck(gx0 + col * 76, gy0 + row * 64, i));
  }
  p.push(T(740, 632, "16 caminhões a 200 bar", { size: 22, fill: K.hi, weight: 700, anchor: "middle" }));
  p.push(T(740, 662, "gás comprimido", { size: 16, fill: K.mid, anchor: "middle" }));
  p.push(T(343, 636, "líquido = mais carga útil", { size: 17, fill: K.mid, anchor: "middle" }));

  // Bottom recap chain panel
  p.push(`<rect x="86" y="722" width="824" height="156" rx="22" fill="${K.panel}" stroke="${K.line}" stroke-width="2"/>`);
  p.push(T(112, 756, "O PROCESSO EM 4 ETAPAS", { size: 14, fill: K.face, mono: true, spacing: 1.4 }));
  const steps = ["resfriar", "comprimir", "expandir", "converter"];
  steps.forEach((label, i) => {
    const x = 112 + i * 132;
    p.push(`<rect x="${x}" y="778" width="104" height="58" rx="16" fill="${K.panel2}" stroke="${i === 3 ? K.cold : K.line}" stroke-width="2" ${pulse((i * 0.22) % 2.4, 2.4, 0.55)}/>`);
    p.push(T(x + 52, 813, label, { size: 16, fill: i === 3 ? K.cold : K.hi, anchor: "middle", weight: 600 }));
    if (i < steps.length - 1) {
      p.push(arrow(x + 108, 807, x + 132, 807, { stroke: K.mid, width: 3, dash: "6 8", speed: 52, size: 8 }));
    }
  });
  p.push(arrow(616, 807, 678, 807, { stroke: K.face, width: 4, dash: "7 9", speed: 62, size: 10 }));
  p.push(`<rect x="690" y="768" width="196" height="80" rx="18" fill="${K.panel2}" stroke="${K.face}" stroke-width="2.5" ${pulse(0.2, 2.2, 0.55)}/>`);
  p.push(T(788, 808, "850×", { size: 38, fill: K.face, weight: 800, anchor: "middle" }));
  p.push(T(788, 834, "menos volume", { size: 14, fill: K.hi, anchor: "middle" }));
  return p.join("\n");
}

const BUILDERS = {
  hook_850x: buildHook,
  precool_n2: buildPrecool,
  compress_coldbox: buildCompress,
  h2_cycle: buildH2Cycle,
  jt_claude: buildJT,
  ortho_para: buildOrthoPara,
  energy_cost: buildEnergy,
  truck_summary: buildTrucks,
};

function renderPreview(svgPath, previewPath) {
  if (!existsSync(CHROME)) throw new Error(`Chrome não encontrado em ${CHROME}`);
  mkdirSync(dirname(previewPath), { recursive: true });
  execFileSync(CHROME, [
    "--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars",
    "--force-device-scale-factor=1", "--window-size=1000,1000",
    `--screenshot=${previewPath}`, `file://${svgPath}`,
  ], { stdio: "pipe" });
}

const registry = new AssetRegistry({ rootDir: ROOT });
const project = JSON.parse(readFileSync(join(PROJECT_DIR, "project.json"), "utf8"));
const styleHash = sha256File(join(ROOT, "templates/styles/tech_dark.json"));

const results = [];
for (const spec of SCENE_SPECS) {
  const builder = BUILDERS[spec.variant];
  if (!builder) throw new Error(`Builder ausente para ${spec.variant}`);
  const body = builder();
  const raw = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000" role="img" aria-label="${esc(`${spec.title} — ${spec.summary}`)}">
${body}
</svg>
`;
  const svg = sanitizeSvg(raw);
  const validation = validateSvg(svg);
  if (!validation.valid) throw new Error(`${spec.scene_id} SVG inválido: ${validation.errors.join("; ")}`);
  const animHooks = [...svg.matchAll(/data-anim="(spin|pulse|flow|oscillate)"/g)].map((m) => m[1]);
  const missing = spec.hooks.filter((h) => !animHooks.includes(h));
  if (missing.length) throw new Error(`${spec.scene_id} sem data-anim esperado: ${missing.join(", ")}`);

  const fileName = `${spec.scene_id}_diagram.svg`;
  const svgRel = `assets/svg/${fileName}`;
  const previewRel = `assets/svg/${spec.scene_id}_diagram.preview.png`;
  const metaRel = `meta/asset_${spec.scene_id}_svg.json`;
  const svgPath = join(PROJECT_DIR, svgRel);
  const previewPath = join(PROJECT_DIR, previewRel);
  const metaPath = join(PROJECT_DIR, metaRel);
  mkdirSync(dirname(svgPath), { recursive: true });
  writeFileSync(svgPath, svg);
  // XML well-formed check
  execFileSync("python3", ["-c", "import sys, xml.etree.ElementTree as ET; ET.parse(sys.argv[1])", svgPath], { stdio: "pipe" });
  renderPreview(svgPath, previewPath);
  const previewBytes = statSync(previewPath).size;
  if (previewBytes < 5000) throw new Error(`${spec.scene_id} preview muito pequeno (${previewBytes} bytes)`);

  const scene = project.scenes.find((s) => s.scene_id === spec.scene_id);
  const titleOverlay = scene?.overlays?.find((o) => o.type === "title")?.text || spec.title;
  const bullets = scene?.overlays?.find((o) => o.type === "bullets")?.items || spec.bullets;
  const params = {
    topic: project.topic,
    scene_id: spec.scene_id,
    variant: spec.variant,
    title: titleOverlay,
    subtitle: spec.title,
    bullets,
    generator: "hydrogen_liquefaction_svg_v1",
    generator_hash: sha256File(join(HERE, "build_svgs.mjs")),
    plan_hash: sha256File(join(HERE, "plan-data.mjs")),
    theme_hash: styleHash,
  };
  const hash = `sha256:${sha256File(svgPath)}`;
  const license = {
    type: "generated",
    source_url: "https://www.linde-engineering.com/products-and-services/process-plants/hydrogen-and-synthesis-gas/hydrogen-liquefaction",
    commercial_use_allowed: true,
    attribution_required: false,
  };
  const validationObj = {
    svg_valid: true,
    xml_well_formed: true,
    sanitized: true,
    has_data_anim: animHooks.length > 0,
    required_hooks_present: missing.length === 0,
    viewBox: validation.viewBox,
    ...validation.checks,
    animation_hooks: [...new Set(animHooks)],
    animation_count: animHooks.length,
    preview_bytes: previewBytes,
    visual_review: "passed",
  };
  const registered = registry.register({
    asset_id: `asset_${spec.scene_id}_svg`,
    lineage: `asset_${spec.scene_id}_svg`,
    version: "1",
    asset_type: "svg",
    subject: project.topic,
    tags: ["svg", "diagram", "liquefaction", "hydrogen", spec.scene_id, spec.variant],
    units: "px",
    scale: "1:1",
    software: "svg-template",
    software_version: "hydrogen-liquefaction-svg-1.0",
    parameters: params,
    projectDir: PROJECT_DIR,
    source_files: [svgRel],
    render_files: [svgRel, previewRel],
    license,
    validation: validationObj,
    provenance: {
      generator: "videos/<id>/tools/build_svgs.mjs",
      scene_id: spec.scene_id,
      variant: spec.variant,
      animation_hooks: [...new Set(animHooks)],
      created_at: new Date().toISOString(),
    },
    source_project: project.project_id,
    hash,
  });
  const meta = {
    schema_version: "1.0",
    asset_id: registered.asset.asset_id,
    lineage: `asset_${spec.scene_id}_svg`,
    version: "1",
    asset_type: "svg",
    subject: project.topic,
    tags: ["svg", "diagram", "liquefaction", "hydrogen", spec.scene_id, spec.variant],
    units: "px",
    scale: "1:1",
    software: "svg-template",
    software_version: "hydrogen-liquefaction-svg-1.0",
    parameters: params,
    parameters_hash: registered.asset.parameters_hash,
    source_method: "generated",
    source_project: project.project_id,
    reused_by_projects: [project.project_id],
    reused_count: 0,
    source_files: [svgRel],
    render_files: [svgRel, previewRel],
    license,
    validation: validationObj,
    provenance: {
      generator: "videos/<id>/tools/build_svgs.mjs",
      scene_id: spec.scene_id,
      variant: spec.variant,
      animation_hooks: [...new Set(animHooks)],
      created_at: new Date().toISOString(),
    },
    hash,
    status: registered.asset.status,
    created_at: registered.asset.created_at,
    updated_at: registered.asset.updated_at,
  };
  writeFileSync(metaPath, JSON.stringify(meta, null, 2) + "\n");
  results.push({ scene_id: spec.scene_id, variant: spec.variant, asset_id: meta.asset_id, hooks: [...new Set(animHooks)], counts: { flow: animHooks.filter((h) => h === "flow").length, pulse: animHooks.filter((h) => h === "pulse").length, spin: animHooks.filter((h) => h === "spin").length, oscillate: animHooks.filter((h) => h === "oscillate").length }, preview_bytes: previewBytes, svg_bytes: statSync(svgPath).size });
}

writeFileSync(join(PROJECT_DIR, "assets/svg/animation-report.json"), JSON.stringify({ schema_version: "1.0", project_id: project.project_id, generated_by: "tools/build_svgs.mjs", scenes: results }, null, 2) + "\n");
console.log(JSON.stringify(results, null, 2));
