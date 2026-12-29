// Bespoke technical SVG diagrams for "Video Motion Factory: como funciona esta
// fábrica local de vídeos com Pi".
//
// Every explanatory scene animates the working of the factory through data-anim
// hooks consumed by AnimatedSvg in apps/remotion/src/components/AnimatedSvg.tsx:
//   flow       → dashed signals moving along prompt → hub → folder, scan tracks,
//                queue spine, stage chain, cache loop, artifact ribbon
//   pulse      → sequential highlight on option cards, markdown files, folder
//                files, checklist rows, subagent nodes, stage chips, checks,
//                weight bars, artifacts
//   spin       → Pi orchestration dial, video_create badge, mode dial, QA gear,
//                state gear, score gauge ticks, video.mp4 reel
//   oscillate  → lexical scan beam over the markdown shelf, fact-check gate lock
//
// The eight variants map 1:1 to the script sections:
//   hook | request | library | create | subagents | pipeline | quality | output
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
  panel: theme.paper || "#121A26",
  panel2: "#0C131F",
  deeper: "#090E16",
  face: theme.face,
  amberHi: theme.litTop || "#FFD08A",
  hi: theme.hi,
  mid: theme.mid,
  lo: theme.lo,
  line: theme.line,
  blue: "#7FB2FF",
  green: "#9BE0A8",
  red: "#FF8A5C",
  violet: "#C79BFF",
  cyan: "#7FD8E8",
};

export function isFactoryTopic(topic = "") {
  return /video\s*motion\s*factory|f[aá]brica\s+local\s+de\s+v[ií]deos/i.test(String(topic));
}

// ---------------------------------------------------------------------------
// primitives
// ---------------------------------------------------------------------------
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

function fx(n) {
  return Number(n).toFixed(1);
}

