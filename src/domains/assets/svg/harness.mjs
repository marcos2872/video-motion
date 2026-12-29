// Bespoke technical SVG diagrams for "O que é um harness de IA e como ele funciona".
//
// Every explanatory scene animates the working of the harness through data-anim
// hooks consumed by AnimatedSvg in apps/remotion/src/components/AnimatedSvg.tsx:
//   flow  → dashed signals moving along reins / buses / cycles / feedback paths
//   pulse → sequential highlight on model, harness blocks, loop nodes, sensors, checks
//   spin  → control dial, model chip ring, orbit ring, sandbox gear, sync icon, agent gear
//
// The six variants map 1:1 to the script sections:
//   hook | definition | loop | sandbox | sensors | recap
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
  steel: "#8FA3BF",
  steelHi: "#D6E1F0",
  steelLo: "#33445C",
};

export function isHarnessTopic(topic = "") {
  return /harness/i.test(String(topic));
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
  const { stroke = K.face, width = 3, dash = "8 10", speed = 60, size = 11 } = o;
  const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  const a = (angle * Math.PI) / 180;
  const ex = x2 - Math.cos(a) * size * 0.7;
  const ey = y2 - Math.sin(a) * size * 0.7;
  return flowPath(`M${fx(x1)} ${fx(y1)} L${fx(ex)} ${fx(ey)}`, { stroke, width, dash, speed }) + tip(x2, y2, angle, stroke, size);
}

function curveArrow(x1, y1, cx, cy, x2, y2, o = {}) {
  const { stroke = K.face, width = 3, dash = "8 10", speed = 60, size = 11 } = o;
  const angle = (Math.atan2(y2 - cy, x2 - cx) * 180) / Math.PI;
  return flowPath(`M${fx(x1)} ${fx(y1)} Q${fx(cx)} ${fx(cy)} ${fx(x2)} ${fx(y2)}`, { stroke, width, dash, speed }) + tip(x2, y2, angle, stroke, size);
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
<linearGradient id="${uid}steel" x1="0.1" y1="0" x2="0.9" y2="1">
  <stop offset="0" stop-color="#9DB2CC"/><stop offset="0.38" stop-color="#5E7694"/><stop offset="0.72" stop-color="#354862"/><stop offset="1" stop-color="#1D2A3A"/>
</linearGradient>
<linearGradient id="${uid}steelDark" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="#3A4E68"/><stop offset="1" stop-color="#162130"/>
</linearGradient>
<linearGradient id="${uid}highlight" x1="0" y1="0" x2="1" y2="0">
  <stop offset="0" stop-color="#2A2114"/><stop offset="0.55" stop-color="#1A1A18"/><stop offset="1" stop-color="#12161F"/>
</linearGradient>
<linearGradient id="${uid}barAmber" x1="0" y1="0" x2="1" y2="0">
  <stop offset="0" stop-color="#C97B22"/><stop offset="1" stop-color="#FFD08A"/>
</linearGradient>
<radialGradient id="${uid}glowAmber" cx="0.5" cy="0.5" r="0.5">
  <stop offset="0" stop-color="#FFD08A" stop-opacity="0.6"/><stop offset="0.5" stop-color="#FFB454" stop-opacity="0.28"/><stop offset="1" stop-color="#FFB454" stop-opacity="0"/>
</radialGradient>
<radialGradient id="${uid}glowBlue" cx="0.5" cy="0.5" r="0.5">
  <stop offset="0" stop-color="#B3D2FF" stop-opacity="0.55"/><stop offset="0.5" stop-color="#7FB2FF" stop-opacity="0.25"/><stop offset="1" stop-color="#7FB2FF" stop-opacity="0"/>
</radialGradient>
<radialGradient id="${uid}glowGreen" cx="0.5" cy="0.5" r="0.5">
  <stop offset="0" stop-color="#CFF5D5" stop-opacity="0.55"/><stop offset="0.5" stop-color="#9BE0A8" stop-opacity="0.25"/><stop offset="1" stop-color="#9BE0A8" stop-opacity="0"/>
</radialGradient>
<radialGradient id="${uid}glowCyan" cx="0.5" cy="0.5" r="0.5">
  <stop offset="0" stop-color="#D2F6FC" stop-opacity="0.5"/><stop offset="0.5" stop-color="#7FD8E8" stop-opacity="0.22"/><stop offset="1" stop-color="#7FD8E8" stop-opacity="0"/>
</radialGradient>
</defs>`;
}

function shell({ uid, eyebrow, title, subtitle = "", footerLeft = "", footerRight = "HARNESS DE IA" }) {
  const parts = [defs(uid)];
  parts.push(`<rect width="1000" height="1000" fill="${K.page}"/>`);
  for (let x = 100; x <= 900; x += 100) {
    parts.push(`<path d="M${x} 260 V900" stroke="${K.line}" stroke-width="1" opacity="0.24"/>`);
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

// small icon helpers -------------------------------------------------------
function checkGlyph(cx, cy, color, s = 1) {
  return `<path d="M${fx(cx - 6 * s)} ${fx(cy)} L${fx(cx - 2 * s)} ${fx(cy + 4 * s)} L${fx(cx + 7 * s)} ${fx(cy - 5 * s)}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
}

function lockGlyph(cx, cy, color, s = 1) {
  return [
    `<rect x="${fx(cx - 7 * s)}" y="${fx(cy - 2 * s)}" width="${fx(14 * s)}" height="${fx(11 * s)}" rx="2.5" fill="none" stroke="${color}" stroke-width="2"/>`,
    `<path d="M${fx(cx - 4 * s)} ${fx(cy - 2 * s)} V${fx(cy - 6 * s)} A${fx(4 * s)} ${fx(4 * s)} 0 0 1 ${fx(cx + 4 * s)} ${fx(cy - 6 * s)} V${fx(cy - 2 * s)}" fill="none" stroke="${color}" stroke-width="2"/>`,
  ].join("");
}

function personGlyph(cx, cy, color, s = 1) {
  return [
    `<circle cx="${fx(cx)}" cy="${fx(cy - 4 * s)}" r="${fx(4 * s)}" fill="none" stroke="${color}" stroke-width="2"/>`,
    `<path d="M${fx(cx - 8 * s)} ${fx(cy + 8 * s)} C${fx(cx - 7 * s)} ${fx(cy + 1 * s)} ${fx(cx + 7 * s)} ${fx(cy + 1 * s)} ${fx(cx + 8 * s)} ${fx(cy + 8 * s)}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round"/>`,
  ].join("");
}