function T(x, y, str, o = {}) {
  const { size = 18, fill = K.mid, anchor = "start", weight = 400, mono = false, spacing = null, opacity = null, serif = false } = o;
  const fam = serif ? SERIF : mono ? MONO : SANS;
  const attrs = [
    `x="${fx(x)}"`,
    `y="${fx(y)}"`,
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

function pulseAttrs(delay = 0, period = 4, min = 0.45) {
  return `data-anim="pulse" data-delay="${delay}" data-period="${period}" data-min="${min}"`;
}

function flowPath(d, o = {}) {
  const { stroke = K.blue, width = 3, dash = "9 11", speed = 58, opacity = 1, glow = true } = o;
  const parts = [];
  if (glow) {
    parts.push(`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width + 3}" stroke-linecap="round" opacity="${(0.13 * opacity).toFixed(2)}"/>`);
  }
  parts.push(`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" data-anim="flow" data-dash="${dash}" data-flow="${speed}" opacity="${opacity}"/>`);
  return parts.join("");
}

function tip(x, y, angleDeg, color, size = 11) {
  const a = (angleDeg * Math.PI) / 180;
  const p2x = x - Math.cos(a + 0.46) * size;
  const p2y = y - Math.sin(a + 0.46) * size;
  const p3x = x - Math.cos(a - 0.46) * size;
  const p3y = y - Math.sin(a - 0.46) * size;
  return `<path d="M${fx(x)} ${fx(y)} L${fx(p2x)} ${fx(p2y)} L${fx(p3x)} ${fx(p3y)} Z" fill="${color}"/>`;
}

function arrow(x1, y1, x2, y2, o = {}) {
  const { stroke = K.face, width = 3, dash = "8 10", speed = 60, size = 11, glow = true } = o;
  const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  const a = (angle * Math.PI) / 180;
  const ex = x2 - Math.cos(a) * size * 0.7;
  const ey = y2 - Math.sin(a) * size * 0.7;
  return flowPath(`M${fx(x1)} ${fx(y1)} L${fx(ex)} ${fx(ey)}`, { stroke, width, dash, speed, glow }) + tip(x2, y2, angle, stroke, size);
}

function curveArrow(x1, y1, cx, cy, x2, y2, o = {}) {
  const { stroke = K.face, width = 3, dash = "8 10", speed = 60, size = 11, glow = true } = o;
  const angle = (Math.atan2(y2 - cy, x2 - cx) * 180) / Math.PI;
  return flowPath(`M${fx(x1)} ${fx(y1)} Q${fx(cx)} ${fx(cy)} ${fx(x2)} ${fx(y2)}`, { stroke, width, dash, speed, glow }) + tip(x2, y2, angle, stroke, size);
}

function rect(x, y, w, h, o = {}) {
  const { fill = K.panel, stroke = K.line, sw = 1.8, rx = 18, opacity = null, dash = null, anim = null } = o;
  const attrs = [
    `x="${fx(x)}"`, `y="${fx(y)}"`, `width="${fx(w)}"`, `height="${fx(h)}"`, `rx="${rx}"`,
    `fill="${fill}"`, `stroke="${stroke}"`, `stroke-width="${sw}"`,
    opacity !== null ? `opacity="${opacity}"` : "",
    dash ? `stroke-dasharray="${dash}"` : "",
    anim || "",
  ].filter(Boolean).join(" ");
  return `<rect ${attrs}/>`;
}

function defs(uid) {
  return `<defs>
<linearGradient id="${uid}panel" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#161F2C"/><stop offset="1" stop-color="#0C131D"/>
</linearGradient>
<radialGradient id="${uid}glowAmber" cx="0.5" cy="0.5" r="0.5">
  <stop offset="0" stop-color="#FFD08A" stop-opacity="0.55"/><stop offset="0.5" stop-color="#FFB454" stop-opacity="0.24"/><stop offset="1" stop-color="#FFB454" stop-opacity="0"/>
</radialGradient>
<radialGradient id="${uid}glowBlue" cx="0.5" cy="0.5" r="0.5">
  <stop offset="0" stop-color="#B3D2FF" stop-opacity="0.5"/><stop offset="0.5" stop-color="#7FB2FF" stop-opacity="0.22"/><stop offset="1" stop-color="#7FB2FF" stop-opacity="0"/>
</radialGradient>
<radialGradient id="${uid}glowGreen" cx="0.5" cy="0.5" r="0.5">
  <stop offset="0" stop-color="#CFF5D5" stop-opacity="0.5"/><stop offset="0.5" stop-color="#9BE0A8" stop-opacity="0.22"/><stop offset="1" stop-color="#9BE0A8" stop-opacity="0"/>
</radialGradient>
</defs>`;
}

function shell({ uid, eyebrow, title, subtitle = "", footerLeft = "", footerRight = "VIDEO MOTION FACTORY" }) {
  const parts = [defs(uid)];
  parts.push(`<rect width="1000" height="1000" fill="${K.page}"/>`);
  for (let x = 100; x <= 900; x += 100) {
    parts.push(`<path d="M${x} 250 V900" stroke="${K.line}" stroke-width="1" opacity="0.24"/>`);
  }
  for (let y = 300; y <= 900; y += 100) {
    parts.push(`<path d="M72 ${y} H928" stroke="${K.line}" stroke-width="1" opacity="0.24"/>`);
  }
  parts.push(`<rect x="44" y="44" width="912" height="912" rx="34" fill="${K.card}" stroke="${K.line}" stroke-width="2"/>`);
  parts.push(T(88, 94, eyebrow, { size: 19, fill: K.face, mono: true, spacing: 2.4 }));
  const lines = wrap(title, 26).slice(0, 2);
  lines.forEach((line, i) => parts.push(T(88, 146 + i * 46, line, { size: 42, fill: K.hi, weight: 700, serif: true })));
  let subY = 146 + (lines.length - 1) * 46 + 38;
  if (subtitle) {
    const subLines = wrap(subtitle, 64).slice(0, 2);
    subLines.forEach((line, i) => parts.push(T(88, subY + i * 25, line, { size: 19, fill: K.mid })));
    subY += (subLines.length - 1) * 25;
  }
  parts.push(`<path d="M88 ${fx(subY + 14)} H912" stroke="${K.line}" stroke-width="1.5" opacity="0.85"/>`);
  if (footerLeft) parts.push(T(88, 930, footerLeft, { size: 12.5, fill: K.lo, mono: true, spacing: 0.4 }));
  parts.push(T(912, 930, footerRight, { size: 12, fill: K.lo, mono: true, spacing: 0.8, anchor: "end" }));
  return parts;
}

function checkGlyph(cx, cy, color, s = 1) {
  return `<path d="M${fx(cx - 6 * s)} ${fx(cy)} L${fx(cx - 2 * s)} ${fx(cy + 4 * s)} L${fx(cx + 7 * s)} ${fx(cy - 5 * s)}" fill="none" stroke="${color}" stroke-width="${fx(2.6 * Math.max(0.7, s))}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

function lockGlyph(cx, cy, color, s = 1) {
  return [
    `<rect x="${fx(cx - 8 * s)}" y="${fx(cy - 1 * s)}" width="${fx(16 * s)}" height="${fx(13 * s)}" rx="3" fill="none" stroke="${color}" stroke-width="2"/>`,
    `<path d="M${fx(cx - 4.5 * s)} ${fx(cy - 1 * s)} V${fx(cy - 6 * s)} A${fx(4.5 * s)} ${fx(4.5 * s)} 0 0 1 ${fx(cx + 4.5 * s)} ${fx(cy - 6 * s)} V${fx(cy - 1 * s)}" fill="none" stroke="${color}" stroke-width="2"/>`,
  ].join("");
}

function xGlyph(cx, cy, color, s = 1) {
  return `<path d="M${fx(cx - 6 * s)} ${fx(cy - 6 * s)} L${fx(cx + 6 * s)} ${fx(cy + 6 * s)} M${fx(cx + 6 * s)} ${fx(cy - 6 * s)} L${fx(cx - 6 * s)} ${fx(cy + 6 * s)}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round"/>`;
}

function gear(cx, cy, r, color, { turns = 2, teeth = 9, strokeWidth = 3 } = {}) {
  const parts = [];
  for (let i = 0; i < teeth; i += 1) {
    const a = (i * 360) / teeth;
    parts.push(`<rect x="${fx(cx - 3.4)}" y="${fx(cy - r - 7)}" width="6.8" height="11" rx="2" fill="${color}" transform="rotate(${a} ${fx(cx)} ${fx(cy)})"/>`);
  }
  parts.push(`<circle cx="${fx(cx)}" cy="${fx(cy)}" r="${fx(r)}" fill="none" stroke="${color}" stroke-width="${strokeWidth}"/>`);
  parts.push(`<circle cx="${fx(cx)}" cy="${fx(cy)}" r="${fx(r * 0.42)}" fill="none" stroke="${color}" stroke-width="${strokeWidth - 1}"/>`);
  parts.push(`<circle cx="${fx(cx)}" cy="${fx(cy)}" r="3.4" fill="${color}"/>`);
  return `<g data-anim="spin" data-cx="${fx(cx)}" data-cy="${fx(cy)}" data-turns="${turns}">${parts.join("")}</g>`;
}

function docGlyph(x, y, w, h, stroke = K.mid, fill = K.panel2, sw = 1.8) {
  const fold = Math.min(8, w * 0.3);
  return [
    `<path d="M${fx(x)} ${fx(y)} H${fx(x + w - fold)} L${fx(x + w)} ${fx(y + fold)} V${fx(y + h)} H${fx(x)} Z" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`,
    `<path d="M${fx(x + w - fold)} ${fx(y)} V${fx(y + fold)} H${fx(x + w)}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`,
    `<path d="M${fx(x + w * 0.24)} ${fx(y + h * 0.58)} H${fx(x + w * 0.76)} M${fx(x + w * 0.24)} ${fx(y + h * 0.78)} H${fx(x + w * 0.62)}" fill="none" stroke="${stroke}" stroke-width="${fx(sw * 0.85)}" stroke-linecap="round" opacity="0.75"/>`,
  ].join("");
}

function folderGlyph(x, y, w, h, stroke = K.face, fill = K.panel2, sw = 1.8) {
  const tab = h * 0.28;
  return `<path d="M${fx(x)} ${fx(y + h)} V${fx(y + 3)} a3 3 0 0 1 3 -3 H${fx(x + w * 0.42)} L${fx(x + w * 0.56)} ${fx(y + tab + 3)} H${fx(x + w - 3)} a3 3 0 0 1 3 3 V${fx(y + h)} Z" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
}

// ---------------------------------------------------------------------------
// Scene 1 — Hook: você pede → Pi orquestra → videos/<id>/ (sem dashboard/banco)
// ---------------------------------------------------------------------------
function buildHook({ uid }) {
  const p = [];
  // Terminal: você pede
  p.push(T(88, 276, "VOCÊ PEDE", { size: 15, fill: K.face, mono: true, weight: 700, spacing: 1.4 }));
  p.push(rect(88, 292, 344, 168, { fill: K.panel2, stroke: K.line, sw: 1.8, rx: 18 }));
  p.push(`<circle cx="110" cy="314" r="4" fill="${K.red}"/><circle cx="124" cy="314" r="4" fill="${K.face}"/><circle cx="138" cy="314" r="4" fill="${K.green}"/>`);
  p.push(`<path d="M88 330 H432" stroke="${K.line}" stroke-width="1.4"/>`);
  p.push(T(106, 370, "› faça um vídeo de 60s", { size: 17, fill: K.face, mono: true, weight: 600 }));
  p.push(T(106, 400, "› tema + 60 s + mixed", { size: 14, fill: K.mid, mono: true }));
  p.push(`<rect x="106" y="418" width="13" height="20" rx="2" fill="${K.face}" ${pulseAttrs(0, 2.2, 0.15)}/>`);

  // pedido → hub
  p.push(arrow(444, 374, 550, 374, { stroke: K.face, width: 3.4, dash: "10 12", speed: 68, size: 11 }));
  p.push(T(498, 356, "pedido", { size: 13.5, fill: K.mid, anchor: "middle" }));

  // Pi hub
  p.push(`<g ${pulseAttrs(0.1, 3, 0.4)}><ellipse cx="648" cy="374" rx="152" ry="132" fill="url(#${uid}glowAmber)"/></g>`);
  const ring = [];
  for (let i = 0; i < 16; i += 1) {
    const a = (i * 22.5 * Math.PI) / 180;
    const r1 = 102;
    const r2 = i % 4 === 0 ? 116 : 110;
    ring.push(`<path d="M${fx(648 + Math.cos(a) * r1)} ${fx(374 + Math.sin(a) * r1)} L${fx(648 + Math.cos(a) * r2)} ${fx(374 + Math.sin(a) * r2)}" stroke="${K.face}" stroke-width="${i % 4 === 0 ? 3.2 : 1.8}" stroke-linecap="round" opacity="${i % 4 === 0 ? 0.9 : 0.5}"/>`);
  }
  ring.push(`<circle cx="648" cy="374" r="102" fill="none" stroke="${K.face}" stroke-width="2" stroke-dasharray="6 14" opacity="0.5"/>`);
  p.push(`<g data-anim="spin" data-cx="648" data-cy="374" data-turns="2">${ring.join("")}</g>`);
  p.push(`<circle cx="648" cy="374" r="86" fill="url(#${uid}panel)" stroke="${K.face}" stroke-width="3.2"/>`);
  p.push(`<circle cx="648" cy="374" r="70" fill="none" stroke="${K.line}" stroke-width="1.6"/>`);
  p.push(T(648, 388, "Pi", { size: 50, fill: K.hi, serif: true, weight: 700, anchor: "middle" }));
  p.push(T(648, 420, "orquestra", { size: 19, fill: K.face, anchor: "middle", weight: 600 }));
  p.push(T(648, 496, "subagentes · skills · plugins", { size: 13.5, fill: K.mid, anchor: "middle" }));

  // hub → folder
  p.push(curveArrow(724, 430, 812, 478, 762, 588, { stroke: K.face, width: 3.4, dash: "10 12", speed: 64, size: 11 }));

  // pasta videos/<id>/
  p.push(`<path d="M486 590 V578 a12 12 0 0 1 12 -12 h112 l24 24" fill="${K.panel}" stroke="${K.face}" stroke-width="2.2" stroke-linejoin="round"/>`);
  p.push(rect(470, 590, 442, 124, { fill: K.panel, stroke: K.face, sw: 2.2, rx: 16 }));
  p.push(T(494, 630, "videos/<id>/", { size: 20, fill: K.face, mono: true, weight: 700 }));
  const chips = ["README.md", "script.md", "video.mp4"];
  chips.forEach((name, i) => {
    const cx0 = 492 + i * 140;
    p.push(`<g ${pulseAttrs(0.05 + i * 0.2, 3, 0.62)}>`);
    p.push(rect(cx0, 648, 128, 44, { fill: K.panel2, stroke: i === 2 ? K.green : K.line, sw: 1.6, rx: 10 }));
    p.push(T(cx0 + 64, 676, name, { size: 13.5, fill: K.hi, mono: true, anchor: "middle" }));
    p.push(`</g>`);
  });

  // sem dashboard / sem banco
  p.push(T(88, 578, "SEM PLATAFORMA", { size: 14, fill: K.lo, mono: true, spacing: 1.2 }));
  p.push(rect(88, 590, 330, 52, { fill: K.panel2, stroke: K.line, sw: 1.6, rx: 12 }));
  p.push(rect(106, 608, 8, 8, { fill: K.lo, stroke: K.lo, sw: 1, rx: 1 }));
  p.push(rect(118, 608, 8, 8, { fill: K.lo, stroke: K.lo, sw: 1, rx: 1 }));
  p.push(rect(106, 620, 8, 8, { fill: K.lo, stroke: K.lo, sw: 1, rx: 1 }));
  p.push(rect(118, 620, 8, 8, { fill: K.lo, stroke: K.lo, sw: 1, rx: 1 }));
  p.push(T(142, 622, "dashboard", { size: 18, fill: K.mid }));
  p.push(`<g ${pulseAttrs(0.2, 2.8, 0.3)}>${xGlyph(394, 616, K.red, 0.95)}</g>`);
  p.push(rect(88, 654, 330, 52, { fill: K.panel2, stroke: K.line, sw: 1.6, rx: 12 }));
  p.push(`<path d="M106 668 V690 M106 668 a12 5 0 0 1 24 0 V690 M106 690 a12 5 0 0 0 24 0 M106 679 a12 5 0 0 0 24 0" fill="none" stroke="${K.lo}" stroke-width="2"/>`);
  p.push(T(144, 686, "banco de dados", { size: 18, fill: K.mid }));
  p.push(`<g ${pulseAttrs(0.34, 2.8, 0.3)}>${xGlyph(394, 680, K.red, 0.95)}</g>`);

  // três passos
  const steps = [
    { x: 88, n: "01 · VOCÊ", t: "pede o vídeo", s: "tema, duração, estilo" },
    { x: 380, n: "02 · PI", t: "orquestra", s: "subagentes em fila" },
    { x: 672, n: "03 · SAÍDA", t: "videos/<id>/", s: "tudo em arquivos" },
  ];
  steps.forEach((st, i) => {
    p.push(`<g ${pulseAttrs(0.05 + i * 0.2, 3.2, 0.7)}>`);
    p.push(rect(st.x, 756, 240, 104, { fill: K.panel2, stroke: i === 1 ? K.face : K.line, sw: i === 1 ? 2.2 : 1.6, rx: 16 }));
    p.push(T(st.x + 20, 784, st.n, { size: 12.5, fill: K.face, mono: true, weight: 700, spacing: 1 }));
    p.push(T(st.x + 20, 816, st.t, { size: 22, fill: K.hi, weight: 650 }));
    p.push(T(st.x + 20, 840, st.s, { size: 13.5, fill: K.mid }));
    p.push(`</g>`);
  });
  p.push(arrow(334, 808, 374, 808, { stroke: K.face, width: 3, dash: "6 8", speed: 70, size: 9 }));
  p.push(arrow(626, 808, 666, 808, { stroke: K.face, width: 3, dash: "6 8", speed: 70, size: 9 }));
  return p;
}

// ---------------------------------------------------------------------------
// Scene 2 — O pedido: 4 opções → 1 pedido → Pi delega → project/input
// ---------------------------------------------------------------------------
function buildRequest({ uid }) {
  const p = [];
  const rows = [
    { y: 272, label: "DURAÇÃO ALVO", value: "60 s" },
    { y: 350, label: "MODO VISUAL", value: "mixed" },
    { y: 428, label: "ESTILO", value: "tech_dark" },
    { y: 506, label: "FONTES", value: "opcionais" },
  ];
  rows.forEach((row, i) => {
    const cy = row.y + 32;
    p.push(`<g ${pulseAttrs(0.05 + i * 0.16, 3.4, 0.7)}>`);
    p.push(rect(88, row.y, 432, 64, { fill: K.panel2, stroke: i === 0 ? K.face : K.line, sw: i === 0 ? 2.0 : 1.5, rx: 14 }));
    p.push(T(108, row.y + 24, row.label, { size: 12.5, fill: K.face, mono: true, weight: 700, spacing: 1.1 }));
    p.push(T(108, row.y + 51, row.value, { size: 23, fill: K.hi, weight: 650 }));
    if (i === 0) {
      p.push(rect(360, row.y + 27, 134, 10, { fill: K.line, stroke: K.line, sw: 0, rx: 5 }));
      p.push(`<rect x="360" y="${row.y + 27}" width="100" height="10" rx="5" fill="${K.face}" ${pulseAttrs(0.1, 2.6, 0.55)}/>`);
    } else if (i === 1) {
      p.push(`<g data-anim="spin" data-cx="443" data-cy="${cy}" data-turns="1.5"><circle cx="443" cy="${cy}" r="23" fill="none" stroke="${K.face}" stroke-width="2" stroke-dasharray="5 8"/><circle cx="443" cy="${cy - 23}" r="2.6" fill="${K.face}"/></g>`);
      p.push(T(443, cy + 4, "2D·3D", { size: 10.5, fill: K.face, mono: true, weight: 700, anchor: "middle" }));
    } else if (i === 2) {
      ["#0B0F17", "#111722", K.face, K.hi].forEach((color, swIdx) => {
        p.push(`<rect x="${374 + swIdx * 28}" y="${row.y + 20}" width="24" height="24" rx="5" fill="${color}" stroke="${swIdx < 2 ? K.lo : K.panel2}" stroke-width="1.4"/>`);
      });
    } else {
      p.push(docGlyph(418, row.y + 15, 28, 34, K.blue, K.panel2, 1.6));
      p.push(docGlyph(454, row.y + 15, 28, 34, K.face, K.panel2, 1.6));
    }
    p.push(`</g>`);
    p.push(curveArrow(524, cy, 580, cy, 618, 346 + i * 42, { stroke: K.face, width: 2.8, dash: "7 9", speed: 62, size: 9 }));
  });

  // painel do Pi
  p.push(rect(620, 272, 292, 298, { fill: `url(#${uid}panel)`, stroke: K.face, sw: 2.4, rx: 22 }));
  p.push(T(644, 306, "PI ORQUESTRA", { size: 17, fill: K.face, mono: true, weight: 700, spacing: 1.2 }));
  p.push(`<g data-anim="spin" data-cx="766" data-cy="374" data-turns="1.5"><circle cx="766" cy="374" r="50" fill="none" stroke="${K.face}" stroke-width="2" stroke-dasharray="6 12" opacity="0.6"/></g>`);
  p.push(`<circle cx="766" cy="374" r="38" fill="${K.panel2}" stroke="${K.face}" stroke-width="2.4"/>`);
  p.push(T(766, 386, "Pi", { size: 32, fill: K.hi, serif: true, weight: 700, anchor: "middle" }));
  ["› subagentes", "› skills locais", "› plugins do Pi"].forEach((line, i) => {
    p.push(T(644, 470 + i * 28, line, { size: 14.5, fill: K.hi, mono: true, weight: 500 }));
  });
  p.push(T(766, 556, "tudo a partir de um pedido", { size: 12.5, fill: K.mid, anchor: "middle" }));

  // painel → project.json / input.json
  p.push(curveArrow(766, 572, 742, 592, 668, 610, { stroke: K.face, width: 3.2, dash: "8 10", speed: 64, size: 10 }));

  p.push(rect(88, 606, 824, 180, { fill: K.panel2, stroke: K.line, sw: 1.8, rx: 20 }));
  p.push(T(112, 636, "project.json + input.json", { size: 13, fill: K.face, mono: true, weight: 700, spacing: 0.8 }));
  const jsonLines = [
    `<text x="112" y="670" ${MONO} font-size="15" fill="${K.hi}">{<tspan fill="${K.blue}">"target_duration_seconds"</tspan>: <tspan fill="${K.face}">60</tspan>, <tspan fill="${K.blue}">"visual_mode"</tspan>: <tspan fill="${K.face}">"mixed"</tspan>,</text>`,
    `<text x="112" y="702" ${MONO} font-size="15" fill="${K.hi}"> <tspan fill="${K.blue}">"visual_style"</tspan>: <tspan fill="${K.face}">"tech_dark"</tspan>, <tspan fill="${K.blue}">"fps"</tspan>: <tspan fill="${K.face}">30</tspan>, <tspan fill="${K.blue}">"resolution"</tspan>: <tspan fill="${K.face}">"1080x1920"</tspan> }</text>`,
    `<text x="112" y="734" ${MONO} font-size="14.5" fill="${K.lo}">// fontes opcionais · o Pi delega tudo a partir daqui</text>`,
  ];
  jsonLines.forEach((line, i) => {
    p.push(`<g ${pulseAttrs(0.05 + i * 0.16, 3, 0.66)}>${line}</g>`);
  });

  // faixa de relação
  p.push(`<g ${pulseAttrs(0.05, 3.2, 0.7)}>${T(88, 846, "4 opções", { size: 16, fill: K.face, mono: true, weight: 700 })}</g>`);
  p.push(arrow(216, 840, 300, 840, { stroke: K.face, width: 3, dash: "6 8", speed: 66, size: 9 }));
  p.push(`<g ${pulseAttrs(0.25, 3.2, 0.7)}>${T(318, 846, "1 pedido", { size: 20, fill: K.hi, weight: 650 })}</g>`);
  p.push(arrow(454, 840, 544, 840, { stroke: K.face, width: 3, dash: "6 8", speed: 66, size: 9 }));
  p.push(`<g ${pulseAttrs(0.45, 3.2, 0.7)}>${T(562, 846, "Pi delega tudo", { size: 17, fill: K.face, mono: true, weight: 700 })}</g>`);
  return p;
}

// ---------------------------------------------------------------------------
// Scene 3 — Biblioteca local: video_search lexical nos markdowns (sem banco)
// ---------------------------------------------------------------------------
function buildLibrary({ uid }) {
  const p = [];
  // barra de busca
  p.push(rect(88, 268, 824, 70, { fill: K.panel, stroke: K.face, sw: 2.2, rx: 18 }));
  p.push(`<circle cx="126" cy="300" r="11" fill="none" stroke="${K.face}" stroke-width="3"/>`);
  p.push(`<path d="M134 309 L145 320" stroke="${K.face}" stroke-width="3" stroke-linecap="round"/>`);
  p.push(T(162, 309, 'video_search "Video Motion Factory"', { size: 18.5, fill: K.face, mono: true, weight: 600 }));
  p.push(`<rect x="562" y="290" width="10" height="24" rx="2" fill="${K.face}" ${pulseAttrs(0, 2.2, 0.15)}/>`);
  p.push(T(890, 306, "busca lexical · sem banco", { size: 13.5, fill: K.mid, anchor: "end" }));

  // prateleira videos/
  p.push(rect(88, 356, 824, 348, { fill: K.panel, stroke: K.line, sw: 1.8, rx: 20 }));
  p.push(T(108, 388, "videos/", { size: 16, fill: K.face, mono: true, weight: 700 }));
  p.push(T(890, 388, "markdowns + fontes", { size: 13.5, fill: K.mid, anchor: "end" }));
  p.push(flowPath("M120 356 H880", { stroke: K.face, width: 2.4, dash: "8 14", speed: 60, glow: false, opacity: 0.8 }));

  const files = [
    ["README.md", "visão geral"],
    ["research.md", "fontes + trechos"],
    ["script.md", "roteiro"],
    ["fact-check.md", "claims"],
    ["beats.md", "direção de cena"],
    ["storyboard.md", "cenas + motion"],
    ["quality.md", "25 checks"],
    ["INDEX.md", "catálogo"],
  ];
  const cardXs = [106, 308, 510, 712];
  const cardYs = [406, 538];
  files.forEach(([name, sub], i) => {
    const x = cardXs[i % 4];
    const y = cardYs[Math.floor(i / 4)];
    const isMatch = name === "research.md";
    p.push(`<g ${pulseAttrs(0.04 + i * 0.09, 3.4, 0.7)}>`);
    p.push(rect(x, y, 184, 112, { fill: isMatch ? "#1A1D22" : K.panel2, stroke: isMatch ? K.face : K.line, sw: isMatch ? 2.4 : 1.4, rx: 12 }));
    p.push(docGlyph(x + 16, y + 16, 28, 36, isMatch ? K.face : K.mid, K.panel2, 1.6));
    p.push(T(x + 16, y + 78, name, { size: 14, fill: isMatch ? K.face : K.hi, mono: true, weight: isMatch ? 700 : 500 }));
    p.push(T(x + 16, y + 98, sub, { size: 12, fill: K.mid }));
    if (isMatch) p.push(`<g ${pulseAttrs(0.15, 2.8, 0.55)}>${rect(x + 114, y + 12, 60, 22, { fill: "#2A2114", stroke: K.face, sw: 1.4, rx: 7 })}${T(x + 144, y + 27, "MATCH", { size: 11, fill: K.face, mono: true, weight: 700, anchor: "middle", spacing: 0.6 })}</g>`);
    p.push(`</g>`);
  });
  p.push(T(108, 684, "busca lexical em markdowns e fontes — RAG em arquivos, sem vetor DB", { size: 13.5, fill: K.mid }));

  // feixe de varredura oscilando entre research.md e script.md
  p.push(`<g data-anim="oscillate" data-axis="x" data-amp="102" data-turns="2">`);
  p.push(`<rect x="412" y="400" width="184" height="258" rx="14" fill="${K.face}" opacity="0.13"/>`);
  p.push(`<path d="M420 406 V652 M588 406 V652" stroke="${K.face}" stroke-width="2" stroke-dasharray="5 8" opacity="0.75"/>`);
  p.push(`</g>`);

  // resultado da busca
  p.push(arrow(500, 704, 500, 720, { stroke: K.face, width: 2.8, dash: "5 7", speed: 64, size: 8, glow: false }));
  p.push(rect(88, 724, 824, 148, { fill: `url(#${uid}panel)`, stroke: K.face, sw: 2.2, rx: 20 }));
  p.push(T(112, 754, "RESULTADO DA BUSCA", { size: 13.5, fill: K.face, mono: true, weight: 700, spacing: 1 }));
  p.push(T(112, 788, "Trechos de vídeos anteriores em videos/", { size: 20.5, fill: K.hi, weight: 650 }));
  p.push(T(112, 816, "reaproveita pesquisa, roteiro e estilo — sempre registrando a origem", { size: 14, fill: K.mid }));
  ["› research.md", "› script.md", "› storyboard.md"].forEach((line, i) => {
    const y = 744 + i * 38;
    p.push(`<g ${pulseAttrs(0.05 + i * 0.2, 3, 0.64)}>`);
    p.push(rect(628, y, 256, 30, { fill: K.panel2, stroke: K.line, sw: 1.3, rx: 8 }));
    p.push(T(644, y + 20, line, { size: 13.5, fill: K.hi, mono: true }));
    p.push(`</g>`);
  });
  return p;
}

// ---------------------------------------------------------------------------
// Scene 4 — video_create: cria videos/<slug>/ (project/input/README + INDEX)
// ---------------------------------------------------------------------------
function buildCreate({ uid }) {
  const p = [];
  // ferramenta
  p.push(rect(88, 268, 480, 96, { fill: `url(#${uid}panel)`, stroke: K.face, sw: 2.2, rx: 18 }));
  p.push(T(110, 296, "FERRAMENTA", { size: 13, fill: K.face, mono: true, weight: 700, spacing: 1.2 }));
  p.push(T(110, 330, "video_create", { size: 25, fill: K.hi, mono: true, weight: 700 }));
  p.push(T(110, 352, "tema · duração · modo · fps · fontes", { size: 12.8, fill: K.mid }));
  p.push(`<circle cx="512" cy="316" r="22" fill="#1A2230" stroke="${K.line}" stroke-width="1.8"/>`);
  p.push(`<g data-anim="spin" data-cx="512" data-cy="316" data-turns="2"><circle cx="512" cy="316" r="27" fill="none" stroke="${K.face}" stroke-width="2" stroke-dasharray="5 9"/></g>`);
  p.push(`<path d="M502 316 H522 M512 306 V326" stroke="${K.face}" stroke-width="3" stroke-linecap="round" ${pulseAttrs(0.1, 2.6, 0.5)}/>`);

  // raiz videos/ + INDEX.md
  p.push(rect(96, 392, 180, 46, { fill: K.panel2, stroke: K.face, sw: 2.2, rx: 12 }));
  p.push(T(116, 422, "videos/", { size: 18, fill: K.face, mono: true, weight: 700 }));
  p.push(curveArrow(300, 364, 224, 376, 188, 392, { stroke: K.face, width: 3.2, dash: "8 10", speed: 66, size: 10 }));
  p.push(flowPath("M186 438 V512", { stroke: K.face, width: 3, dash: "7 9", speed: 62 }));
  p.push(tip(186, 512, 90, K.face, 9));
  p.push(flowPath("M186 468 H326", { stroke: K.face, width: 2.6, dash: "6 8", speed: 62 }));
  p.push(tip(328, 468, 0, K.face, 8));
  p.push(rect(330, 444, 242, 48, { fill: K.panel2, stroke: K.green, sw: 1.8, rx: 12 }));
  p.push(T(348, 465, "INDEX.md", { size: 14.5, fill: K.hi, mono: true, weight: 600 }));
  p.push(T(348, 483, "atualizado", { size: 11.5, fill: K.green }));
  p.push(`<g ${pulseAttrs(0.2, 2.8, 0.45)}>${checkGlyph(548, 468, K.green, 1)}</g>`);

  // folder videos/<slug>/
  p.push(`<path d="M482 532 V520 a12 12 0 0 1 12 -12 h104 l22 24" fill="${K.panel}" stroke="${K.face}" stroke-width="2.2" transform="translate(-386 12)" stroke-linejoin="round"/>`);
  p.push(rect(96, 532, 456, 330, { fill: `url(#${uid}panel)`, stroke: K.face, sw: 2.2, rx: 16 }));
  p.push(T(122, 570, "videos/<slug>/", { size: 21, fill: K.face, mono: true, weight: 700 }));
  const files = [
    ["project.json", "tema, duração, modo, fps, resolução, fontes"],
    ["input.json", "o pedido original normalizado"],
    ["README.md", "visão geral + links dos artefatos"],
  ];
  files.forEach(([name, desc], i) => {
    const y = 590 + i * 88;
    p.push(`<g ${pulseAttrs(0.05 + i * 0.22, 3.2, 0.68)}>`);
    p.push(rect(120, y, 408, 78, { fill: K.panel2, stroke: K.line, sw: 1.6, rx: 14 }));
    p.push(docGlyph(138, y + 18, 28, 36, K.face, K.panel2, 1.6));
    p.push(T(182, y + 34, name, { size: 18, fill: K.hi, mono: true, weight: 600 }));
    p.push(T(182, y + 58, desc, { size: 13.2, fill: K.mid }));
    p.push(`</g>`);
  });

  // checklist de gravação
  p.push(rect(586, 392, 326, 470, { fill: K.panel, stroke: K.line, sw: 1.8, rx: 20 }));
  p.push(T(610, 426, "CHECKLIST DE GRAVAÇÃO", { size: 13.5, fill: K.face, mono: true, weight: 700, spacing: 0.8 }));
  const items = ["cria videos/<slug>/", "grava project.json", "grava input.json", "grava README.md", "atualiza videos/INDEX.md"];
  items.forEach((item, i) => {
    const y = 470 + i * 62;
    p.push(`<g ${pulseAttrs(0.05 + i * 0.14, 3.4, 0.66)}>`);
    p.push(`<circle cx="626" cy="${y - 6}" r="11" fill="${K.panel2}" stroke="${K.face}" stroke-width="1.8"/>`);
    p.push(checkGlyph(626, y - 6, K.face, 0.78));
    p.push(T(650, y, item, { size: 18, fill: K.hi, weight: 500 }));
    p.push(`</g>`);
  });
  p.push(flowPath("M610 774 H888", { stroke: K.line, width: 2, dash: "6 8", speed: 44, glow: false, opacity: 0.85 }));
  p.push(T(749, 812, "tudo em arquivos locais", { size: 14.5, fill: K.mid, anchor: "middle" }));
  p.push(T(749, 836, "sem banco de dados", { size: 13, fill: K.lo, anchor: "middle" }));
  return p;
}

// ---------------------------------------------------------------------------
// Scene 5 — Subagentes em fila (researcher → writer → fact-checker → visual → audio → qa)
// ---------------------------------------------------------------------------
function buildSubagents({ uid }) {
  const p = [];
  // trilha da fila
  p.push(flowPath("M128 300 V790", { stroke: K.face, width: 3, dash: "8 12", speed: 74 }));
  const rows = [
    { agent: "video-researcher", desc: "research · fontes, snapshots e candidatos 3D", kind: "doc" },
    { agent: "video-writer", desc: "script · roteiro grounded na duração alvo", kind: "lines" },
    { agent: "video-fact-checker", desc: "fact-check · claim crítica sem suporte trava", kind: "gate" },
    { agent: "video-visual", desc: "storyboard + assets · SVG, CAD build123d, 3D procedural", kind: "gear" },
    { agent: "video-audio", desc: "audio · Boson TTS, timeline, legendas e mix", kind: "bars" },
    { agent: "video-qa", desc: "render · quality gate · package", kind: "check" },
  ];
  rows.forEach((row, i) => {
    const y = 272 + i * 91;
    const cy = y + 39;
    const gate = row.kind === "gate";
    // nó e ramal na espinha
    p.push(`<circle cx="128" cy="${cy}" r="6" fill="${gate ? K.red : K.face}" ${pulseAttrs(0.04 + i * 0.15, 3.8, 0.3)}/>`);
    p.push(flowPath(`M134 ${cy} H156`, { stroke: gate ? K.red : K.face, width: 2.6, dash: "5 7", speed: 60, glow: false }));
    p.push(tip(160, cy, 0, gate ? K.red : K.face, 8));
    p.push(`<g ${pulseAttrs(0.04 + i * 0.15, 3.8, 0.66)}>`);
    p.push(rect(160, y, 752, 78, { fill: gate ? "#1B1418" : K.panel2, stroke: gate ? K.red : K.line, sw: gate ? 2.2 : 1.6, rx: 14 }));
    p.push(T(182, y + 32, `0${i + 1}`, { size: 13.5, fill: gate ? K.red : K.face, mono: true, weight: 700 }));
    p.push(T(214, y + 34, row.agent, { size: 18, fill: K.hi, mono: true, weight: 700 }));
    p.push(T(214, y + 58, row.desc, { size: 13.5, fill: gate ? "#FFB39A" : K.mid }));
    if (gate) {
      p.push(`<g ${pulseAttrs(0.1, 2.8, 0.55)}>`);
      p.push(rect(700, y + 12, 100, 24, { fill: "#2A1714", stroke: K.red, sw: 1.4, rx: 12 }));
      p.push(T(750, y + 28.5, "BLOQUEIA", { size: 11.5, fill: K.red, mono: true, weight: 700, anchor: "middle", spacing: 0.5 }));
      p.push(`</g>`);
    }
    const ix = 856;
    if (row.kind === "doc") {
      p.push(docGlyph(ix - 18, y + 20, 26, 34, K.blue, K.panel2, 1.6));
      p.push(`<circle cx="${ix + 10}" cy="${y + 50}" r="8" fill="none" stroke="${K.blue}" stroke-width="2.2"/><path d="M${ix + 16} ${y + 56} L${ix + 23} ${y + 63}" stroke="${K.blue}" stroke-width="2.2" stroke-linecap="round"/>`);
    } else if (row.kind === "lines") {
      [0, 10, 20].forEach((dy, li) => p.push(`<path d="M${ix - 20} ${y + 26 + dy} H${ix + (li === 2 ? 4 : 18)}" stroke="${K.face}" stroke-width="3" stroke-linecap="round" opacity="${0.6 + li * 0.15}"/>`));
      p.push(`<path d="M${ix - 20} ${y + 56} l8 8 l12 -16" fill="none" stroke="${K.green}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`);
    } else if (row.kind === "gate") {
      p.push(`<g data-anim="oscillate" data-axis="y" data-amp="4" data-turns="3">${lockGlyph(ix, y + 42, K.red, 1.4)}</g>`);
    } else if (row.kind === "gear") {
      p.push(gear(ix, cy, 17, K.face, { turns: 2, teeth: 8, strokeWidth: 3 }));
    } else if (row.kind === "bars") {
      const bars = [16, 30, 42, 26, 14];
      bars.forEach((h, bi) => p.push(`<rect x="${ix - 26 + bi * 11}" y="${cy + 21 - h}" width="6.5" height="${h}" rx="3" fill="${K.face}" ${pulseAttrs((bi * 0.09).toFixed(2), 2.6, 0.35)}/>`));
    } else {
      p.push(`<g ${pulseAttrs(0.12, 2.8, 0.5)}><circle cx="${ix}" cy="${cy}" r="18" fill="none" stroke="${K.green}" stroke-width="3"/>${checkGlyph(ix, cy, K.green, 1.2)}</g>`);
    }
    p.push(`</g>`);
  });
  p.push(T(128, 850, "cada subagente roda um estágio; se o fact-check bloquear, o fluxo para.", { size: 13.5, fill: K.mid }));
  return p;
}

// ---------------------------------------------------------------------------
// Scene 6 — Pipeline determinístico: 15 estágios + hash + meta/state.json + cache
// ---------------------------------------------------------------------------
function buildPipeline({ uid }) {
  const p = [];
  const cols = [
    ["research_project", "draft_script", "fact_check_script", "design_beats", "create_storyboard"],
    ["plan_scene_assets", "produce_scene_assets", "tts_narration", "align_timeline", "assemble_audio"],
    ["prepare_remotion_assets", "render_scene_previews", "render_video", "run_quality_checks", "package_delivery"],
  ];
  const colXs = [88, 374, 660];
  cols.forEach((col, ci) => {
    col.forEach((name, ri) => {
      const x = colXs[ci];
      const y = 268 + ri * 70;
      const idx = ci * 5 + ri;
      p.push(`<g ${pulseAttrs((idx * 0.05).toFixed(2), 3.6, 0.62)}>`);
      p.push(rect(x, y, 252, 58, { fill: K.panel2, stroke: idx === 14 ? K.face : K.line, sw: idx === 14 ? 2.0 : 1.4, rx: 10 }));
      p.push(T(x + 12, y + 18, String(idx + 1).padStart(2, "0"), { size: 11, fill: K.face, mono: true, weight: 700 }));
      p.push(T(x + 12, y + 42, name, { size: 13.5, fill: K.hi, mono: true, weight: 500 }));
      p.push(`</g>`);
    });
  });
  // setas entre colunas
  for (let ri = 0; ri < 5; ri += 1) {
    const cy = 268 + ri * 70 + 29;
    p.push(arrow(342, cy, 372, cy, { stroke: K.face, width: 2.6, dash: "5 7", speed: 58, size: 8, glow: false }));
    p.push(arrow(628, cy, 658, cy, { stroke: K.face, width: 2.6, dash: "5 7", speed: 58, size: 8, glow: false }));
  }

  // painel de checkpoint / cache
  p.push(rect(88, 640, 824, 236, { fill: `url(#${uid}panel)`, stroke: K.face, sw: 2.2, rx: 22 }));
  p.push(T(112, 678, "meta/state.json", { size: 20, fill: K.face, mono: true, weight: 700 }));
  p.push(T(112, 702, "checkpoint por vídeo · hash de entradas", { size: 13.5, fill: K.mid }));
  p.push(gear(858, 686, 17, K.face, { turns: 2, teeth: 8, strokeWidth: 3 }));

  const boxes = [
    { x: 112, w: 244, label: "ENTRADAS", text: "hash sha256", color: K.lo },
    { x: 390, w: 244, label: "CHECKPOINT", text: "meta/state.json", color: K.lo },
    { x: 668, w: 220, label: "CACHE", text: "reaproveita", color: K.face },
  ];
  boxes.forEach((b, i) => {
    p.push(`<g ${pulseAttrs(0.1 + i * 0.16, 3, 0.7)}>`);
    p.push(rect(b.x, 724, b.w, 82, { fill: K.panel2, stroke: i === 2 ? K.green : K.line, sw: i === 2 ? 1.8 : 1.5, rx: 14 }));
    p.push(T(b.x + 18, 748, b.label, { size: 11.5, fill: b.color, mono: true, weight: 700, spacing: 1 }));
    p.push(T(b.x + 18, 782, b.text, { size: i === 1 ? 16 : 17, fill: K.hi, mono: true, weight: 600 }));
    p.push(`</g>`);
  });
  p.push(`<g ${pulseAttrs(0.42, 3, 0.45)}>${checkGlyph(862, 774, K.green, 1.05)}</g>`);
  p.push(arrow(360, 765, 386, 765, { stroke: K.face, width: 2.8, dash: "5 7", speed: 68, size: 8, glow: false }));
  p.push(arrow(638, 765, 664, 765, { stroke: K.face, width: 2.8, dash: "5 7", speed: 68, size: 8, glow: false }));

  // laço de cache (repetir estágio reaproveita)
  p.push(flowPath("M778 806 V834 H242 V812", { stroke: K.green, width: 3, dash: "8 10", speed: 70 }));
  p.push(tip(242, 808, -90, K.green, 9));
  p.push(T(510, 858, "repetir um estágio → reaproveita o cache", { size: 13.5, fill: K.mid, anchor: "middle" }));
  return p;
}

// ---------------------------------------------------------------------------
// Scene 7 — Quality gate: 25 checks · score ≥ 80 · zero falhas críticas
// ---------------------------------------------------------------------------
function buildQuality({ uid }) {
  const p = [];
  // painel do medidor
  p.push(rect(88, 268, 312, 348, { fill: `url(#${uid}panel)`, stroke: K.face, sw: 2.2, rx: 22 }));
  const gx = 244;
  const gy = 384;
  const gr = 84;
  p.push(`<circle cx="${gx}" cy="${gy}" r="${gr}" fill="none" stroke="${K.line}" stroke-width="18"/>`);
  p.push(`<path d="M${gx} ${gy - gr} A${gr} ${gr} 0 1 1 164.1 358" fill="none" stroke="${K.face}" stroke-width="18" stroke-linecap="round"/>`);
  p.push(`<circle cx="${gx}" cy="${gy}" r="${gr}" fill="none" stroke="${K.amberHi}" stroke-width="3" stroke-dasharray="6 16" data-anim="flow" data-dash="6 16" data-flow="80"/>`);
  const ticks = [];
  for (let i = 0; i < 24; i += 1) {
    const a = (i * 15 * Math.PI) / 180;
    const r1 = 102;
    const r2 = i % 3 === 0 ? 110 : 106;
    ticks.push(`<path d="M${fx(gx + Math.cos(a) * r1)} ${fx(gy + Math.sin(a) * r1)} L${fx(gx + Math.cos(a) * r2)} ${fx(gy + Math.sin(a) * r2)}" stroke="${K.face}" stroke-width="${i % 3 === 0 ? 2.6 : 1.6}" stroke-linecap="round" opacity="${i % 3 === 0 ? 0.9 : 0.5}"/>`);
  }
  p.push(`<g data-anim="spin" data-cx="${gx}" data-cy="${gy}" data-turns="1.5">${ticks.join("")}</g>`);
  p.push(`<path d="M157 356 L149 353" stroke="${K.amberHi}" stroke-width="3" stroke-linecap="round"/>`);
  p.push(T(132, 350, "80", { size: 13, fill: K.amberHi, mono: true, weight: 700 }));
  p.push(T(gx, 352, "score", { size: 13, fill: K.lo, mono: true, anchor: "middle" }));
  p.push(T(gx, 396, "≥ 80", { size: 42, fill: K.hi, serif: true, weight: 700, anchor: "middle" }));
  p.push(T(gx, 424, "zero falhas", { size: 13, fill: K.mid, anchor: "middle" }));
  p.push(T(gx, 442, "críticas", { size: 13, fill: K.mid, anchor: "middle" }));
  p.push(`<g ${pulseAttrs(0.2, 2.8, 0.58)}>`);
  p.push(rect(140, 500, 208, 52, { fill: "#10241A", stroke: K.green, sw: 2.2, rx: 14 }));
  p.push(checkGlyph(172, 526, K.green, 1.15));
  p.push(T(194, 533, "APROVADO", { size: 18, fill: K.green, mono: true, weight: 700 }));
  p.push(`</g>`);
  p.push(T(gx, 588, "score ≥ 80 + zero falhas críticas", { size: 12.5, fill: K.mid, anchor: "middle" }));

  // painel dos 25 checks
  p.push(rect(420, 268, 492, 348, { fill: `url(#${uid}panel)`, stroke: K.line, sw: 1.8, rx: 22 }));
  p.push(T(446, 300, "25 CHECKS", { size: 15, fill: K.face, mono: true, weight: 700, spacing: 1.2 }));
  p.push(T(446, 322, "verificações ponderadas", { size: 13, fill: K.mid }));
  let idx = 0;
  for (let r = 0; r < 5; r += 1) {
    for (let c = 0; c < 5; c += 1) {
      const x = 450 + c * 40;
      const y = 340 + r * 40;
      p.push(`<g ${pulseAttrs((idx * 0.028).toFixed(3), 3.6, 0.58)}>`);
      p.push(rect(x, y, 30, 30, { fill: K.panel2, stroke: K.line, sw: 1.4, rx: 7 }));
      p.push(checkGlyph(x + 15, y + 15, K.green, 0.72));
      p.push(`</g>`);
      idx += 1;
    }
  }
  p.push(T(446, 566, "aprova: score ≥ 80 e nenhuma falha crítica", { size: 12.5, fill: K.mid }));
  p.push(T(666, 356, "cada check", { size: 17, fill: K.hi, weight: 650 }));
  p.push(T(666, 380, "vem das fontes", { size: 13.5, fill: K.mid }));
  p.push(rect(664, 404, 224, 92, { fill: K.panel2, stroke: K.line, sw: 1.5, rx: 12 }));
  p.push(T(682, 436, "quality.md", { size: 15, fill: K.hi, mono: true, weight: 600 }));
  p.push(T(682, 462, "meta/quality-report.json", { size: 11.5, fill: K.mid, mono: true }));
  p.push(T(682, 484, "25 PASS / 0 FAIL", { size: 12, fill: K.green, mono: true }));
  p.push(`<g ${pulseAttrs(0.14, 2.8, 0.5)}>${checkGlyph(860, 434, K.green, 1)}</g>`);
  p.push(T(666, 528, "6 dimensões · pesos somam 100", { size: 12.8, fill: K.mid }));

  // painel de dimensões e pesos
  p.push(rect(88, 640, 824, 236, { fill: `url(#${uid}panel)`, stroke: K.line, sw: 1.8, rx: 22 }));
  p.push(T(112, 674, "DIMENSÕES E PESOS", { size: 14, fill: K.face, mono: true, weight: 700, spacing: 1.2 }));
  p.push(`<g ${pulseAttrs(0.1, 2.4, 0.5)}>`);
  p.push(rect(672, 652, 228, 30, { fill: "#22161A", stroke: K.red, sw: 1.8, rx: 15 }));
  p.push(T(786, 672, "falha crítica reprova", { size: 12.5, fill: K.red, anchor: "middle" }));
  p.push(`</g>`);
  const dims = [
    { label: "Factual", weight: 30, col: 0, row: 0 },
    { label: "Clareza didática", weight: 20, col: 0, row: 1 },
    { label: "Qualidade visual", weight: 20, col: 0, row: 2 },
    { label: "Áudio", weight: 10, col: 1, row: 0 },
    { label: "Integridade dos assets", weight: 15, col: 1, row: 1 },
    { label: "Formato", weight: 5, col: 1, row: 2 },
  ];
  dims.forEach((d, i) => {
    const x = d.col === 0 ? 112 : 512;
    const right = d.col === 0 ? 462 : 872;
    const barW = right - x;
    const y = 700 + d.row * 52;
    p.push(T(x, y, d.label, { size: 14.5, fill: K.hi, weight: 500 }));
    p.push(T(right, y, String(d.weight), { size: 14, fill: K.face, mono: true, weight: 700, anchor: "end" }));
    p.push(rect(x, y + 10, barW, 8, { fill: K.line, stroke: K.line, sw: 0, rx: 4 }));
    p.push(`<rect x="${x}" y="${y + 10}" width="${fx((barW * d.weight) / 30)}" height="8" rx="4" fill="${K.face}" ${pulseAttrs((0.04 + i * 0.1).toFixed(2), 3.2, 0.58)}/>`);
  });
  p.push(T(112, 852, "pesos: 30 + 20 + 20 + 10 + 15 + 5 = 100", { size: 12.5, fill: K.lo, mono: true }));
  return p;
}

// ---------------------------------------------------------------------------
// Scene 8 — Output: videos/<id>/ com markdowns, pastas e video.mp4
// ---------------------------------------------------------------------------
function buildOutput({ uid }) {
  const p = [];
  p.push(rect(88, 268, 824, 604, { fill: `url(#${uid}panel)`, stroke: K.line, sw: 1.8, rx: 22 }));
  p.push(folderGlyph(112, 288, 26, 21, K.face, K.panel2, 1.8));
  p.push(T(148, 306, "videos/<id>/", { size: 22, fill: K.face, mono: true, weight: 700 }));
  p.push(T(888, 304, "uma pasta por vídeo", { size: 13.5, fill: K.mid, anchor: "end" }));

  // video.mp4 com rolo girando
  p.push(`<g ${pulseAttrs(0.05, 3, 0.7)}>`);
  p.push(rect(112, 336, 244, 168, { fill: K.panel2, stroke: K.face, sw: 2.4, rx: 18 }));
  const reel = [];
  reel.push(`<circle cx="166" cy="390" r="30" fill="none" stroke="${K.face}" stroke-width="3"/>`);
  for (let i = 0; i < 5; i += 1) {
    const a = (i * 72 * Math.PI) / 180;
    reel.push(`<circle cx="${fx(166 + Math.cos(a) * 17)}" cy="${fx(390 + Math.sin(a) * 17)}" r="5.2" fill="${K.panel2}" stroke="${K.face}" stroke-width="2"/>`);
  }
  reel.push(`<circle cx="166" cy="390" r="6" fill="${K.face}"/>`);
  p.push(`<g data-anim="spin" data-cx="166" data-cy="390" data-turns="2">${reel.join("")}</g>`);
  p.push(T(214, 384, "vídeo final", { size: 13, fill: K.mid }));
  p.push(T(214, 406, "MP4 + áudio", { size: 13, fill: K.mid }));
  p.push(T(134, 462, "video.mp4", { size: 20, fill: K.hi, mono: true, weight: 700 }));
  p.push(T(134, 486, "render + package", { size: 13, fill: K.mid }));
  p.push(`</g>`);

  // 6 pastas
  const folders = [
    ["sources/", "snapshots das fontes"],
    ["audio/", "voz · mix · legendas"],
    ["frames/", "previews por cena"],
    ["assets/", "svg · cad · 3D"],
    ["meta/", "estado e relatórios"],
    ["logs/", "eventos do pipeline"],
  ];
  folders.forEach(([name, sub], i) => {
    const x = i % 2 === 0 ? 384 : 656;
    const y = 336 + Math.floor(i / 2) * 88;
    p.push(`<g ${pulseAttrs(0.05 + i * 0.12, 3.4, 0.68)}>`);
    p.push(rect(x, y, 232, 74, { fill: K.panel2, stroke: K.line, sw: 1.5, rx: 14 }));
    p.push(folderGlyph(x + 14, y + 22, 26, 21, K.face, K.panel2, 1.7));
    p.push(T(x + 50, y + 32, name, { size: 16.5, fill: K.hi, mono: true, weight: 600 }));
    p.push(T(x + 50, y + 54, sub, { size: 12.5, fill: K.mid }));
    p.push(`</g>`);
  });

  // 6 markdowns
  const mdFiles = [
    ["README.md", "visão geral"],
    ["research.md", "fontes"],
    ["script.md", "roteiro"],
    ["fact-check.md", "claims"],
    ["storyboard.md", "cenas"],
    ["quality.md", "quality gate"],
  ];
  mdFiles.forEach(([name, sub], i) => {
    const x = 112 + (i % 3) * 270;
    const y = 612 + Math.floor(i / 3) * 78;
    p.push(`<g ${pulseAttrs(0.05 + i * 0.1, 3.4, 0.72)}>`);
    p.push(rect(x, y, 248, 68, { fill: K.panel2, stroke: K.line, sw: 1.4, rx: 12 }));
    p.push(docGlyph(x + 14, y + 16, 24, 32, K.mid, K.panel2, 1.5));
    p.push(T(x + 50, y + 30, name, { size: 15, fill: K.hi, mono: true, weight: 600 }));
    p.push(T(x + 50, y + 50, sub, { size: 12.5, fill: K.mid }));
    p.push(`</g>`);
  });

  // faixa animada: fontes → roteiro → áudio → quality gate → video.mp4
  const ribbon = [
    { x: 112, w: 128, label: "fontes" },
    { x: 272, w: 128, label: "roteiro" },
    { x: 432, w: 128, label: "áudio" },
    { x: 592, w: 150, label: "quality gate" },
    { x: 774, w: 100, label: "video.mp4", mono: true },
  ];
  ribbon.forEach((r, i) => {
    p.push(`<g ${pulseAttrs(0.05 + i * 0.14, 3.2, 0.62)}>`);
    p.push(rect(r.x, 792, r.w, 46, { fill: K.panel2, stroke: i === 4 ? K.green : K.line, sw: i === 4 ? 2.0 : 1.4, rx: 12 }));
    p.push(T(r.x + r.w / 2, 821, r.label, r.mono ? { size: 13, fill: K.green, mono: true, weight: 700, anchor: "middle" } : { size: 15.5, fill: K.hi, weight: 600, anchor: "middle" }));
    p.push(`</g>`);
  });
  for (let i = 0; i < ribbon.length - 1; i += 1) {
    const x1 = ribbon[i].x + ribbon[i].w + 3;
    const x2 = ribbon[i + 1].x - 3;
    p.push(arrow(x1, 815, x2, 815, { stroke: K.face, width: 2.6, dash: "5 7", speed: 70, size: 8, glow: false }));
  }
  p.push(T(112, 860, "tudo em arquivos · sem dashboard · sem banco de dados · sem Docker", { size: 12.5, fill: K.lo }));
  return p;
}

// ---------------------------------------------------------------------------
// public builder
// ---------------------------------------------------------------------------
export function buildFactorySvg({ title = "", subtitle = "", bullets = [], sceneNumber = "01", variant = "", eyebrow = "DIAGRAMA TÉCNICO" } = {}) {
  void title;
  void subtitle;
  void bullets;
  void eyebrow;
  const num = Number(String(sceneNumber).replace(/\D/g, "")) || 1;
  const uid = `fm${num}`;
  const configs = {
    hook: {
      eyebrow: "VIDEO MOTION FACTORY · A FÁBRICA EM ARQUIVOS",
      title: "A fábrica em arquivos",
      subtitle: "Sem dashboard, sem banco: você pede e o Pi orquestra o vídeo.",
      footer: "VOCÊ PEDE · PI ORQUESTRA · VIDEOS/<ID>/ · SEM DASHBOARD · SEM BANCO",
      build: buildHook,
    },
    request: {
      eyebrow: "VIDEO MOTION FACTORY · O PEDIDO",
      title: "O pedido vira parâmetros",
      subtitle: "Duração alvo, modo visual, estilo e fontes definem o pedido.",
      footer: "DURAÇÃO · MODO VISUAL · ESTILO · FONTES · PI DELEGA TUDO",
      build: buildRequest,
    },
    library: {
      eyebrow: "VIDEO MOTION FACTORY · BIBLIOTECA LOCAL",
      title: "Biblioteca local primeiro",
      subtitle: "video_search faz busca lexical nos markdowns de videos/.",
      footer: "VIDEO_SEARCH · BUSCA LEXICAL · RAG EM ARQUIVOS · SEM BANCO",
      build: buildLibrary,
    },
    create: {
      eyebrow: "VIDEO MOTION FACTORY · VIDEO_CREATE",
      title: "video_create cria a pasta",
      subtitle: "Cria videos/<slug>/ com project.json, input.json e README.md.",
      footer: "VIDEO_CREATE · PROJECT.JSON · INPUT.JSON · README.MD · INDEX.MD",
      build: buildCreate,
    },
    subagents: {
      eyebrow: "VIDEO MOTION FACTORY · SUBAGENTES EM FILA",
      title: "Subagentes em fila",
      subtitle: "Pesquisa → roteiro → fact-check → visual → áudio → QA.",
      footer: "RESEARCHER · WRITER · FACT-CHECKER · VISUAL · AUDIO · QA",
      build: buildSubagents,
    },
    pipeline: {
      eyebrow: "VIDEO MOTION FACTORY · PIPELINE DETERMINÍSTICO",
      title: "Pipeline determinístico",
      subtitle: "Estágios idempotentes por hash de entradas, com cache em meta/state.json.",
      footer: "15 ESTÁGIOS · HASH DE ENTRADAS · META/STATE.JSON · CACHE",
      build: buildPipeline,
    },
    quality: {
      eyebrow: "VIDEO MOTION FACTORY · QUALITY GATE",
      title: "Quality gate: 25 checks",
      subtitle: "25 verificações ponderadas; aprova com score ≥ 80 e zero falhas críticas.",
      footer: "25 CHECKS · SCORE ≥ 80 · ZERO FALHAS CRÍTICAS · QUALITY.MD",
      build: buildQuality,
    },
    output: {
      eyebrow: "VIDEO MOTION FACTORY · SAÍDA EM ARQUIVOS",
      title: "Tudo em arquivos",
      subtitle: "Cada vídeo é uma pasta com fontes, roteiro, áudio e quality gate.",
      footer: "MARKDOWNS · SOURCES/ · AUDIO/ · FRAMES/ · ASSETS/ · META/ · VIDEO.MP4",
      build: buildOutput,
    },
  };
  const order = ["hook", "request", "library", "create", "subagents", "pipeline", "quality", "output"];
  const key = configs[variant] ? variant : order[Math.min(Math.max(num, 1), order.length) - 1];
  const cfg = configs[key];
  const parts = shell({
    uid,
    eyebrow: cfg.eyebrow,
    title: cfg.title,
    subtitle: cfg.subtitle,
    footerLeft: cfg.footer,
    footerRight: `VIDEO MOTION FACTORY · ${String(num).padStart(2, "0")}`,
  });
  parts.push(cfg.build({ uid }));
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000" role="img" aria-label="${escapeXml(cfg.title)}">\n${parts.join("\n")}\n</svg>\n`;
}