function gear(cx, cy, r, color, { turns = 2, teeth = 10, strokeWidth = 4 } = {}) {
  const parts = [];
  for (let i = 0; i < teeth; i += 1) {
    const a = (i * 360) / teeth;
    parts.push(`<rect x="${fx(cx - 4)}" y="${fx(cy - r - 8)}" width="8" height="12" rx="2" fill="${color}" transform="rotate(${a} ${fx(cx)} ${fx(cy)})"/>`);
  }
  parts.push(`<circle cx="${fx(cx)}" cy="${fx(cy)}" r="${fx(r)}" fill="none" stroke="${color}" stroke-width="${strokeWidth}"/>`);
  parts.push(`<circle cx="${fx(cx)}" cy="${fx(cy)}" r="${fx(r * 0.45)}" fill="none" stroke="${color}" stroke-width="${strokeWidth - 1}"/>`);
  parts.push(`<circle cx="${fx(cx)}" cy="${fx(cy)}" r="${fx(5)}" fill="${color}"/>`);
  return `<g data-anim="spin" data-cx="${fx(cx)}" data-cy="${fx(cy)}" data-turns="${turns}">${parts.join("")}</g>`;
}

// ---------------------------------------------------------------------------
// Scene 1 — Hook: horse (model) guided by reins (harness)
// ---------------------------------------------------------------------------
function buildHook({ uid }) {
  const parts = [];
  // harness control block
  parts.push(rect(88, 336, 210, 300, { fill: `url(#${uid}panel)`, stroke: K.face, sw: 2.4, rx: 22 }));
  parts.push(T(193, 374, "HARNESS", { size: 22, fill: K.face, mono: true, weight: 700, anchor: "middle", spacing: 1.6 }));
  parts.push(T(193, 398, "as rédeas", { size: 15, fill: K.mid, anchor: "middle" }));
  // spinning control dial
  const dial = [];
  for (let i = 0; i < 12; i += 1) {
    const a = (i * 30 * Math.PI) / 180;
    const x1 = 193 + Math.cos(a) * 34;
    const y1 = 472 + Math.sin(a) * 34;
    const x2 = 193 + Math.cos(a) * 44;
    const y2 = 472 + Math.sin(a) * 44;
    dial.push(`<path d="M${fx(x1)} ${fx(y1)} L${fx(x2)} ${fx(y2)}" stroke="${K.face}" stroke-width="${i % 3 === 0 ? 3 : 1.6}" stroke-linecap="round" opacity="${i % 3 === 0 ? 0.95 : 0.55}"/>`);
  }
  dial.push(`<path d="M193 430 A42 42 0 0 1 230 458" fill="none" stroke="${K.amberHi}" stroke-width="5" stroke-linecap="round"/>`);
  parts.push(`<circle cx="193" cy="472" r="52" fill="${K.deeper}" stroke="${K.line}" stroke-width="2"/>`);
  parts.push(`<g data-anim="spin" data-cx="193" data-cy="472" data-turns="2">${dial.join("")}</g>`);
  parts.push(`<circle cx="193" cy="472" r="17" fill="${K.panel2}" stroke="${K.face}" stroke-width="2.4"/>`);
  parts.push(`<circle cx="193" cy="472" r="6" fill="${K.face}" ${pulseAttrs(0.1, 3, 0.35)}/>`);
  // status dots + label
  [168, 193, 218].forEach((x, i) => {
    parts.push(`<circle cx="${x}" cy="566" r="5" fill="${K.face}" ${pulseAttrs(0.1 * i, 2.8, 0.3)}/>`);
  });
  parts.push(T(193, 602, "conduz o modelo", { size: 14, fill: K.mid, anchor: "middle" }));

  // horse ground + glow
  parts.push(`<path d="M352 744 H912" stroke="${K.line}" stroke-width="2" stroke-dasharray="10 10" opacity="0.7"/>`);
  parts.push(`<ellipse cx="704" cy="748" rx="192" ry="14" fill="#05080D" opacity="0.85"/>`);
  parts.push(`<g ${pulseAttrs(0.12, 3.2, 0.35)}><ellipse cx="690" cy="548" rx="228" ry="158" fill="url(#${uid}glowBlue)"/></g>`);

  // horse legs (behind body)
  const leg = (x, topY, bottomX, bottomY, w, fill) => `<path d="M${x} ${topY} L${bottomX - w / 2} ${bottomY} L${bottomX + w / 2} ${bottomY} L${x + 22} ${topY} Z" fill="${fill}" stroke="#0A1018" stroke-width="1.6"/>`;
  parts.push(`<g ${pulseAttrs(0.08, 3.2, 0.74)}>`);
  parts.push(leg(586, 640, 570, 730, 22, `url(#${uid}steelDark)`));
  parts.push(leg(632, 644, 640, 730, 22, `url(#${uid}steelDark)`));
  parts.push(leg(784, 644, 776, 730, 24, `url(#${uid}steelDark)`));
  parts.push(leg(832, 640, 846, 730, 24, `url(#${uid}steelDark)`));
  // hooves
  [[570, 730], [640, 730], [776, 730], [846, 730]].forEach(([hx, hy]) => {
    parts.push(`<rect x="${fx(hx - 16)}" y="${hy - 4}" width="32" height="14" rx="5" fill="#141E2C" stroke="#0A1018" stroke-width="1.4"/>`);
  });
  // tail
  parts.push(`<path d="M868 500 C902 520 914 574 900 620 C892 646 876 664 858 674 C880 636 884 600 878 566 C874 538 864 518 852 504 Z" fill="#22324A" stroke="${K.steelLo}" stroke-width="2"/>`);
  // body
  parts.push(`<path d="M560 524 C560 480 594 452 646 450 L790 450 C842 450 874 482 874 536 L874 588 C874 630 844 656 802 656 L642 656 C596 656 560 628 560 586 Z" fill="url(#${uid}steel)" stroke="#B7C8DD" stroke-width="2.4"/>`);
  // neck
  parts.push(`<path d="M604 462 C584 414 548 372 500 350 L522 322 C578 346 626 400 656 452 Z" fill="url(#${uid}steel)" stroke="#B7C8DD" stroke-width="2.4"/>`);
  // mane
  parts.push(`<path d="M532 316 C578 342 624 392 656 446 L668 436 C634 382 590 332 546 304 Z" fill="#22324A" stroke="none"/>`);
  // head + ear
  parts.push(`<path d="M444 318 C480 306 516 328 522 366 L528 400 C530 418 514 432 494 432 L430 432 C404 432 386 414 392 392 L402 352 C410 332 424 322 444 318 Z" fill="url(#${uid}steel)" stroke="#B7C8DD" stroke-width="2.4"/>`);
  parts.push(`<path d="M466 322 L474 288 L496 312 Z" fill="url(#${uid}steelDark)" stroke="#B7C8DD" stroke-width="2"/>`);
  // eye + nostril
  parts.push(`<circle cx="456" cy="356" r="5" fill="#0B0F17"/>`);
  parts.push(`<circle cx="454" cy="354" r="1.7" fill="${K.hi}"/>`);
  parts.push(`<circle cx="404" cy="404" r="3.4" fill="#0E141E"/>`);
  parts.push(`</g>`);

  // bridle + girth strap (harness on the model)
  parts.push(`<path d="M430 382 C452 392 466 406 472 428" fill="none" stroke="${K.face}" stroke-width="5" stroke-linecap="round"/>`);
  parts.push(`<path d="M394 390 C420 400 452 400 482 386" fill="none" stroke="${K.face}" stroke-width="5" stroke-linecap="round"/>`);
  parts.push(`<path d="M700 452 C709 520 709 590 700 654" fill="none" stroke="${K.face}" stroke-width="7" opacity="0.9"/>`);
  parts.push(`<circle cx="704" cy="562" r="10" fill="${K.face}" stroke="${K.deeper}" stroke-width="2.4"/>`);
  // model badge on horse flank
  parts.push(rect(636, 588, 148, 42, { fill: "#0B111A", stroke: K.blue, sw: 1.8, rx: 12, opacity: 0.94 }));
  parts.push(T(710, 616, "MODELO", { size: 18, fill: K.blue, mono: true, weight: 700, anchor: "middle", spacing: 1.4 }));

  // reins (flow harness -> bridle)
  parts.push(flowPath("M298 430 C332 410 382 390 426 384", { stroke: K.face, width: 4.2, dash: "10 12", speed: 66 }));
  parts.push(tip(430, 383, -7, K.face, 10));
  parts.push(flowPath("M298 472 C342 458 388 434 434 416", { stroke: K.face, width: 4.2, dash: "10 12", speed: 62 }));
  parts.push(tip(438, 414, -19, K.face, 10));
  parts.push(`<circle cx="430" cy="383" r="5.5" fill="${K.face}" stroke="${K.deeper}" stroke-width="1.8"/>`);
  parts.push(`<circle cx="438" cy="414" r="5.5" fill="${K.face}" stroke="${K.deeper}" stroke-width="1.8"/>`);

  // bottom relation strip
  parts.push(rect(88, 766, 824, 112, { fill: `url(#${uid}panel)`, stroke: K.line, sw: 1.6, rx: 20 }));
  parts.push(`<g ${pulseAttrs(0, 3, 0.72)}>`);
  parts.push(T(120, 808, "MODELO", { size: 19, fill: K.blue, mono: true, weight: 700, spacing: 1.4 }));
  parts.push(T(120, 840, "o cavalo", { size: 23, fill: K.hi, weight: 600 }));
  parts.push(`</g>`);
  parts.push(`<g ${pulseAttrs(0.25, 3, 0.72)}>`);
  parts.push(T(640, 808, "HARNESS", { size: 19, fill: K.face, mono: true, weight: 700, spacing: 1.4 }));
  parts.push(T(640, 840, "as rédeas", { size: 23, fill: K.hi, weight: 600 }));
  parts.push(`</g>`);
  parts.push(T(450, 800, "conduz", { size: 13.5, fill: K.mid, anchor: "middle" }));
  parts.push(arrow(310, 828, 600, 828, { stroke: K.face, width: 3.4, dash: "10 12", speed: 70, size: 12 }));
  return parts;
}

// ---------------------------------------------------------------------------
// Scene 2 — Definition: Agente = Modelo + Harness (ferramentas/memória/permissões)
// ---------------------------------------------------------------------------
function buildDefinition({ uid }) {
  const parts = [];
  // AGENTE block (left, result)
  parts.push(rect(88, 300, 248, 500, { fill: `url(#${uid}panel)`, stroke: K.face, sw: 2.4, rx: 24 }));
  parts.push(T(212, 346, "AGENTE", { size: 24, fill: K.face, mono: true, weight: 700, anchor: "middle", spacing: 2 }));
  parts.push(T(212, 372, "o produto", { size: 15, fill: K.mid, anchor: "middle" }));
  // spinning dashed ring around venn
  parts.push(`<g data-anim="spin" data-cx="212" data-cy="520" data-turns="1">`);
  parts.push(`<circle cx="212" cy="520" r="100" fill="none" stroke="${K.face}" stroke-width="2" stroke-dasharray="6 12" opacity="0.55"/>`);
  parts.push(`</g>`);
  // venn: modelo (blue) + harness (amber)
  parts.push(`<g ${pulseAttrs(0.08, 3, 0.58)}>`);
  parts.push(`<circle cx="182" cy="520" r="70" fill="${K.blue}" fill-opacity="0.14" stroke="${K.blue}" stroke-width="2.4"/>`);
  parts.push(`</g>`);
  parts.push(`<g ${pulseAttrs(0.32, 3, 0.58)}>`);
  parts.push(`<circle cx="242" cy="520" r="70" fill="${K.face}" fill-opacity="0.14" stroke="${K.face}" stroke-width="2.4"/>`);
  parts.push(`</g>`);
  parts.push(`<circle cx="212" cy="520" r="7" fill="${K.hi}" ${pulseAttrs(0.2, 2.6, 0.3)}/>`);
  // legend
  parts.push(`<circle cx="132" cy="656" r="6" fill="${K.blue}"/>`);
  parts.push(T(146, 661, "modelo", { size: 14, fill: K.mid }));
  parts.push(`<circle cx="240" cy="656" r="6" fill="${K.face}"/>`);
  parts.push(T(254, 661, "harness", { size: 14, fill: K.mid }));
  // equation caption in block
  parts.push(T(212, 718, "modelo + harness", { size: 20, fill: K.hi, mono: true, weight: 700, anchor: "middle" }));
  parts.push(T(212, 748, "viram agente", { size: 15, fill: K.mid, anchor: "middle" }));
  [176, 212, 248].forEach((x, i) => {
    parts.push(`<circle cx="${x}" cy="774" r="4.5" fill="${K.face}" ${pulseAttrs(0.1 * i, 2.8, 0.28)}/>`);
  });

  // "=" sign in the gap
  parts.push(T(378, 536, "=", { size: 46, fill: K.hi, mono: true, weight: 700, anchor: "middle" }));

  // MODELO block (top right)
  parts.push(`<g ${pulseAttrs(0, 3.2, 0.72)}>`);
  parts.push(rect(420, 300, 492, 130, { fill: `url(#${uid}panel)`, stroke: K.blue, sw: 2.2, rx: 22 }));
  parts.push(T(444, 346, "MODELO", { size: 22, fill: K.blue, mono: true, weight: 700, spacing: 1.6 }));
  parts.push(T(444, 376, "só devolve texto — não roda comandos", { size: 15, fill: K.mid }));
  // terminal mini window
  parts.push(rect(790, 324, 96, 82, { fill: K.panel2, stroke: K.line, sw: 1.6, rx: 12 }));
  parts.push(`<circle cx="806" cy="340" r="3.2" fill="${K.red}"/><circle cx="818" cy="340" r="3.2" fill="${K.face}"/><circle cx="830" cy="340" r="3.2" fill="${K.green}"/>`);
  parts.push(T(802, 370, "› texto", { size: 13, fill: K.blue, mono: true }));
  parts.push(T(802, 392, "› texto", { size: 13, fill: K.mid, mono: true, opacity: 0.8 }));
  parts.push(`<rect x="830" y="402" width="16" height="4" rx="1.5" fill="${K.blue}" ${pulseAttrs(0.1, 2.2, 0.2)}/>`);
  parts.push(`</g>`);
  // model -> agent flow arrow
  parts.push(arrow(416, 365, 344, 365, { stroke: K.blue, width: 3.2, dash: "8 10", speed: 66, size: 11 }));

  // "+" between model and harness
  parts.push(T(666, 460, "+", { size: 38, fill: K.face, mono: true, weight: 700, anchor: "middle" }));

  // HARNESS block (bottom right)
  parts.push(rect(420, 476, 492, 324, { fill: `url(#${uid}panel)`, stroke: K.face, sw: 2.4, rx: 22 }));
  parts.push(T(444, 516, "HARNESS", { size: 22, fill: K.face, mono: true, weight: 700, spacing: 1.6 }));
  parts.push(T(444, 542, "infraestrutura em volta do modelo", { size: 15, fill: K.mid }));
  const rows = [
    { y: 556, title: "FERRAMENTAS", sub: "executa ações no mundo" },
    { y: 636, title: "MEMÓRIA", sub: "guarda o contexto" },
    { y: 716, title: "PERMISSÕES", sub: "define o que pode rodar" },
  ];
  rows.forEach((row, i) => {
    const cy = row.y + 36;
    parts.push(`<g ${pulseAttrs(0.06 + i * 0.24, 3, 0.62)}>`);
    parts.push(rect(440, row.y, 452, 72, { fill: K.panel2, stroke: K.line, sw: 1.5, rx: 14 }));
    parts.push(`<rect x="440" y="${row.y + 14}" width="4.5" height="44" rx="2" fill="${K.face}"/>`);
    parts.push(`<circle cx="474" cy="${cy}" r="17" fill="#1A2230" stroke="${K.face}" stroke-width="1.8"/>`);
    if (i === 0) {
      parts.push(T(474, cy + 6, "›_", { size: 15, fill: K.face, mono: true, weight: 700, anchor: "middle" }));
    } else if (i === 1) {
      parts.push(`<rect x="465" y="${cy - 8}" width="18" height="15" rx="3" fill="none" stroke="${K.face}" stroke-width="2"/>`);
      parts.push(`<path d="M469 ${cy - 8} V${cy - 12} M479 ${cy - 8} V${cy - 12} M465 ${cy} H462 M483 ${cy} H486" stroke="${K.face}" stroke-width="1.8" stroke-linecap="round"/>`);
    } else {
      parts.push(lockGlyph(474, cy + 1, K.face, 1));
    }
    parts.push(T(504, row.y + 32, row.title, { size: 18, fill: K.hi, weight: 600, spacing: 0.6 }));
    parts.push(T(504, row.y + 54, row.sub, { size: 13.5, fill: K.mid }));
    parts.push(`</g>`);
  });
  // harness -> agent flow arrow
  parts.push(arrow(416, 640, 344, 640, { stroke: K.face, width: 3.2, dash: "8 10", speed: 64, size: 11 }));

  // bottom note
  parts.push(T(500, 866, "O modelo pensa em texto; o harness transforma texto em ação.", { size: 16.5, fill: K.mid, anchor: "middle" }));
  return parts;
}

// ---------------------------------------------------------------------------
// Scene 3 — Loop: Contexto -> Modelo -> Ação/Ferramenta -> Validação/Execução -> Observação
// ---------------------------------------------------------------------------
function buildLoop({ uid }) {
  const parts = [];
  const cx = 500;
  const cy = 600;
  // continuous track + orbits
  parts.push(`<ellipse cx="${cx}" cy="${cy}" rx="236" ry="140" fill="none" stroke="${K.face}" stroke-width="6" opacity="0.1"/>`);
  parts.push(`<ellipse cx="${cx}" cy="${cy}" rx="236" ry="140" fill="none" stroke="${K.face}" stroke-width="2.8" stroke-linecap="round" data-anim="flow" data-dash="10 16" data-flow="72" opacity="0.9"/>`);
  // spinning orbit ring
  parts.push(`<g data-anim="spin" data-cx="${cx}" data-cy="${cy}" data-turns="1">`);
  parts.push(`<circle cx="${cx}" cy="${cy}" r="92" fill="none" stroke="${K.face}" stroke-width="2" stroke-dasharray="8 12" opacity="0.55"/>`);
  parts.push(`</g>`);
  // center hub
  parts.push(`<g ${pulseAttrs(0.15, 3, 0.62)}>`);
  parts.push(`<circle cx="${cx}" cy="${cy}" r="60" fill="url(#${uid}glowAmber)" opacity="0.5"/>`);
  parts.push(`</g>`);
  parts.push(rect(442, 546, 116, 108, { fill: K.panel, stroke: K.face, sw: 2, rx: 54 }));
  parts.push(T(cx, 594, "HARNESS", { size: 16, fill: K.face, mono: true, weight: 700, anchor: "middle", spacing: 1.2 }));
  parts.push(T(cx, 618, "loop", { size: 14, fill: K.mid, anchor: "middle" }));

  // nodes
  const nodes = [
    { id: "contexto", label: "Contexto", sub: "prompt + histórico", cx: 215, cy: 537, color: K.face, delay: 0.0 },
    { id: "modelo", label: "Modelo", sub: "decide a ação", cx: 500, cy: 395, color: K.blue, delay: 0.2 },
    { id: "acao", label: "Ação/Ferramenta", sub: "pede ao harness", cx: 785, cy: 537, color: K.violet, delay: 0.4, size: 17 },
    { id: "validacao", label: "Validação/Execução", sub: "checa e executa", cx: 676, cy: 763, color: K.face, delay: 0.6, size: 14.5 },
    { id: "observacao", label: "Observação", sub: "lê a saída", cx: 324, cy: 763, color: K.green, delay: 0.8 },
  ];
  nodes.forEach((node) => {
    const w = 200;
    const h = 86;
    const x = node.cx - w / 2;
    const y = node.cy - h / 2;
    parts.push(`<g ${pulseAttrs(node.delay, 3.2, 0.58)}>`);
    parts.push(rect(x, y, w, h, { fill: K.panel2, stroke: node.color, sw: 2.2, rx: 18 }));
    parts.push(`<circle cx="${x + 18}" cy="${y + 18}" r="5" fill="${node.color}"/>`);
    parts.push(T(node.cx, node.cy + 2, node.label, { size: node.size || 20, fill: K.hi, weight: 600, anchor: "middle" }));
    parts.push(T(node.cx, node.cy + 27, node.sub, { size: 13.5, fill: K.mid, anchor: "middle" }));
    parts.push(`</g>`);
  });

  // cycle arrows (clockwise sequence)
  // Contexto -> Modelo
  parts.push(curveArrow(298, 492, 336, 448, 396, 428, { stroke: K.face, width: 3.2, dash: "8 10", speed: 70, size: 11 }));
  // Modelo -> Ação/Ferramenta
  parts.push(curveArrow(602, 414, 660, 432, 712, 490, { stroke: K.blue, width: 3.2, dash: "8 10", speed: 70, size: 11 }));
  // Ação/Ferramenta -> Validação/Execução
  parts.push(curveArrow(748, 584, 746, 650, 724, 714, { stroke: K.violet, width: 3.2, dash: "8 10", speed: 70, size: 11 }));
  // Validação/Execução -> Observação
  parts.push(arrow(572, 766, 430, 766, { stroke: K.face, width: 3.2, dash: "8 10", speed: 70, size: 11 }));
  // Observação -> Contexto (repete)
  parts.push(curveArrow(274, 716, 250, 660, 252, 586, { stroke: K.green, width: 3.2, dash: "8 10", speed: 64, size: 11 }));
  parts.push(T(296, 652, "repete", { size: 13, fill: K.green, mono: true, weight: 700 }));

  // bottom caption
  parts.push(T(500, 866, "O harness fecha o ciclo: envia contexto, executa a ação e devolve a saída.", { size: 16.5, fill: K.mid, anchor: "middle" }));
  return parts;
}

// ---------------------------------------------------------------------------
// Scene 4 — Sandbox & permissions: model proposes, environment controls
// ---------------------------------------------------------------------------
function buildSandbox({ uid }) {
  const parts = [];
  // MODELO block
  parts.push(`<g ${pulseAttrs(0, 3.2, 0.74)}>`);
  parts.push(rect(88, 350, 180, 290, { fill: `url(#${uid}panel)`, stroke: K.blue, sw: 2.2, rx: 20 }));
  parts.push(T(178, 386, "MODELO", { size: 19, fill: K.blue, mono: true, weight: 700, anchor: "middle", spacing: 1.4 }));
  parts.push(T(178, 412, "propõe", { size: 18, fill: K.hi, weight: 600, anchor: "middle" }));
  // terminal window
  parts.push(rect(106, 438, 144, 112, { fill: K.panel2, stroke: K.line, sw: 1.6, rx: 12 }));
  parts.push(`<circle cx="120" cy="454" r="3" fill="${K.red}"/><circle cx="131" cy="454" r="3" fill="${K.face}"/><circle cx="142" cy="454" r="3" fill="${K.green}"/>`);
  parts.push(T(118, 488, "› rodar", { size: 14, fill: K.blue, mono: true, weight: 700 }));
  parts.push(T(118, 512, "comando", { size: 13.5, fill: K.mid, mono: true }));
  parts.push(`<rect x="118" y="524" width="46" height="4" rx="1.5" fill="${K.blue}" ${pulseAttrs(0.15, 2.2, 0.25)}/>`);
  parts.push(T(178, 592, "só texto", { size: 14, fill: K.mid, anchor: "middle" }));
  parts.push(T(178, 616, "até pedir ação", { size: 12.5, fill: K.lo, anchor: "middle" }));
  parts.push(`</g>`);

  // model -> gate arrow + label
  parts.push(T(302, 470, "comando", { size: 11, fill: K.mid, mono: true, anchor: "middle" }));
  parts.push(arrow(272, 488, 324, 488, { stroke: K.blue, width: 3.2, dash: "8 10", speed: 70, size: 10 }));

  // GATE card
  parts.push(rect(328, 316, 224, 356, { fill: `url(#${uid}panel)`, stroke: K.face, sw: 2.4, rx: 22 }));
  parts.push(T(440, 352, "PORTÃO", { size: 20, fill: K.face, mono: true, weight: 700, anchor: "middle", spacing: 1.4 }));
  parts.push(T(440, 376, "valida antes de rodar", { size: 13, fill: K.mid, anchor: "middle" }));
  // vertical validation flow on the left inner rail
  parts.push(flowPath("M342 400 V644", { stroke: K.face, width: 2.2, dash: "6 10", speed: 44, opacity: 0.8 }));
  const gateRows = [
    { y: 398, title: "Argumentos", sub: "válidos?" },
    { y: 484, title: "Permissões", sub: "permitido?" },
    { y: 570, title: "Aprovação", sub: "humana" },
  ];
  gateRows.forEach((row, i) => {
    const cy = row.y + 37;
    parts.push(`<g ${pulseAttrs(i * 0.25, 3, 0.58)}>`);
    parts.push(rect(350, row.y, 188, 74, { fill: K.panel2, stroke: K.line, sw: 1.5, rx: 14 }));
    parts.push(`<circle cx="378" cy="${cy}" r="15" fill="#1A2230" stroke="${i === 0 ? K.green : K.face}" stroke-width="1.6"/>`);
    if (i === 0) parts.push(checkGlyph(378, cy - 1, K.green, 0.9));
    else if (i === 1) parts.push(lockGlyph(378, cy, K.face, 0.85));
    else parts.push(personGlyph(378, cy + 1, K.face, 1));
    parts.push(T(402, row.y + 33, row.title, { size: 17, fill: K.hi, weight: 600 }));
    parts.push(T(402, row.y + 54, row.sub, { size: 12.5, fill: K.mid }));
    parts.push(`</g>`);
  });

  // gate -> sandbox arrow
  parts.push(arrow(556, 488, 600, 488, { stroke: K.face, width: 3.2, dash: "8 10", speed: 68, size: 10 }));

  // SANDBOX container
  parts.push(`<g ${pulseAttrs(0.05, 2.8, 0.58)}>`);
  parts.push(rect(604, 316, 308, 356, { fill: "#0B1620", stroke: K.cyan, sw: 2.2, rx: 26, dash: "12 9", opacity: 0.95 }));
  parts.push(`</g>`);
  parts.push(rect(620, 338, 276, 314, { fill: `url(#${uid}panel)`, stroke: K.line, sw: 1.6, rx: 18 }));
  parts.push(T(758, 372, "SANDBOX", { size: 20, fill: K.cyan, mono: true, weight: 700, anchor: "middle", spacing: 1.4 }));
  parts.push(T(758, 396, "descartável", { size: 14, fill: K.face, anchor: "middle" }));
  // execution chamber
  parts.push(rect(640, 416, 236, 140, { fill: K.panel2, stroke: K.line, sw: 1.5, rx: 14 }));
  parts.push(`<g ${pulseAttrs(0.1, 3, 0.35)}><circle cx="758" cy="474" r="62" fill="url(#${uid}glowCyan)"/></g>`);
  parts.push(gear(758, 474, 36, K.cyan, { turns: 2, teeth: 10, strokeWidth: 4 }));
  parts.push(T(758, 540, "executando comando", { size: 12.5, fill: K.mid, anchor: "middle" }));
  // disposal row
  parts.push(`<g ${pulseAttrs(0.2, 2.4, 0.5)}>`);
  parts.push(`<g data-anim="spin" data-cx="664" data-cy="608" data-turns="1">`);
  parts.push(`<path d="M650 604 A15 15 0 0 1 678 604" fill="none" stroke="${K.green}" stroke-width="2.6" stroke-linecap="round"/>`);
  parts.push(`<path d="M674 600 L679 605 L672 608" fill="none" stroke="${K.green}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`);
  parts.push(`</g>`);
  parts.push(T(692, 602, "apaga ao fim", { size: 16, fill: K.hi, weight: 600 }));
  parts.push(T(692, 624, "nada persiste", { size: 12.5, fill: K.mid }));
  parts.push(`</g>`);

  // bottom quote panel
  parts.push(rect(88, 710, 824, 146, { fill: `url(#${uid}panel)`, stroke: K.line, sw: 1.8, rx: 22 }));
  parts.push(T(120, 750, "MODELO", { size: 19, fill: K.blue, mono: true, weight: 700, spacing: 1.4 }));
  parts.push(T(120, 786, "propõe", { size: 27, fill: K.hi, weight: 650 }));
  parts.push(T(120, 816, "pede a ação", { size: 14, fill: K.mid }));
  parts.push(T(420, 758, "passa pelo portão", { size: 13, fill: K.mid, anchor: "middle" }));
  parts.push(arrow(300, 786, 540, 786, { stroke: K.face, width: 4, dash: "10 12", speed: 64, size: 13 }));
  parts.push(`<g ${pulseAttrs(0.2, 3, 0.7)}>`);
  parts.push(T(580, 750, "AMBIENTE", { size: 19, fill: K.face, mono: true, weight: 700, spacing: 1.4 }));
  parts.push(T(580, 786, "controla", { size: 27, fill: K.hi, weight: 650 }));
  parts.push(T(580, 816, "valida, isola, aprova", { size: 14, fill: K.mid }));
  parts.push(`</g>`);
  return parts;
}

// ---------------------------------------------------------------------------
// Scene 5 — Sensors & evals: tests/linter/typecheck feedback + evaluate harness+model
// ---------------------------------------------------------------------------
function buildSensors({ uid }) {
  const parts = [];
  // section label
  parts.push(T(580, 306, "SENSORES", { size: 17, fill: K.face, mono: true, weight: 700, spacing: 1.5 }));
  parts.push(`<circle cx="568" cy="300" r="4" fill="${K.face}" ${pulseAttrs(0.1, 2.8, 0.3)}/>`);

  // ACTION node
  parts.push(`<g ${pulseAttrs(0, 3.2, 0.72)}>`);
  parts.push(rect(88, 420, 232, 180, { fill: `url(#${uid}panel)`, stroke: K.violet, sw: 2.2, rx: 22 }));
  parts.push(T(204, 456, "AÇÃO", { size: 21, fill: K.violet, mono: true, weight: 700, anchor: "middle", spacing: 1.6 }));
  parts.push(T(204, 480, "o agente age", { size: 14, fill: K.mid, anchor: "middle" }));
  parts.push(rect(132, 500, 144, 76, { fill: K.panel2, stroke: K.line, sw: 1.5, rx: 12 }));
  parts.push(T(146, 530, "› rodar testes", { size: 13, fill: K.hi, mono: true }));
  parts.push(T(146, 552, "› editar arquivo", { size: 13, fill: K.mid, mono: true }));
  parts.push(`<rect x="146" y="560" width="34" height="3.5" rx="1.5" fill="${K.violet}" ${pulseAttrs(0.15, 2.2, 0.25)}/>`);
  parts.push(`</g>`);

  // sensor cards
  const sensors = [
    { y: 322, title: "Testes", sub: "passou ou falhou", color: K.green, delay: 0.0, icon: "check" },
    { y: 424, title: "Linter", sub: "estilo e erros", color: K.face, delay: 0.27, icon: "lint" },
    { y: 526, title: "Typecheck", sub: "tipos estáticos", color: K.blue, delay: 0.54, icon: "type" },
  ];
  sensors.forEach((s) => {
    const cy = s.y + 45;
    parts.push(`<g ${pulseAttrs(s.delay, 3, 0.55)}>`);
    parts.push(rect(580, s.y, 332, 90, { fill: K.panel2, stroke: s.color, sw: 2, rx: 18 }));
    parts.push(`<circle cx="614" cy="${cy}" r="20" fill="#141D2A" stroke="${s.color}" stroke-width="1.8"/>`);
    if (s.icon === "check") parts.push(checkGlyph(614, cy - 1, s.color, 1.1));
    else if (s.icon === "lint") {
      parts.push(`<path d="M606 ${cy - 6} H622 M606 ${cy} H618 M606 ${cy + 6} H621" stroke="${s.color}" stroke-width="2.4" stroke-linecap="round"/>`);
    } else {
      parts.push(T(614, cy + 7, "T", { size: 21, fill: s.color, mono: true, weight: 700, anchor: "middle" }));
    }
    parts.push(T(648, cy - 2, s.title, { size: 20, fill: K.hi, weight: 600 }));
    parts.push(T(648, cy + 22, s.sub, { size: 13.5, fill: K.mid }));
    parts.push(`</g>`);
  });

  // action -> sensor bus
  parts.push(flowPath("M322 510 C356 510 390 510 420 510", { stroke: K.face, width: 3, dash: "8 10", speed: 68 }));
  parts.push(flowPath("M420 366 V571", { stroke: K.face, width: 2.6, dash: "7 10", speed: 46, opacity: 0.85 }));
  parts.push(`<circle cx="420" cy="510" r="6" fill="${K.face}" ${pulseAttrs(0.15, 2.6, 0.3)}/>`);
  parts.push(arrow(420, 367, 576, 367, { stroke: K.green, width: 3, dash: "8 10", speed: 66, size: 10 }));
  parts.push(arrow(420, 469, 576, 469, { stroke: K.face, width: 3, dash: "8 10", speed: 66, size: 10 }));
  parts.push(arrow(420, 571, 576, 571, { stroke: K.blue, width: 3, dash: "8 10", speed: 66, size: 10 }));

  // feedback loop: typecheck bottom -> bottom rail -> action bottom
  parts.push(flowPath("M746 620 V662 Q746 690 718 690 H232 Q204 690 204 662 V608", { stroke: K.green, width: 3.2, dash: "10 12", speed: 66 }));
  parts.push(tip(204, 604, -90, K.green, 11));
  // feedback pill
  parts.push(rect(352, 666, 248, 48, { fill: "#0E1C17", stroke: K.green, sw: 1.8, rx: 24 }));
  parts.push(`<g data-anim="spin" data-cx="382" data-cy="690" data-turns="1">`);
  parts.push(`<path d="M370 686 A12 12 0 0 1 394 686" fill="none" stroke="${K.green}" stroke-width="2.4" stroke-linecap="round"/>`);
  parts.push(`<path d="M390 682 L395 687 L388 690" fill="none" stroke="${K.green}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`);
  parts.push(`</g>`);
  parts.push(T(406, 696, "feedback corrige o rumo", { size: 13.5, fill: K.green, weight: 600 }));

  // eval panel
  parts.push(rect(88, 746, 824, 132, { fill: `url(#${uid}panel)`, stroke: K.line, sw: 1.8, rx: 22 }));
  parts.push(T(120, 782, "EVAL · TESTAR HARNESS + MODELO JUNTOS", { size: 15, fill: K.face, mono: true, weight: 700, spacing: 1.3 }));
  const chips = [
    { x: 120, w: 210, label: "HARNESS", color: K.face, delay: 0.0 },
    { x: 376, w: 210, label: "MODELO", color: K.blue, delay: 0.25 },
    { x: 660, w: 228, label: "AGENTE", color: K.green, delay: 0.5 },
  ];
  chips.forEach((c) => {
    parts.push(`<g ${pulseAttrs(c.delay, 2.6, 0.62)}>`);
    parts.push(rect(c.x, 800, c.w, 50, { fill: K.panel2, stroke: c.color, sw: 1.8, rx: 14 }));
    parts.push(T(c.x + c.w / 2, 832, c.label, { size: 17, fill: c.color, mono: true, weight: 700, anchor: "middle", spacing: 1.4 }));
    parts.push(`</g>`);
  });
  parts.push(T(352, 832, "+", { size: 26, fill: K.mid, mono: true, weight: 700, anchor: "middle" }));
  parts.push(arrow(596, 825, 648, 825, { stroke: K.face, width: 3, dash: "8 10", speed: 62, size: 10 }));
  return parts;
}

// ---------------------------------------------------------------------------
// Scene 6 — Recap: Modelo + Harness + Loop -> agent; harness changes the product
// ---------------------------------------------------------------------------
function buildRecap({ uid }) {
  const parts = [];
  // equation blocks
  const blocks = [
    { x: 88, w: 210, title: "MODELO", sub: "o cavalo", color: K.blue, delay: 0.0 },
    { x: 350, w: 210, title: "HARNESS", sub: "as rédeas", color: K.face, delay: 0.22 },
    { x: 612, w: 300, title: "LOOP", sub: "o ciclo do agente", color: K.green, delay: 0.44 },
  ];
  blocks.forEach((b) => {
    parts.push(`<g ${pulseAttrs(b.delay, 2.8, 0.62)}>`);
    parts.push(rect(b.x, 306, b.w, 130, { fill: `url(#${uid}panel)`, stroke: b.color, sw: 2.2, rx: 20 }));
    parts.push(T(b.x + b.w / 2, 360, b.title, { size: 21, fill: b.color, mono: true, weight: 700, anchor: "middle", spacing: 1.6 }));
    parts.push(T(b.x + b.w / 2, 388, b.sub, { size: 15, fill: K.mid, anchor: "middle" }));
    parts.push(`</g>`);
  });
  parts.push(T(324, 382, "+", { size: 34, fill: K.mid, mono: true, weight: 700, anchor: "middle" }));
  parts.push(T(586, 382, "+", { size: 34, fill: K.mid, mono: true, weight: 700, anchor: "middle" }));

  // flows into agent box
  parts.push(curveArrow(193, 440, 193, 512, 322, 554, { stroke: K.blue, width: 3, dash: "8 11", speed: 62, size: 11 }));
  parts.push(curveArrow(455, 440, 455, 500, 455, 554, { stroke: K.face, width: 3, dash: "8 11", speed: 64, size: 11 }));
  parts.push(curveArrow(762, 440, 762, 512, 648, 554, { stroke: K.green, width: 3, dash: "8 11", speed: 62, size: 11 }));

  // agent synthesis box
  parts.push(rect(260, 558, 480, 184, { fill: `url(#${uid}panel)`, stroke: K.face, sw: 2.4, rx: 26 }));
  parts.push(`<g ${pulseAttrs(0.25, 3.2, 0.68)}>`);
  parts.push(`<circle cx="322" cy="650" r="62" fill="url(#${uid}glowAmber)"/>`);
  parts.push(gear(322, 650, 26, K.face, { turns: 1, teeth: 8, strokeWidth: 3.4 }));
  parts.push(T(390, 640, "AGENTE", { size: 31, fill: K.hi, mono: true, weight: 700, spacing: 2 }));
  parts.push(T(390, 674, "modelo + harness + loop", { size: 17, fill: K.mid, mono: true }));
  parts.push(`</g>`);
  // small pulse line under agent text
  parts.push(`<path d="M390 694 H650" stroke="${K.face}" stroke-width="2.2" stroke-dasharray="7 9" data-anim="flow" data-dash="7 9" data-flow="52" opacity="0.75"/>`);

  // highlight panel
  parts.push(`<g ${pulseAttrs(0.15, 2.8, 0.65)}>`);
  parts.push(rect(88, 772, 824, 116, { fill: `url(#${uid}highlight)`, stroke: K.face, sw: 2.6, rx: 22 }));
  parts.push(flowPath("M120 788 H880", { stroke: K.face, width: 2.4, dash: "12 16", speed: 52, opacity: 0.9 }));
  parts.push(T(120, 828, "Trocar o harness muda o produto", { size: 27, fill: K.face, weight: 750 }));
  parts.push(T(120, 860, "Trocar o modelo muda pouco; harness e loop mudam o produto.", { size: 16, fill: K.mid }));
  parts.push(`</g>`);
  return parts;
}

// ---------------------------------------------------------------------------
// public builder
// ---------------------------------------------------------------------------
export function buildHarnessSvg({ title = "", subtitle = "", bullets = [], sceneNumber = "01", variant = "", eyebrow = "DIAGRAMA TÉCNICO" }) {
  void bullets;
  void title;
  void subtitle;
  void eyebrow;
  const num = Number(String(sceneNumber).replace(/\D/g, "")) || 1;
  const uid = `hn${num}`;
  const configs = {
    hook: {
      eyebrow: "HARNESS DE IA · A METÁFORA",
      title: "O cavalo e as rédeas",
      subtitle: "O modelo é o cavalo; o harness são as rédeas que o conduzem.",
      footer: "MODELO = CAVALO · HARNESS = RÉDEAS · CONTROLE EM TEMPO REAL",
      build: buildHook,
    },
    definition: {
      eyebrow: "HARNESS DE IA · DEFINIÇÃO",
      title: "Agente = modelo + harness",
      subtitle: "O modelo só devolve texto; o harness é a infraestrutura em volta.",
      footer: "AGENTE = MODELO + HARNESS · FERRAMENTAS · MEMÓRIA · PERMISSÕES",
      build: buildDefinition,
    },
    loop: {
      eyebrow: "HARNESS DE IA · O LOOP",
      title: "O loop do agente",
      subtitle: "Contexto, ação, validação e observação giram em ciclo fechado.",
      footer: "CONTEXTO → AÇÃO → VALIDAÇÃO → OBSERVAÇÃO → REPETE",
      build: buildLoop,
    },
    sandbox: {
      eyebrow: "HARNESS DE IA · SANDBOX E PERMISSÕES",
      title: "Sandbox e permissões",
      subtitle: "Sandbox descartável e portão de controle antes de executar.",
      footer: "SANDBOX DESCARTÁVEL · VALIDAÇÃO · PERMISSÕES · APROVAÇÃO HUMANA",
      build: buildSandbox,
    },
    sensors: {
      eyebrow: "HARNESS DE IA · SENSORES E EVALS",
      title: "Sensores e evals",
      subtitle: "Depois de agir, testes, linter e typecheck corrigem o rumo.",
      footer: "TESTES · LINTER · TYPECHECK · AVALIAR HARNESS + MODELO JUNTOS",
      build: buildSensors,
    },
    recap: {
      eyebrow: "HARNESS DE IA · CONCLUSÃO",
      title: "O que muda o produto",
      subtitle: "Modelo + harness + loop: trocar o harness muda o produto.",
      footer: "MODELO + HARNESS + LOOP · O PRODUTO MUDA COM O HARNESS",
      build: buildRecap,
    },
  };
  const order = ["hook", "definition", "loop", "sandbox", "sensors", "recap"];
  const key = configs[variant] ? variant : order[Math.min(Math.max(num, 1), order.length) - 1];
  const cfg = configs[key];
  const parts = shell({
    uid,
    eyebrow: cfg.eyebrow,
    title: cfg.title,
    subtitle: cfg.subtitle,
    footerLeft: cfg.footer,
    footerRight: `HARNESS DE IA · ${String(num).padStart(2, "0")}`,
  });
  parts.push(cfg.build({ uid }));
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000" role="img" aria-label="${escapeXml(cfg.title)}">\n${parts.join("\n")}\n</svg>\n`;
}
