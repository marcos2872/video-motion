// Bespoke mechanical-cutaway SVG diagrams for "Motor Wankel".
//
// Geometry follows a real Wankel rotary:
//   - Housing inner wall: two-lobe epitrochoid  x(φ) = R·cosφ + e·cos3φ ,  y(φ) = R·sinφ + e·sin3φ
//   - Rotor: Reuleaux-style triangle with convex flanks (apex radius R, flank radius ρ ≥ √3·R
//     derived from E/R so the rotor stays inside the epitrochoid at every shaft angle)
//   - Kinematics: rotor centre orbits the shaft axis at radius e (angle θ) while the
//     rotor itself spins at θ/3 (same direction) → 1 rotor turn per 3 shaft turns.
//
// AnimatedSvg (apps/remotion/src/components/AnimatedSvg.tsx) animates these hooks per frame:
//   spin      → outer group rotates θ about the shaft axis, nested inner group rotates
//               −2θ/3 about the eccentric lobe, so the rotor's world rotation is θ/3.
//   pulse     → spark flashes, apex-seal heat, phase arcs, badges
//   flow      → intake / exhaust / oil / cooling flows and contour dashes
//   oscillate → reference piston in the comparison scene
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const STYLE = JSON.parse(readFileSync(join(HERE, "../../../../templates/styles/mechanical_cutaway.json"), "utf8"));
const C = STYLE.colors;

const K = {
  page: C.page,
  card: C.card,
  panel: C.paper || "#121820",
  panel2: "#0C1219",
  deeper: "#070B10",
  face: C.face,
  amberHi: C.litTop || "#FCD34D",
  amberLo: C.litShade || "#B45309",
  lit: C.lit || "#FEF3C7",
  hi: C.hi,
  mid: C.mid,
  dim: C.dim,
  lo: C.lo,
  line: C.line,
  blue: "#6FB3FF",
  cyan: "#7FD8E8",
  green: "#8FD98F",
  red: "#FF7A5C",
  orange: "#FF9D4D",
  violet: "#C79BFF",
  steel: "#8FA3BF",
  steelHi: "#D6E1F0",
  steelLo: "#33445C",
  cavity: "#0A1118",
};

const MONO = 'font-family="ui-monospace, Menlo, monospace"';
const SANS = 'font-family="ui-sans-serif, system-ui, sans-serif"';
const SERIF = 'font-family="Georgia, serif"';

export function isWankelTopic(topic = "") {
  return /wankel/i.test(String(topic));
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
  const { stroke = K.blue, width = 3, dash = "9 11", speed = 60, opacity = 1, glow = true } = o;
  const parts = [];
  if (glow) parts.push(`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width + 3}" stroke-linecap="round" opacity="${(0.13 * opacity).toFixed(2)}"/>`);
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

function curve(points) {
  return points.map((p, i) => `${i ? "L" : "M"}${fx(p[0])} ${fx(p[1])}`).join(" ") + " Z";
}

function polyline(points, close = true) {
  return points.map((p, i) => `${i ? "L" : "M"}${fx(p[0])} ${fx(p[1])}`).join(" ") + (close ? " Z" : "");
}

function arcPath(cx, cy, r, a0, a1, steps = 36) {
  const pts = [];
  for (let i = 0; i <= steps; i += 1) {
    const a = ((a0 + ((a1 - a0) * i) / steps) * Math.PI) / 180;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return polyline(pts, false);
}

function addScaled(p, v, k) {
  return [p[0] + v[0] * k, p[1] + v[1] * k];
}

// ---------------------------------------------------------------------------
// Wankel geometry (all local to the shaft axis at 0,0)
// ---------------------------------------------------------------------------
function housingPoints(R, E, n = 240) {
  const pts = [];
  for (let i = 0; i < n; i += 1) {
    const phi = (i / n) * Math.PI * 2;
    pts.push([R * Math.cos(phi) + E * Math.cos(3 * phi), R * Math.sin(phi) + E * Math.sin(3 * phi)]);
  }
  return pts;
}

function offsetPoints(pts, d) {
  const n = pts.length;
  const out = [];
  for (let i = 0; i < n; i += 1) {
    const p = pts[i];
    const pa = pts[(i - 1 + n) % n];
    const pb = pts[(i + 1) % n];
    const tx = pb[0] - pa[0];
    const ty = pb[1] - pa[1];
    const len = Math.hypot(tx, ty) || 1;
    let nx = ty / len;
    let ny = -tx / len;
    if (nx * p[0] + ny * p[1] < 0) {
      nx = -nx;
      ny = -ny;
    }
    out.push([p[0] + nx * d, p[1] + ny * d]);
  }
  return out;
}

function contourFrame(R, E, phiDeg) {
  const phi = (phiDeg * Math.PI) / 180;
  const p = [R * Math.cos(phi) + E * Math.cos(3 * phi), R * Math.sin(phi) + E * Math.sin(3 * phi)];
  const dx = -R * Math.sin(phi) - 3 * E * Math.sin(3 * phi);
  const dy = R * Math.cos(phi) + 3 * E * Math.cos(3 * phi);
  const len = Math.hypot(dx, dy) || 1;
  return { p, n: [dy / len, -dx / len], tg: [dx / len, dy / len], angleDeg: (Math.atan2(-dx / len, dy / len) * 180) / Math.PI };
}

function contourArc(R, E, phi0, phi1, cx, cy, steps = 40) {
  const pts = [];
  for (let i = 0; i <= steps; i += 1) {
    const phi = ((phi0 + ((phi1 - phi0) * i) / steps) * Math.PI) / 180;
    pts.push([cx + R * Math.cos(phi) + E * Math.cos(3 * phi), cy + R * Math.sin(phi) + E * Math.sin(3 * phi)]);
  }
  return polyline(pts, false);
}

// Wankel rotor outline: apexes at 0/120/240° on radius R; each flank is a convex circular arc.
// A pure Reuleaux triangle (flank radius √3·R centred on the opposite apex) is slightly too
// bulged for this eccentricity ratio (E/R ≈ 0.17): at the pinch angle the flank would cut
// through the epitrochoid wall by ~0.08·R. The flank radius ρ is therefore derived from the
// wall clearance at the pinch: mid-flank radius q·R = R·(1 − 2E/R − clearance), with the arc
// centre at distance c = k·R along the opposite-apex direction and q = √(1 + k + k²) − k.
// E = 0 degenerates to the exact Reuleaux triangle (q = √3 − 1, k = 1, ρ = √3·R).
function rotorRadiusRatio(R, E = 0, clearance = 0.02) {
  if (!(E > 0)) return Math.sqrt(3) - 1;
  return Math.max(0.56, Math.min(Math.sqrt(3) - 1, 1 - (2 * E) / R - clearance));
}

function rotorPath(R, E = 0, clearance = 0.02) {
  const q = rotorRadiusRatio(R, E, clearance);
  const k = (q * q - 1) / (1 - 2 * q);
  const rho = Math.sqrt(1 + k + k * k) * R;
  const P = (deg) => [R * Math.cos((deg * Math.PI) / 180), R * Math.sin((deg * Math.PI) / 180)];
  const p0 = P(0);
  const p1 = P(120);
  const p2 = P(240);
  const sArc = `${fx(rho)} ${fx(rho)} 0 0 1`;
  return `M ${fx(p0[0])} ${fx(p0[1])} A ${sArc} ${fx(p1[0])} ${fx(p1[1])} A ${sArc} ${fx(p2[0])} ${fx(p2[1])} A ${sArc} ${fx(p0[0])} ${fx(p0[1])} Z`;
}

function defs(uid) {
  return `<defs>
<linearGradient id="${uid}ring" x1="0" y1="0" x2="0.32" y2="1">
  <stop offset="0" stop-color="#70849F"/><stop offset="0.34" stop-color="#42556E"/><stop offset="0.7" stop-color="#223044"/><stop offset="1" stop-color="#111A26"/>
</linearGradient>
<linearGradient id="${uid}rotor" x1="0.08" y1="0" x2="0.9" y2="1">
  <stop offset="0" stop-color="#FCE3A6"/><stop offset="0.34" stop-color="#E4A84A"/><stop offset="0.72" stop-color="#AE6E22"/><stop offset="1" stop-color="#6C4211"/>
</linearGradient>
<linearGradient id="${uid}lobe" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="#FFE7B4"/><stop offset="0.42" stop-color="#E39A3B"/><stop offset="1" stop-color="#8A4F13"/>
</linearGradient>
<linearGradient id="${uid}shaft" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="#E2ECF8"/><stop offset="0.45" stop-color="#8B9EB8"/><stop offset="1" stop-color="#3B4D66"/>
</linearGradient>
<linearGradient id="${uid}panel" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#161F2B"/><stop offset="1" stop-color="#0C131D"/>
</linearGradient>
<radialGradient id="${uid}cavity" cx="0.5" cy="0.5" r="0.62">
  <stop offset="0" stop-color="#111C29"/><stop offset="0.68" stop-color="#0A1018"/><stop offset="1" stop-color="#05080C"/>
</radialGradient>
<radialGradient id="${uid}glowAmber" cx="0.5" cy="0.5" r="0.5">
  <stop offset="0" stop-color="#FFD27A" stop-opacity="0.95"/><stop offset="0.45" stop-color="#F59E0B" stop-opacity="0.55"/><stop offset="1" stop-color="#F59E0B" stop-opacity="0"/>
</radialGradient>
<radialGradient id="${uid}glowBlue" cx="0.5" cy="0.5" r="0.5">
  <stop offset="0" stop-color="#9CCBFF" stop-opacity="0.85"/><stop offset="0.5" stop-color="#6FB3FF" stop-opacity="0.4"/><stop offset="1" stop-color="#6FB3FF" stop-opacity="0"/>
</radialGradient>
<radialGradient id="${uid}glowRed" cx="0.5" cy="0.5" r="0.5">
  <stop offset="0" stop-color="#FFD0A8" stop-opacity="0.95"/><stop offset="0.45" stop-color="#FF6B3D" stop-opacity="0.6"/><stop offset="1" stop-color="#FF6B3D" stop-opacity="0"/>
</radialGradient>
<radialGradient id="${uid}glowGreen" cx="0.5" cy="0.5" r="0.5">
  <stop offset="0" stop-color="#D6FFD0" stop-opacity="0.85"/><stop offset="0.5" stop-color="#8FD98F" stop-opacity="0.6"/><stop offset="1" stop-color="#8FD98F" stop-opacity="0"/>
</radialGradient>
<radialGradient id="${uid}glowViolet" cx="0.5" cy="0.5" r="0.5">
  <stop offset="0" stop-color="#E6D2FF" stop-opacity="0.85"/><stop offset="0.5" stop-color="#C79BFF" stop-opacity="0.6"/><stop offset="1" stop-color="#C79BFF" stop-opacity="0"/>
</radialGradient>
<linearGradient id="${uid}barAmber" x1="0" y1="0" x2="1" y2="0">
  <stop offset="0" stop-color="#F59E0B"/><stop offset="1" stop-color="#FCD34D"/>
</linearGradient>
<linearGradient id="${uid}barRed" x1="0" y1="0" x2="1" y2="0">
  <stop offset="0" stop-color="#D9482B"/><stop offset="1" stop-color="#FF9D6B"/>
</linearGradient>
<linearGradient id="${uid}barViolet" x1="0" y1="0" x2="1" y2="0">
  <stop offset="0" stop-color="#8B5CF6"/><stop offset="1" stop-color="#C79BFF"/>
</linearGradient>
</defs>`;
}

function shell({ uid, eyebrow, title, subtitle = "", footerLeft = "", footerRight = "MOTOR WANKEL" }) {
  const parts = [defs(uid)];
  parts.push(`<rect width="1000" height="1000" fill="${K.page}"/>`);
  for (let x = 100; x <= 900; x += 100) {
    parts.push(`<path d="M${x} 250 V900" stroke="${K.line}" stroke-width="1" opacity="0.24"/>`);
  }
  for (let y = 260; y <= 900; y += 100) {
    parts.push(`<path d="M72 ${y} H928" stroke="${K.line}" stroke-width="1" opacity="0.24"/>`);
  }
  parts.push(`<rect x="44" y="44" width="912" height="912" rx="34" fill="${K.card}" stroke="${K.line}" stroke-width="2"/>`);
  parts.push(T(88, 94, eyebrow, { size: 19, fill: K.face, mono: true, spacing: 2.4 }));
  const lines = wrap(title, 26).slice(0, 2);
  lines.forEach((line, i) => parts.push(T(88, 146 + i * 46, line, { size: 42, fill: K.hi, weight: 700, serif: true })));
  let subY = 146 + (lines.length - 1) * 46 + 38;
  if (subtitle) {
    const subLines = wrap(subtitle, 64).slice(0, 2);
    subLines.forEach((line, i) => parts.push(T(88, subY + i * 25, line, { size: 20, fill: K.mid })));
    subY += (subLines.length - 1) * 25;
  }
  parts.push(`<path d="M88 ${fx(subY + 14)} H912" stroke="${K.line}" stroke-width="1.5" opacity="0.85"/>`);
  if (footerLeft) parts.push(T(88, 930, footerLeft, { size: 12.5, fill: K.lo, mono: true, spacing: 0.4 }));
  parts.push(T(912, 930, footerRight, { size: 12, fill: K.lo, mono: true, spacing: 0.8, anchor: "end" }));
  return parts;
}

// ---------------------------------------------------------------------------
// Core Wankel assembly: housing ring + animated eccentric shaft / rotor
// ---------------------------------------------------------------------------
function rotorBody({ uid, R, E, seals = true, sealGlow = false, sealPulse = [], holes = true, groove = true }) {
  const parts = [];
  const d = rotorPath(R, E);
  parts.push(`<path d="${d}" fill="url(#${uid}rotor)" stroke="#3B2708" stroke-width="2.4"/>`);
  parts.push(`<g transform="scale(0.88)"><path d="${d}" fill="none" stroke="${K.amberHi}" stroke-width="2" opacity="0.4"/></g>`);
  if (groove) parts.push(`<g transform="scale(0.952)"><path d="${d}" fill="none" stroke="#7A4A12" stroke-width="1.6" opacity="0.62"/></g>`);
  if (holes) {
    // Side intake ports sit between the bore and the flank; the flank midpoint lies at
    // ~0.62·R (rotorRadiusRatio), so keep the port (rr + 0.08·R) clear of it and of the bore.
    for (const a of [60, 180, 300]) {
      const rr = 0.44 * R;
      const x = Math.cos((a * Math.PI) / 180) * rr;
      const y = Math.sin((a * Math.PI) / 180) * rr;
      parts.push(`<circle cx="${fx(x)}" cy="${fx(y)}" r="${fx(0.08 * R)}" fill="#0A1018" stroke="#5C3D12" stroke-width="${fx(Math.max(1.4, R * 0.014))}"/>`);
      parts.push(`<circle cx="${fx(x - 0.018 * R)}" cy="${fx(y - 0.018 * R)}" r="${fx(0.042 * R)}" fill="none" stroke="${K.amberHi}" stroke-width="1.2" opacity="0.28"/>`);
    }
  }
  const boreR = 0.27 * R;
  parts.push(`<circle cx="0" cy="0" r="${fx(boreR)}" fill="#0A1018" stroke="#5C3D12" stroke-width="${fx(Math.max(2, R * 0.017))}"/>`);
  parts.push(`<circle cx="0" cy="0" r="${fx(boreR + Math.max(4, R * 0.03))}" fill="none" stroke="${K.amberHi}" stroke-width="1.5" opacity="0.48"/>`);
  if (seals) {
    [0, 120, 240].forEach((a, idx) => {
      const sp = sealPulse[idx] || { delay: 0, period: 2.2, min: 0.35 };
      if (sealGlow) {
        parts.push(`<circle cx="${fx(R + 0.01 * R)}" cy="0" r="${fx(0.19 * R)}" fill="url(#${uid}glowRed)" transform="rotate(${a})" ${pulseAttrs(sp.delay, sp.period, sp.min)}/>`);
      }
      const w = 0.09 * R;
      const h = 0.095 * R;
      parts.push(`<g transform="rotate(${a})">`);
      parts.push(`<rect x="${fx(R - w)}" y="${fx(-h / 2)}" width="${fx(w)}" height="${fx(h)}" rx="${fx(Math.max(2, R * 0.018))}" fill="${sealGlow ? "#FFB199" : K.lit}" stroke="${sealGlow ? "#C2410C" : "#8A6418"}" stroke-width="${fx(Math.max(1.5, R * 0.012))}"/>`);
      if (sealGlow) {
        parts.push(`<rect x="${fx(R - w + 3)}" y="${fx(-h / 2 + 3)}" width="${fx(w - 6)}" height="${fx(h - 6)}" rx="2" fill="#FF5A36" ${pulseAttrs(sp.delay, sp.period, sp.min)}/>`);
      }
      parts.push(`</g>`);
    });
  }
  return parts.join("\n");
}

function wankelAssembly(o = {}) {
  const {
    uid,
    cx = 500,
    cy = 560,
    R = 160,
    E = 28,
    shaftTurns = 1.5,
    thicknessFactor = 0.118,
    shaftOffset = 0.3,
    seals = true,
    sealGlow = false,
    sealPulse = [],
    holes = true,
    counterweight = true,
    shaftCap = true,
    ringBolts = true,
    guide = false,
    highlight = null,
    bolts = 6,
    rotorScale = 1,
    fill = "url(#" + uid + "cavity)",
  } = o;
  const t = Math.max(8, R * thicknessFactor);
  const inner = housingPoints(R, E, 240);
  const outer = offsetPoints(inner, t);
  const dInner = polyline(inner, true);
  const dOuter = polyline(outer, true);
  const lobeR = Math.min(0.27 * R - 2, Math.max(7, 0.2 * R));
  const boreR = 0.27 * R;
  const g = [];

  // cavity
  g.push(`<path d="${dInner}" fill="${fill}" stroke="none"/>`);
  g.push(`<g transform="scale(${(1 - Math.min(0.12, 3.2 / R)).toFixed(4)})"><path d="${dInner}" fill="none" stroke="#000" stroke-width="${fx(R * 0.055)}" opacity="0.55"/></g>`);
  if (guide) {
    g.push(`<circle cx="0" cy="0" r="${fx(E)}" fill="none" stroke="${K.cyan}" stroke-width="1.8" stroke-dasharray="5 6" opacity="0.85"/>`);
    g.push(`<path d="M-9 0 H9 M0 -9 V9" stroke="${K.steelHi}" stroke-width="1.6" opacity="0.85"/>`);
    g.push(`<circle cx="${fx(E)}" cy="0" r="3.4" fill="${K.cyan}"/>`);
  }
  // housing ring
  g.push(`<path d="${dOuter} ${dInner}" fill="url(#${uid}ring)" fill-rule="evenodd" stroke="#0A0F16" stroke-width="2.4"/>`);
  g.push(`<path d="${dInner}" fill="none" stroke="${K.amberHi}" stroke-width="2" opacity="0.42"/>`);
  g.push(`<path d="${dOuter}" fill="none" stroke="#7B8FA9" stroke-width="1.4" opacity="0.55"/>`);
  if (highlight === "housing") {
    g.push(`<path d="${dOuter}" fill="none" stroke="${K.face}" stroke-width="4" opacity="0.9" ${pulseAttrs(0.1, 2.4, 0.35)}/>`);
  }
  if (ringBolts) {
    for (let i = 0; i < bolts; i += 1) {
      const phi = ((i + 0.5) * 360) / bolts;
      const f = contourFrame(R, E, phi);
      const bx = f.p[0] + f.n[0] * t * 0.55;
      const by = f.p[1] + f.n[1] * t * 0.55;
      g.push(`<circle cx="${fx(bx)}" cy="${fx(by)}" r="${fx(t * 0.22)}" fill="#0B1119" stroke="#7B8FA9" stroke-width="1.5"/>`);
    }
  }

  // rotating group (shaft angle θ about the shaft axis)
  const rot = [];
  if (counterweight) {
    const cwR = R * 0.45;
    const cwIn = R * 0.16;
    const a0 = Math.PI * 0.7;
    const a1 = Math.PI * 1.3;
    const p = (rr, a) => [Math.cos(a) * rr, Math.sin(a) * rr];
    const o0 = p(cwR, a0);
    const o1 = p(cwR, a1);
    const i0 = p(cwIn, a0);
    const i1 = p(cwIn, a1);
    rot.push(`<path d="M${fx(o0[0])} ${fx(o0[1])} A${fx(cwR)} ${fx(cwR)} 0 0 1 ${fx(o1[0])} ${fx(o1[1])} L${fx(i1[0])} ${fx(i1[1])} A${fx(cwIn)} ${fx(cwIn)} 0 0 0 ${fx(i0[0])} ${fx(i0[1])} Z" fill="url(#${uid}shaft)" stroke="#16202E" stroke-width="2"/>`);
  }
  // eccentric arm + lobe
  rot.push(`<rect x="${fx(-R * 0.055)}" y="${fx(-R * 0.085)}" width="${fx(E + R * 0.11)}" height="${fx(R * 0.17)}" rx="${fx(R * 0.06)}" fill="url(#${uid}shaft)" stroke="#16202E" stroke-width="2"/>`);
  rot.push(`<circle cx="${fx(E)}" cy="0" r="${fx(lobeR)}" fill="url(#${uid}lobe)" stroke="#4A2C08" stroke-width="2.6"/>`);
  rot.push(`<circle cx="${fx(E)}" cy="0" r="${fx(lobeR - Math.max(4, R * 0.03))}" fill="none" stroke="${K.amberHi}" stroke-width="1.4" opacity="0.5"/>`);
  rot.push(`<circle cx="${fx(E + lobeR * 0.52)}" cy="0" r="${fx(Math.max(2.4, lobeR * 0.16))}" fill="#3B2708"/>`);
  // rotor (nested spin: world rotation = θ/3, same direction as shaft)
  const innerTurns = ((shaftTurns * 2) / 3).toFixed(4);
  rot.push(
    `<g data-anim="spin" data-cx="${fx(E)}" data-cy="0" data-turns="${innerTurns}" data-direction="-1">` +
      `<g transform="translate(${fx(E)} 0)${rotorScale !== 1 ? ` scale(${rotorScale})` : ""}">` +
      rotorBody({ uid, R, E, seals, sealGlow, sealPulse, holes }) +
      `</g></g>`,
  );
  // output shaft cap on top (shows shaft rotation)
  if (shaftCap) {
    rot.push(`<circle cx="0" cy="0" r="${fx(Math.max(6, R * 0.1))}" fill="url(#${uid}shaft)" stroke="#0E1622" stroke-width="2.4"/>`);
    rot.push(`<circle cx="0" cy="0" r="${fx(Math.max(2, R * 0.022))}" fill="#0B1119"/>`);
    rot.push(`<rect x="${fx(R * 0.028)}" y="${fx(-R * 0.026)}" width="${fx(R * 0.07)}" height="${fx(R * 0.052)}" rx="2" fill="#0E1622"/>`);
  }
  g.push(`<g data-anim="spin" data-cx="0" data-cy="0" data-turns="${shaftTurns}" data-direction="1">${rot.join("\n")}</g>`);

  // apex path guide (epitrochoid traced by the apex at frame 0 is just the contour).
  if (highlight === "rotor") {
    g.push(`<circle cx="${fx(E)}" cy="0" r="${fx(R * 0.99)}" fill="none" stroke="${K.face}" stroke-width="2" stroke-dasharray="6 10" opacity="0.65"/>`);
  }

  return `<g transform="translate(${fx(cx)} ${fx(cy)})">${g.join("\n")}</g>`;
}

// ---------------------------------------------------------------------------
// housing features: spark plug, ports, flows, contour arcs
// ---------------------------------------------------------------------------
function sparkPlug({ uid, cx, cy, R, E, phiDeg, scale = 1, period = 3, delay = 0.1, min = 0.1, glow = true }) {
  const t = Math.max(8, R * 0.118);
  const f = contourFrame(R, E, phiDeg);
  const x = cx + f.p[0] + f.n[0] * (t * 0.15);
  const y = cy + f.p[1] + f.n[1] * (t * 0.15);
  const g = [];
  g.push(`<g transform="translate(${fx(x)} ${fx(y)}) rotate(${fx(f.angleDeg)}) scale(${scale})">`);
  g.push(`<rect x="-2" y="-10" width="16" height="20" rx="3" fill="#2A3546" stroke="#0B1017" stroke-width="2"/>`);
  g.push(`<rect x="12" y="-11" width="26" height="22" rx="4" fill="url(#${uid}shaft)" stroke="#0E1622" stroke-width="2"/>`);
  g.push(`<path d="M18 -11 V11 M24 -11 V11" stroke="#3B4D66" stroke-width="1.6"/>`);
  g.push(`<rect x="38" y="-8" width="16" height="16" rx="3" fill="#ECE7D8" stroke="#8B8B84" stroke-width="1.6"/>`);
  g.push(`<path d="M42 -4 H50 M42 0 H50 M42 4 H50" stroke="#A09A88" stroke-width="1.4"/>`);
  g.push(`<rect x="54" y="-4" width="9" height="8" rx="2" fill="#C9A227" stroke="#6B5410" stroke-width="1.2"/>`);
  // electrode reaches into the chamber
  g.push(`<path d="M-2 0 H-15" stroke="#D6E1F0" stroke-width="3.2" stroke-linecap="round"/>`);
  g.push(`<path d="M-15 0 L-17 5 H-10" fill="none" stroke="#D6E1F0" stroke-width="2" stroke-linejoin="round"/>`);
  if (glow) {
    g.push(`<circle cx="-12" cy="0" r="17" fill="url(#${uid}glowAmber)" ${pulseAttrs(delay, period, min)}/>`);
    g.push(`<circle cx="-11" cy="0" r="4" fill="#FFE7B4" ${pulseAttrs(delay, period, min)}/>`);
  }
  g.push(`</g>`);
  return g.join("");
}

function portSlot({ cx, cy, R, E, phiDeg, color, width = 46 }) {
  const t = Math.max(8, R * 0.118);
  const f = contourFrame(R, E, phiDeg);
  const x = cx + f.p[0];
  const y = cy + f.p[1];
  return (
    `<g transform="translate(${fx(x)} ${fx(y)}) rotate(${fx(f.angleDeg)})">` +
    `<rect x="-5" y="${fx(-width / 2)}" width="${fx(t + 12)}" height="${fx(width)}" rx="${fx(Math.min(10, width * 0.22))}" fill="${K.deeper}" stroke="${color}" stroke-width="3"/>` +
    `<rect x="${fx(t + 1)}" y="${fx(-width / 2 + 5)}" width="${fx(6)}" height="${fx(width - 10)}" rx="3" fill="${color}" opacity="0.85"/>` +
    `</g>`
  );
}

function portStreams({ cx, cy, R, E, phiDeg, color, inward = true, count = 2, spread = 20, reach = 74, dash = "9 11", speed = 70, width = 3 }) {
  const t = Math.max(8, R * 0.118);
  const f = contourFrame(R, E, phiDeg);
  const out = [];
  for (let i = 0; i < count; i += 1) {
    const off = (i - (count - 1) / 2) * spread;
    const outside = addScaled(addScaled([cx + f.p[0], cy + f.p[1]], f.n, t + reach), f.tg, off * 0.6);
    const ctrl = addScaled(addScaled([cx + f.p[0], cy + f.p[1]], f.n, t * 0.6 + 6), f.tg, off);
    const inside = addScaled(addScaled([cx + f.p[0], cy + f.p[1]], f.n, -18), f.tg, off * 0.25);
    const from = inward ? outside : inside;
    const to = inward ? inside : outside;
    const d = `M${fx(from[0])} ${fx(from[1])} Q${fx(ctrl[0])} ${fx(ctrl[1])} ${fx(to[0])} ${fx(to[1])}`;
    const angle = (Math.atan2(to[1] - ctrl[1], to[0] - ctrl[0]) * 180) / Math.PI;
    out.push(flowPath(d, { stroke: color, width, dash, speed }));
    out.push(tip(to[0], to[1], angle, color, 10));
  }
  return out.join("");
}

function phaseArc({ uid, cx, cy, R, E, phi0, phi1, color, flowColor, delay = 0, period = 2.4, min = 0.55, width = 13, speed = 60, dashedFlow = true }) {
  const d = contourArc(R, E, phi0, phi1, cx, cy, 48);
  const out = [];
  out.push(`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" opacity="0.92" ${pulseAttrs(delay, period, min)}/>`);
  if (dashedFlow) out.push(`<path d="${d}" fill="none" stroke="${flowColor}" stroke-width="3.6" stroke-linecap="round" opacity="0.95" data-anim="flow" data-dash="10 18" data-flow="${speed}"/>`);
  return out.join("");
}

function phaseBadge({ cx, cy, R, E, phiDeg, n, color, size = 15 }) {
  const t = Math.max(8, R * 0.118);
  const f = contourFrame(R, E, phiDeg);
  const x = cx + f.p[0] + f.n[0] * (t + size + 8);
  const y = cy + f.p[1] + f.n[1] * (t + size + 8);
  return `<circle cx="${fx(x)}" cy="${fx(y)}" r="${size + 3.5}" fill="${K.card}" stroke="${color}" stroke-width="2.4"/>` +
    `<text x="${fx(x)}" y="${fx(y + 6)}" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="${size}" font-weight="700" fill="${color}">${n}</text>`;
}

function leader(from, to, color = K.mid, dot = true) {
  const parts = [`<path d="M${fx(from[0])} ${fx(from[1])} L${fx(to[0])} ${fx(to[1])}" stroke="${color}" stroke-width="2" opacity="0.9"/>`];
  if (dot) parts.push(`<circle cx="${fx(from[0])}" cy="${fx(from[1])}" r="4" fill="${color}"/>`);
  return parts.join("");
}

function chip({ x, y, w, h, text, color = K.face, fill = K.panel, size = 18, mono = true, weight = 700, sub = null, subColor = K.mid, rx = 16, delay = null, period = 3.2, min = 0.7 }) {
  const parts = [];
  const anim = delay !== null ? ` ${pulseAttrs(delay, period, min)}` : "";
  parts.push(`<g${anim}>`);
  parts.push(`<rect x="${fx(x)}" y="${fx(y)}" width="${fx(w)}" height="${fx(h)}" rx="${rx}" fill="${fill}" stroke="${color}" stroke-width="2"/>`);
  if (sub) {
    parts.push(T(x + w / 2, y + h / 2 - 4, text, { size, fill: color, weight, mono, anchor: "middle", spacing: 0.6 }));
    parts.push(T(x + w / 2, y + h / 2 + 18, sub, { size: 14, fill: subColor, anchor: "middle" }));
  } else {
    parts.push(T(x + w / 2, y + h / 2 + size * 0.36, text, { size, fill: color, weight, mono, anchor: "middle", spacing: 0.6 }));
  }
  parts.push(`</g>`);
  return parts.join("");
}

function metricCard({ x, y, w, h, label, sub, value = null, accent = K.face, delay = 0, period = 3 }) {
  const parts = [`<g ${pulseAttrs(delay, period, 0.72)}>`];
  parts.push(`<rect x="${fx(x)}" y="${fx(y)}" width="${fx(w)}" height="${fx(h)}" rx="16" fill="${K.panel}" stroke="${K.line}" stroke-width="1.6"/>`);
  parts.push(`<rect x="${fx(x)}" y="${fx(y)}" width="6" height="${fx(h)}" rx="3" fill="${accent}"/>`);
  if (value) {
    parts.push(T(x + 24, y + 34, value, { size: 26, fill: accent, weight: 700, mono: true }));
    parts.push(T(x + 24, y + 58, label, { size: 17, fill: K.hi, weight: 700 }));
    if (sub) parts.push(T(x + w - 18, y + 34, sub, { size: 13, fill: K.mid, anchor: "end" }));
  } else {
    parts.push(T(x + 22, y + 29, label, { size: 18, fill: K.hi, weight: 700, mono: true, spacing: 0.4 }));
    if (sub) parts.push(T(x + 22, y + 53, sub, { size: 15, fill: K.mid }));
  }
  parts.push(`</g>`);
  return parts.join("");
}

// ---------------------------------------------------------------------------
// Scene 1 — hook: hero cutaway, "sem pistões"
// ---------------------------------------------------------------------------
function buildWkHook({ uid }) {
  const cx = 500;
  const cy = 556;
  const R = 164;
  const E = 30;
  const parts = [];
  const HW = R + E + R * 0.118;
  const HH = R - E + R * 0.118;

  parts.push(wankelAssembly({ uid, cx, cy, R, E, shaftTurns: 1.5, guide: false }));
  parts.push(sparkPlug({ uid, cx, cy, R, E, phiDeg: 270, scale: 0.95, period: 3, delay: 0.15, min: 0.12 }));

  // rotation arrow sweeping outside the housing (top-right)
  const rArc = Math.max(HW, HH) + 22;
  const a0 = -74;
  const a1 = -32;
  const arc = arcPath(cx, cy, rArc, a0, a1, 26);
  parts.push(flowPath(arc, { stroke: K.face, width: 4, dash: "12 14", speed: 80 }));
  parts.push(tip(cx + Math.cos((a1 * Math.PI) / 180) * rArc, cy + Math.sin((a1 * Math.PI) / 180) * rArc, a1 + 92, K.face, 13));

  // callouts
  parts.push(T(96, 330, "ROTOR", { size: 21, fill: K.face, mono: true, weight: 700, spacing: 1.4 }));
  parts.push(T(96, 356, "triângulo de Reuleaux", { size: 17, fill: K.mid }));
  parts.push(leader([300, 372], [cx - 58, cy + 18], K.face));

  parts.push(T(742, 330, "CARCAÇA", { size: 21, fill: K.steelHi, mono: true, weight: 700, spacing: 1.4 }));
  parts.push(T(742, 356, "epitrocoidal (oito)", { size: 17, fill: K.mid }));
  const fRight = contourFrame(R, E, 8);
  parts.push(leader([734, 372], [cx + fRight.p[0] + fRight.n[0] * (R * 0.118 * 0.5), cy + fRight.p[1] + fRight.n[1] * (R * 0.118 * 0.5)], K.steelHi));

  // "sem pistões" chip top-left
  parts.push(`<rect x="80" y="240" width="248" height="40" rx="12" fill="${K.panel}" stroke="${K.face}" stroke-width="1.8"/>`);
  parts.push(T(204, 266, "SEM PISTÕES · SEM BIELAS", { size: 13.5, fill: K.face, mono: true, weight: 700, anchor: "middle", spacing: 0.6 }));

  // bottom strip: 1 rotor / 3 câmaras / 4 tempos
  parts.push(chip({ x: 84, y: 824, w: 256, h: 58, text: "1 ROTOR", color: K.face, size: 21, delay: 0.0, period: 3 }));
  parts.push(chip({ x: 372, y: 824, w: 256, h: 58, text: "3 CÂMARAS", color: K.steelHi, size: 21, delay: 0.33, period: 3 }));
  parts.push(chip({ x: 660, y: 824, w: 256, h: 58, text: "4 TEMPOS", color: K.green, size: 21, delay: 0.66, period: 3 }));
  parts.push(T(cx, 804, "ROTOR GIRANDO NO EIXO EXCÊNTRICO · 1 VOLTA DO ROTOR = 3 DO EIXO", { size: 15, fill: K.dim, mono: true, anchor: "middle", spacing: 1 }));
  void HH;
  return parts.join("\n");
}

// ---------------------------------------------------------------------------
// Scene 2 — rotor + carcaça: main cutaway + rotor / housing panels
// ---------------------------------------------------------------------------
function buildWkRotorHousing({ uid }) {
  const parts = [];
  const cx = 500;
  const cy = 462;
  const R = 132;
  const E = 24;
  parts.push(wankelAssembly({ uid, cx, cy, R, E, shaftTurns: 1.5, guide: false }));
  const t = R * 0.118;

  // contour flow along the epitrochoid (shows the "oito" outline)
  parts.push(`<path d="${contourArc(R, E, -20, 320, cx, cy, 120)}" fill="none" stroke="${K.face}" stroke-width="2.6" stroke-linecap="round" data-anim="flow" data-dash="10 16" data-flow="70" opacity="0.9"/>`);

  parts.push(T(96, 300, "ROTOR", { size: 21, fill: K.face, mono: true, weight: 700, spacing: 1.4 }));
  parts.push(T(96, 326, "lados convexos", { size: 17, fill: K.mid }));
  parts.push(leader([220, 322], [cx - 52, cy + 14], K.face));
  parts.push(T(720, 300, "CARCAÇA", { size: 21, fill: K.steelHi, mono: true, weight: 700, spacing: 1.4 }));
  parts.push(T(720, 326, "curva epitrocoidal", { size: 17, fill: K.mid }));
  const fr = contourFrame(R, E, 6);
  parts.push(leader([760, 340], [cx + fr.p[0] + fr.n[0] * t * 0.5, cy + fr.p[1] + fr.n[1] * t * 0.5], K.steelHi));

  // rotation arrow
  const rArc = R + E + t + 26;
  const a0 = -72;
  const a1 = -22;
  parts.push(flowPath(arcPath(cx, cy, rArc, a0, a1, 22), { stroke: K.face, width: 3.6, dash: "10 12", speed: 75 }));
  parts.push(tip(cx + Math.cos((a1 * Math.PI) / 180) * rArc, cy + Math.sin((a1 * Math.PI) / 180) * rArc, a1 + 92, K.face, 12));

  // ---- bottom-left panel: Reuleaux rotor alone --------------------------
  parts.push(`<rect x="74" y="616" width="420" height="248" rx="22" fill="url(#${uid}panel)" stroke="${K.line}" stroke-width="1.8"/>`);
  parts.push(T(98, 654, "ROTOR", { size: 21, fill: K.face, mono: true, weight: 700, spacing: 1.4 }));
  parts.push(T(98, 678, "triângulo de Reuleaux", { size: 17, fill: K.mid }));
  const mr = 52;
  const rcx = 168;
  const rcy = 780;
  parts.push(`<g data-anim="spin" data-cx="${rcx}" data-cy="${rcy}" data-turns="1.5" data-direction="1"><g transform="translate(${rcx} ${rcy})">${rotorBody({ uid, R: mr, E: 9, holes: false, groove: true, seals: true })}</g></g>`);
  // convex side ticks
  parts.push(T(250, 734, "3 ápices", { size: 18, fill: K.hi }));
  parts.push(T(250, 766, "lados convexos", { size: 18, fill: K.mid }));
  parts.push(T(250, 798, "selos no ápice", { size: 18, fill: K.mid }));
  parts.push(`<circle cx="236" cy="728" r="4" fill="${K.face}"/><circle cx="236" cy="760" r="4" fill="${K.steel}"/><circle cx="236" cy="792" r="4" fill="${K.lit}"/>`);

  // ---- bottom-right panel: housing epitrochoid ---------------------------
  parts.push(`<rect x="506" y="616" width="420" height="248" rx="22" fill="url(#${uid}panel)" stroke="${K.line}" stroke-width="1.8"/>`);
  parts.push(T(530, 654, "CARCAÇA", { size: 21, fill: K.steelHi, mono: true, weight: 700, spacing: 1.4 }));
  parts.push(T(530, 678, "epitrocoidal · forma de oito", { size: 17, fill: K.mid }));
  const mR = 50;
  const mE = 9;
  const mcx = 614;
  const mcy = 782;
  parts.push(wankelAssembly({ uid, cx: mcx, cy: mcy, R: mR, E: mE, shaftTurns: 1.5, ringBolts: true, bolts: 4, counterweight: false, sealGlow: false }));
  parts.push(`<path d="${contourArc(mR, mE, 0, 360, mcx, mcy, 120)}" fill="none" stroke="${K.steelHi}" stroke-width="2.4" stroke-linecap="round" data-anim="flow" data-dash="8 14" data-flow="60" opacity="0.9"/>`);
  parts.push(T(700, 742, "2 lóbulos", { size: 18, fill: K.hi }));
  parts.push(T(700, 774, "parede em oito", { size: 18, fill: K.mid }));
  parts.push(T(700, 806, "câmaras entre", { size: 18, fill: K.mid }));
  parts.push(T(700, 834, "rotor e parede", { size: 18, fill: K.mid }));
  return parts.join("\n");
}

// ---------------------------------------------------------------------------
// Scene 3 — eccentric shaft: 1 rotor turn : 3 shaft turns : 3 explosions
// ---------------------------------------------------------------------------
function buildWkEccentricShaft({ uid }) {
  const parts = [];
  const cx = 500;
  const cy = 492;
  const R = 142;
  const E = 30;
  const t = R * 0.118;
  parts.push(wankelAssembly({ uid, cx, cy, R, E, shaftTurns: 3, guide: true, counterweight: true }));

  // "e" dimension between shaft axis and lobe centre (frame 0)
  parts.push(`<path d="M${cx} ${cy + 68} H${cx + E}" stroke="${K.cyan}" stroke-width="2"/>`);
  parts.push(`<path d="M${cx} ${cy + 62} V${cy + 74} M${cx + E} ${cy + 62} V${cy + 74}" stroke="${K.cyan}" stroke-width="2"/>`);
  parts.push(T(cx + E / 2, cy + 92, "e", { size: 19, fill: K.cyan, mono: true, anchor: "middle", weight: 700 }));
  parts.push(T(cx, 650, "e = excentricidade (centro do rotor ↔ centro do eixo)", { size: 16, fill: K.mid, anchor: "middle" }));
  parts.push(T(cx, 676, "órbita do rotor: bambolê em volta do eixo", { size: 16, fill: K.dim, anchor: "middle" }));

  // spark plug with 3 explosions per rotor revolution
  parts.push(sparkPlug({ uid, cx, cy, R, E, phiDeg: 284, scale: 0.95, period: 3, delay: 0.08, min: 0.06 }));
  parts.push(`<path d="M562 340 L548 360" stroke="${K.amberHi}" stroke-width="1.8" opacity="0.8"/>`);
  parts.push(T(566, 338, "VELA · 3 explosões", { size: 16, fill: K.amberHi, mono: true, weight: 700 }));

  // ---- dials ----
  const dial = (dx, dy, turns, color, big, cap1, cap2) => {
    const arr = [];
    arr.push(`<circle cx="${dx}" cy="${dy}" r="46" fill="${K.panel}" stroke="${K.line}" stroke-width="2"/>`);
    for (let i = 0; i < 12; i += 1) {
      const a = (i * Math.PI) / 6;
      arr.push(`<path d="M${fx(dx + Math.cos(a) * 38)} ${fx(dy + Math.sin(a) * 38)} L${fx(dx + Math.cos(a) * 44)} ${fx(dy + Math.sin(a) * 44)}" stroke="${K.steelLo}" stroke-width="2"/>`);
    }
    arr.push(`<circle cx="${dx}" cy="${dy}" r="40" fill="none" stroke="${color}" stroke-width="1.5" stroke-dasharray="5 7" opacity="0.7"/>`);
    arr.push(`<g data-anim="spin" data-cx="${dx}" data-cy="${dy}" data-turns="${turns}" data-direction="1"><path d="M${dx} ${dy} L${dx + 34} ${dy} L${dx + 26} ${dy - 5} L${dx + 26} ${dy + 5} Z" fill="${color}"/></g>`);
    arr.push(`<circle cx="${dx}" cy="${dy}" r="7" fill="${color}" stroke="${K.card}" stroke-width="2"/>`);
    arr.push(T(dx, dy + 72, big, { size: 26, fill: color, mono: true, weight: 700, anchor: "middle" }));
    arr.push(T(dx, dy + 96, cap1, { size: 16, fill: K.hi, mono: true, anchor: "middle", spacing: 1 }));
    arr.push(T(dx, dy + 117, cap2, { size: 15, fill: K.mid, anchor: "middle" }));
    return arr.join("");
  };
  parts.push(dial(146, 742, 1, K.face, "1×", "ROTOR", "1 volta"));
  parts.push(dial(854, 742, 3, K.steelHi, "3×", "EIXO", "3 voltas"));

  // ---- centre ratio card ----
  parts.push(`<rect x="246" y="690" width="508" height="156" rx="20" fill="url(#${uid}panel)" stroke="${K.line}" stroke-width="1.8"/>`);
  parts.push(T(500, 734, "1 VOLTA DO ROTOR = 3 VOLTAS DO EIXO", { size: 20, fill: K.hi, mono: true, weight: 700, anchor: "middle", spacing: 0.6 }));
  parts.push(T(500, 766, "eixo gira 3× mais rápido · relação 1 : 3", { size: 17, fill: K.mid, anchor: "middle" }));
  // three sequential explosion dots
  const dotX = [430, 500, 570];
  dotX.forEach((dx, i) => {
    parts.push(`<circle cx="${dx}" cy="798" r="11" fill="${K.orange}" ${pulseAttrs(i * 0.333, 3, 0.18)}/>`);
    parts.push(`<circle cx="${dx}" cy="798" r="18" fill="url(#${uid}glowAmber)" ${pulseAttrs(i * 0.333, 3, 0.25)}/>`);
  });
  parts.push(T(500, 832, "3 EXPLOSÕES POR VOLTA DO ROTOR", { size: 16, fill: K.amberHi, mono: true, anchor: "middle", spacing: 0.8, weight: 700 }));
  return parts.join("\n");
}

// ---------------------------------------------------------------------------
// Scene 4 — four strokes in three chambers
// ---------------------------------------------------------------------------
function buildWkFourStrokes({ uid }) {
  const parts = [];
  const cx = 500;
  const cy = 528;
  const R = 155;
  const E = 29;
  const t = R * 0.118;
  parts.push(wankelAssembly({ uid, cx, cy, R, E, shaftTurns: 1.5, guide: false }));

  // phase arcs along the housing contour (drawn over the inner edge)
  parts.push(phaseArc({ uid, cx, cy, R, E, phi0: 158, phi1: 228, color: K.blue, flowColor: "#BBD9FF", delay: 0.0, period: 2.4, min: 0.6, width: 13, speed: 64 }));
  parts.push(phaseArc({ uid, cx, cy, R, E, phi0: 238, phi1: 286, color: K.green, flowColor: "#D8FFD2", delay: 0.2, period: 2.4, min: 0.6, width: 13, speed: 64 }));
  parts.push(phaseArc({ uid, cx, cy, R, E, phi0: 298, phi1: 356, color: K.orange, flowColor: "#FFE0BD", delay: 0.4, period: 2.4, min: 0.68, width: 14, speed: 72 }));
  parts.push(phaseArc({ uid, cx, cy, R, E, phi0: 4, phi1: 52, color: K.violet, flowColor: "#EDE1FF", delay: 0.6, period: 2.4, min: 0.6, width: 13, speed: 60 }));

  // ports (windows cut through the housing ring)
  parts.push(portSlot({ cx, cy, R, E, phiDeg: 212, color: K.blue, width: 46 }));
  parts.push(portSlot({ cx, cy, R, E, phiDeg: 36, color: K.violet, width: 46 }));
  parts.push(portStreams({ cx, cy, R, E, phiDeg: 212, color: K.blue, inward: true, count: 2, spread: 22, reach: 78, speed: 75 }));
  parts.push(portStreams({ cx, cy, R, E, phiDeg: 36, color: K.violet, inward: false, count: 2, spread: 22, reach: 78, speed: 62 }));
  parts.push(T(96, 446, "ADMISSÃO", { size: 19, fill: K.blue, mono: true, weight: 700, spacing: 1.2 }));
  parts.push(T(96, 470, "mistura ar + combustível", { size: 15, fill: K.mid }));
  parts.push(T(96, 492, "pela janela, sem válvula", { size: 15, fill: K.mid }));
  parts.push(T(712, 560, "EXAUSTÃO", { size: 19, fill: K.violet, mono: true, weight: 700, spacing: 1.2 }));
  parts.push(T(712, 584, "gases queimados", { size: 15, fill: K.mid }));
  parts.push(T(712, 606, "saem pela janela", { size: 15, fill: K.mid }));

  // spark plug
  parts.push(sparkPlug({ uid, cx, cy, R, E, phiDeg: 296, scale: 0.95, period: 3, delay: 0.08, min: 0.08 }));
  parts.push(`<path d="M602 350 L584 362" stroke="${K.amberHi}" stroke-width="1.8" opacity="0.8"/>`);
  parts.push(T(606, 342, "VELA", { size: 18, fill: K.amberHi, mono: true, weight: 700, spacing: 1.2 }));

  // numbered badges at arc midpoints
  parts.push(phaseBadge({ cx, cy, R, E, phiDeg: 196, n: 1, color: K.blue, size: 14 }));
  parts.push(phaseBadge({ cx, cy, R, E, phiDeg: 256, n: 2, color: K.green, size: 14 }));
  parts.push(phaseBadge({ cx, cy, R, E, phiDeg: 328, n: 3, color: K.orange, size: 14 }));
  parts.push(phaseBadge({ cx, cy, R, E, phiDeg: 28, n: 4, color: K.violet, size: 14 }));

  // "sem válvulas" tag
  parts.push(`<rect x="80" y="244" width="262" height="40" rx="12" fill="${K.panel}" stroke="${K.blue}" stroke-width="1.8"/>`);
  parts.push(T(211, 270, "SEM VÁLVULAS DE ADMISSÃO", { size: 13.5, fill: K.blue, mono: true, weight: 700, anchor: "middle", spacing: 0.4 }));

  // bottom legend: 4 phases
  const legend = [
    { x: 84, color: K.blue, n: "1", name: "ADMISSÃO", sub: "entra mistura" },
    { x: 292, color: K.green, n: "2", name: "COMPRESSÃO", sub: "volume diminui" },
    { x: 500, color: K.orange, n: "3", name: "COMBUSTÃO", sub: "vela acende" },
    { x: 708, color: K.violet, n: "4", name: "EXAUSTÃO", sub: "saem gases" },
  ];
  legend.forEach((lg, i) => {
    parts.push(`<g ${pulseAttrs(i * 0.25, 2.4, 0.72)}>`);
    parts.push(`<rect x="${lg.x}" y="792" width="196" height="96" rx="16" fill="${K.panel}" stroke="${K.line}" stroke-width="1.6"/>`);
    parts.push(`<rect x="${lg.x}" y="792" width="196" height="8" rx="4" fill="${lg.color}"/>`);
    parts.push(`<circle cx="${lg.x + 26}" cy="826" r="13" fill="${lg.color}"/>`);
    parts.push(`<text x="${lg.x + 26}" y="831" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="15" font-weight="700" fill="${K.deeper}">${lg.n}</text>`);
    parts.push(T(lg.x + 48, 831, lg.name, { size: 16, fill: K.hi, mono: true, weight: 700, spacing: 0.4 }));
    parts.push(T(lg.x + 16, 866, lg.sub, { size: 15, fill: K.mid }));
    parts.push(`</g>`);
  });
  parts.push(T(500, 770, "AS TRÊS CÂMARAS TRABALHAM AO MESMO TEMPO, EM FASES DIFERENTES", { size: 14, fill: K.dim, mono: true, anchor: "middle", spacing: 0.8 }));
  return parts.join("\n");
}

// ---------------------------------------------------------------------------
// Scene 5 — Wankel vs piston comparison
// ---------------------------------------------------------------------------
function buildWkVersusPiston({ uid }) {
  const parts = [];

  // left panel: conventional piston engine (reference only)
  parts.push(`<rect x="74" y="238" width="404" height="480" rx="22" fill="url(#${uid}panel)" stroke="${K.line}" stroke-width="1.8"/>`);
  parts.push(T(96, 276, "CONVENCIONAL", { size: 20, fill: K.steelHi, mono: true, weight: 700, spacing: 1.2 }));
  parts.push(T(96, 300, "pistão · biela · virabrequim", { size: 15, fill: K.mid }));

  const ex = 228;
  // cylinder walls + head
  parts.push(`<rect x="${ex - 62}" y="330" width="124" height="270" rx="10" fill="#0B121B" stroke="${K.steelLo}" stroke-width="2"/>`);
  parts.push(`<rect x="${ex - 74}" y="316" width="148" height="22" rx="8" fill="url(#${uid}ring)" stroke="#0A0F16" stroke-width="2"/>`);
  parts.push(`<rect x="${ex - 74}" y="330" width="16" height="264" rx="6" fill="url(#${uid}ring)" stroke="#0A0F16" stroke-width="1.6"/>`);
  parts.push(`<rect x="${ex + 58}" y="330" width="16" height="264" rx="6" fill="url(#${uid}ring)" stroke="#0A0F16" stroke-width="1.6"/>`);
  // valves + ports hint
  parts.push(`<path d="M${ex - 40} 328 V310 M${ex - 52} 326 L${ex - 40} 310 L${ex - 28} 326" fill="none" stroke="${K.blue}" stroke-width="3" stroke-linecap="round"/>`);
  parts.push(`<path d="M${ex + 40} 328 V310 M${ex + 28} 326 L${ex + 40} 310 L${ex + 52} 326" fill="none" stroke="${K.violet}" stroke-width="3" stroke-linecap="round"/>`);
  // crankcase
  parts.push(`<circle cx="${ex}" cy="592" r="52" fill="#0B121B" stroke="${K.steelLo}" stroke-width="2" stroke-dasharray="6 6" opacity="0.9"/>`);

  // piston + conrod (oscillate) — slider driven by the crank pin (radius 30)
  const crankY = 592;
  const RC = 30;
  const amp = RC;
  const pistonParts = [];
  pistonParts.push(`<rect x="${ex - 46}" y="-32" width="92" height="62" rx="7" fill="url(#${uid}shaft)" stroke="#0E1622" stroke-width="2.2"/>`);
  pistonParts.push(`<path d="M${ex - 44} -21 H${ex + 44} M${ex - 44} -12 H${ex + 44}" stroke="#233044" stroke-width="3"/>`);
  pistonParts.push(`<circle cx="${ex}" cy="0" r="9" fill="#16202E" stroke="#8FA3BF" stroke-width="2"/>`);
  // connecting rod down to a slotted big end that rides on the crank pin
  const pistonGroupY = 420;
  const slotY = crankY - pistonGroupY;
  pistonParts.push(`<rect x="${ex - 9}" y="4" width="18" height="${slotY - 38}" rx="7" fill="url(#${uid}shaft)" stroke="#0E1622" stroke-width="2"/>`);
  pistonParts.push(`<circle cx="${ex}" cy="${slotY}" r="30" fill="none" stroke="url(#${uid}shaft)" stroke-width="13"/>`);
  pistonParts.push(`<rect x="${ex - 42}" y="${slotY - 13}" width="84" height="26" rx="13" fill="${K.panel2}" stroke="${K.steel}" stroke-width="2.4"/>`);
  pistonParts.push(`<rect x="${ex - 34}" y="${slotY - 6}" width="68" height="12" rx="6" fill="${K.deeper}"/>`);
  parts.push(`<g data-anim="oscillate" data-axis="y" data-amp="${amp}" data-turns="3"><g transform="translate(0 ${pistonGroupY})">${pistonParts.join("")}</g></g>`);

  // crankshaft (spin) with pin at radius RC
  const crankParts = [];
  crankParts.push(`<circle cx="${ex}" cy="${crankY}" r="${RC + 8}" fill="url(#${uid}lobe)" stroke="#4A2C08" stroke-width="2.4"/>`);
  crankParts.push(`<circle cx="${ex}" cy="${crankY}" r="9" fill="#16202E" stroke="#8FA3BF" stroke-width="2"/>`);
  crankParts.push(`<circle cx="${ex + RC}" cy="${crankY}" r="8" fill="#FFE7B4" stroke="#4A2C08" stroke-width="2"/>`);
  crankParts.push(`<circle cx="${ex - RC}" cy="${crankY}" r="14" fill="url(#${uid}shaft)" stroke="#16202E" stroke-width="1.6"/>`);
  parts.push(`<g data-anim="spin" data-cx="${ex}" data-cy="${crankY}" data-turns="3" data-direction="1">${crankParts.join("")}</g>`);

  // vibration marks
  parts.push(`<path d="M${ex + 84} 356 l10 -8 l-4 14 l12 -9" fill="none" stroke="${K.red}" stroke-width="2.4" stroke-linecap="round" ${pulseAttrs(0.1, 3, 0.25)}/>`);
  parts.push(`<path d="M${ex + 84} 380 l10 -8 l-4 14 l12 -9" fill="none" stroke="${K.red}" stroke-width="2.4" stroke-linecap="round" ${pulseAttrs(0.55, 3, 0.25)}/>`);

  // labels inside left panel
  parts.push(leader([ex + 44, 402], [346, 398], K.steelHi));
  parts.push(T(356, 394, "PISTÃO", { size: 16, fill: K.hi, mono: true, weight: 700 }));
  parts.push(T(356, 414, "vai e volta", { size: 14, fill: K.mid }));
  parts.push(leader([ex + 4, 500], [346, 492], K.steelHi));
  parts.push(T(356, 488, "BIELA", { size: 16, fill: K.hi, mono: true, weight: 700 }));
  parts.push(T(356, 508, "inclina", { size: 14, fill: K.mid }));
  parts.push(leader([ex + 34, 602], [346, 588], K.steelHi));
  parts.push(T(356, 584, "VIRABREQUIM", { size: 16, fill: K.hi, mono: true, weight: 700 }));
  parts.push(T(356, 604, "giro + vibração", { size: 14, fill: K.mid }));
  parts.push(T(96, 660, "MOVIMENTO ALTERNATIVO", { size: 15, fill: K.red, mono: true, weight: 700, spacing: 0.8 }));
  parts.push(T(96, 686, "pistão para, inverte e volta", { size: 15, fill: K.mid }));

  // right panel: Wankel
  parts.push(`<rect x="522" y="238" width="404" height="480" rx="22" fill="url(#${uid}panel)" stroke="${K.face}" stroke-width="2"/>`);
  parts.push(T(546, 276, "WANKEL", { size: 20, fill: K.face, mono: true, weight: 700, spacing: 1.2 }));
  parts.push(T(546, 300, "1 rotor · 3 câmaras", { size: 15, fill: K.mid }));
  const wx = 704;
  const wy = 480;
  parts.push(wankelAssembly({ uid, cx: wx, cy: wy, R: 78, E: 14, shaftTurns: 1.5, ringBolts: true, bolts: 4, counterweight: false }));
  parts.push(T(546, 344, "ROTOR", { size: 16, fill: K.hi, mono: true, weight: 700 }));
  parts.push(T(546, 366, "sem biela", { size: 14, fill: K.mid }));
  parts.push(leader([562, 386], [wx - 32, wy + 20], K.face));
  parts.push(T(900, 350, "EIXO", { size: 16, fill: K.hi, mono: true, weight: 700, anchor: "end" }));
  parts.push(T(900, 372, "1 : 3", { size: 14, fill: K.face, mono: true, weight: 700, anchor: "end" }));
  parts.push(leader([846, 364], [wx + 5, wy + 5], K.steelHi));
  // smooth rotation wave
  const wave = [];
  for (let i = 0; i <= 40; i += 1) {
    const x = 548 + (i / 40) * 340;
    const y = 636 + Math.sin((i / 40) * Math.PI * 4) * 12;
    wave.push([x, y]);
  }
  parts.push(`<path d="${polyline(wave, false)}" fill="none" stroke="${K.steelLo}" stroke-width="5" stroke-linecap="round"/>`);
  parts.push(`<path d="${polyline(wave, false)}" fill="none" stroke="${K.face}" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="12 12" data-anim="flow" data-dash="12 12" data-flow="60"/>`);
  parts.push(T(546, 676, "GIRO CONTÍNUO, SEM INVERSÃO", { size: 15, fill: K.face, mono: true, weight: 700, spacing: 0.6 }));
  parts.push(T(546, 700, "menos peças · mais suave", { size: 15, fill: K.mid }));

  // metric cards
  const cards = [
    { x: 74, y: 738, label: "MENOS PEÇAS MÓVEIS", sub: "sem bielas nem virabrequim", delay: 0.0 },
    { x: 522, y: 738, label: "MAIS SUAVE E LEVE", sub: "só movimento rotativo", delay: 0.25 },
    { x: 74, y: 822, label: "MAIS POTÊNCIA E TORQUE", sub: "que um convencional de mesma cilindrada", delay: 0.5 },
    { x: 522, y: 822, value: "8.000+", label: "RPM", sub: "alta rotação", delay: 0.75 },
  ];
  cards.forEach((cd) => parts.push(metricCard({ ...cd, w: 404, h: 74, accent: cd.value ? K.face : K.face, period: 3.2 })));
  return parts.join("\n");
}

// ---------------------------------------------------------------------------
// Scene 6 — disadvantages: apex seals, consumption, HC emissions
// ---------------------------------------------------------------------------
function buildWkDisadvantages({ uid }) {
  const parts = [];
  const cx = 500;
  const cy = 430;
  const R = 116;
  const E = 22;
  const t = R * 0.118;
  const sealPulse = [
    { delay: 0.0, period: 2.2, min: 0.3 },
    { delay: 0.33, period: 2.2, min: 0.3 },
    { delay: 0.66, period: 2.2, min: 0.3 },
  ];
  parts.push(wankelAssembly({ uid, cx, cy, R, E, shaftTurns: 1.5, sealGlow: true, sealPulse }));

  // oil micro-injection into the intake side + HC out of exhaust side
  parts.push(portSlot({ cx, cy, R, E, phiDeg: 212, color: K.blue, width: 38 }));
  parts.push(portSlot({ cx, cy, R, E, phiDeg: 34, color: K.violet, width: 38 }));
  parts.push(portStreams({ cx, cy, R, E, phiDeg: 212, color: K.blue, inward: true, count: 2, spread: 16, reach: 58, speed: 66, width: 2.6 }));
  parts.push(portStreams({ cx, cy, R, E, phiDeg: 34, color: K.violet, inward: false, count: 2, spread: 16, reach: 58, speed: 56, width: 2.6 }));

  // oil droplets (amber) entering with the mixture
  for (let i = 0; i < 4; i += 1) {
    parts.push(`<circle cx="${fx(318 + i * 9)}" cy="${fx(360 + i * 26)}" r="5" fill="${K.face}" ${pulseAttrs(i * 0.25, 2.6, 0.25)}/>`);
  }
  parts.push(T(82, 440, "ÓLEO INJETADO", { size: 17, fill: K.face, mono: true, weight: 700, spacing: 0.8 }));
  parts.push(T(82, 464, "lubrifica os selos", { size: 15, fill: K.mid }));
  parts.push(leader([242, 448], [308, 424], K.face));

  parts.push(T(720, 514, "HC NÃO QUEIMADOS", { size: 17, fill: K.violet, mono: true, weight: 700, spacing: 0.8 }));
  parts.push(T(720, 538, "saem pelo escape", { size: 15, fill: K.mid }));
  parts.push(leader([714, 520], [656, 548], K.violet));

  parts.push(T(96, 262, "SELOS DO ÁPICE", { size: 18, fill: K.red, mono: true, weight: 700, spacing: 1 }));
  parts.push(T(96, 286, "atrito + alta temperatura", { size: 15, fill: K.mid }));
  parts.push(leader([240, 310], [cx - 52, cy - 52], K.red));

  // ---- bottom-left panel: apex seal zoom ----
  parts.push(`<rect x="74" y="566" width="420" height="308" rx="22" fill="url(#${uid}panel)" stroke="${K.line}" stroke-width="1.8"/>`);
  parts.push(T(98, 602, "SELO DO ÁPICE", { size: 20, fill: K.red, mono: true, weight: 700, spacing: 1.2 }));
  parts.push(T(98, 626, "desgaste por atrito e calor", { size: 15, fill: K.mid }));

  const zx = 172;
  const zy = 750;
  parts.push(`<circle cx="${zx}" cy="${zy}" r="72" fill="#0A1018" stroke="${K.steelLo}" stroke-width="2.4"/>`);
  // housing wall (top arc) + rotor body (bottom) + seal bridging the gap
  parts.push(`<path d="M${zx - 60} ${zy + 8} Q${zx} ${zy - 72} ${zx + 60} ${zy + 8}" fill="none" stroke="url(#${uid}ring)" stroke-width="18" stroke-linecap="round"/>`);
  parts.push(`<path d="M${zx - 52} ${zy - 4} Q${zx} ${zy - 62} ${zx + 52} ${zy - 4}" fill="none" stroke="${K.steelHi}" stroke-width="1.8" opacity="0.65"/>`);
  parts.push(`<path d="M${zx - 58} ${zy + 58} Q${zx} ${zy - 10} ${zx + 58} ${zy + 58} Z" fill="url(#${uid}rotor)" stroke="#3B2708" stroke-width="2"/>`);
  parts.push(`<path d="M${zx - 48} ${zy + 44} Q${zx} ${zy - 6} ${zx + 48} ${zy + 44}" fill="none" stroke="${K.amberHi}" stroke-width="1.6" opacity="0.5"/>`);
  parts.push(`<rect x="${zx - 11}" y="${zy - 34}" width="22" height="62" rx="4" fill="#FFB199" stroke="#C2410C" stroke-width="2"/>`);
  parts.push(`<rect x="${zx - 7}" y="${zy - 29}" width="14" height="52" rx="2" fill="#FF5A36" ${pulseAttrs(0.1, 2, 0.3)}/>`);
  // sparks + heat
  for (let i = 0; i < 5; i += 1) {
    const a = -152 + i * 16;
    const r1 = 46;
    const r2 = 54;
    parts.push(`<path d="M${fx(zx + Math.cos((a * Math.PI) / 180) * r1)} ${fx(zy - 8 + Math.sin((a * Math.PI) / 180) * r1)} L${fx(zx + Math.cos((a * Math.PI) / 180) * r2)} ${fx(zy - 8 + Math.sin((a * Math.PI) / 180) * r2)}" stroke="${K.orange}" stroke-width="2.4" stroke-linecap="round" ${pulseAttrs(i * 0.12, 2.2, 0.2)}/>`);
  }
  parts.push(`<circle cx="${zx}" cy="${zy - 26}" r="32" fill="url(#${uid}glowRed)" ${pulseAttrs(0.05, 2.2, 0.3)}/>`);
  parts.push(T(zx, zy + 90, "corte ampliado", { size: 12, fill: K.dim, mono: true, anchor: "middle" }));

  // wear gauge
  parts.push(T(262, 700, "DESGASTE DO SELO", { size: 15, fill: K.mid, mono: true, spacing: 0.6 }));
  parts.push(`<rect x="262" y="714" width="206" height="16" rx="8" fill="${K.deeper}" stroke="${K.line}" stroke-width="1.4"/>`);
  parts.push(`<rect x="262" y="714" width="164" height="16" rx="8" fill="url(#${uid}barRed)" ${pulseAttrs(0.2, 2.6, 0.65)}/>`);
  parts.push(T(262, 752, "CRÍTICO", { size: 14, fill: K.red, mono: true, weight: 700 }));
  parts.push(T(468, 752, "alta manutenção", { size: 13.5, fill: K.mid, anchor: "end" }));
  parts.push(T(262, 786, "· temperatura alta", { size: 15, fill: K.mid }));
  parts.push(T(262, 812, "· atrito constante", { size: 15, fill: K.mid }));
  parts.push(T(262, 838, "· durabilidade menor", { size: 15, fill: K.mid }));

  // ---- bottom-right panel: consumption + emissions ----
  parts.push(`<rect x="506" y="566" width="420" height="308" rx="22" fill="url(#${uid}panel)" stroke="${K.line}" stroke-width="1.8"/>`);
  parts.push(T(530, 602, "CONSUMO · EMISSÕES", { size: 20, fill: K.face, mono: true, weight: 700, spacing: 1.2 }));
  parts.push(T(530, 626, "queima longa e incompleta", { size: 15, fill: K.mid }));

  const rows = [
    { yy: 656, barH: 16, label: "COMBUSTÍVEL", bar: "url(#" + uid + "barAmber)", pct: 0.74, note: "consome mais que um motor a pistão", delay: 0.0 },
    { yy: 730, barH: 14, label: "ÓLEO", bar: "url(#" + uid + "barAmber)", pct: 0.42, note: "consumo de óleo para lubrificar os selos", delay: 0.25 },
    { yy: 804, barH: 16, label: "HIDROCARBONETOS (HC)", bar: "url(#" + uid + "barViolet)", pct: 0.68, note: "não queimados no escape", delay: 0.5 },
  ];
  rows.forEach((rw) => {
    parts.push(T(530, rw.yy, rw.label, { size: 16, fill: K.hi, mono: true, weight: 700, spacing: 0.5 }));
    parts.push(`<rect x="530" y="${rw.yy + 12}" width="372" height="${rw.barH}" rx="${rw.barH / 2}" fill="${K.deeper}" stroke="${K.line}" stroke-width="1.4"/>`);
    parts.push(`<rect x="530" y="${rw.yy + 12}" width="${fx(372 * rw.pct)}" height="${rw.barH}" rx="${rw.barH / 2}" fill="${rw.bar}" ${pulseAttrs(rw.delay, 2.6, 0.7)}/>`);
    parts.push(T(530, rw.yy + 50, rw.note, { size: 15, fill: K.mid }));
  });
  // droplet stream next to the oil label
  for (let i = 0; i < 6; i += 1) {
    parts.push(`<circle cx="${fx(624 + i * 24)}" cy="724" r="4.4" fill="${K.amberHi}" ${pulseAttrs(i * 0.14, 2.4, 0.2)}/>`);
  }
  return parts.join("\n");
}

// ---------------------------------------------------------------------------
// Scene 7 — conclusion: Wankel today (RX-8 2012 → hybrid range extender)
// ---------------------------------------------------------------------------
function buildWkRecap({ uid }) {
  const parts = [];

  // ---- panel 1: 1 rotor / 3 chambers / 4 strokes -------------------------
  parts.push(`<rect x="74" y="246" width="300" height="318" rx="22" fill="url(#${uid}panel)" stroke="${K.line}" stroke-width="1.8"/>`);
  parts.push(T(98, 282, "1 ROTOR · 3 CÂMARAS", { size: 17, fill: K.face, mono: true, weight: 700, spacing: 0.8 }));
  parts.push(T(98, 306, "4 tempos simultâneos", { size: 15, fill: K.mid }));
  parts.push(wankelAssembly({ uid, cx: 224, cy: 434, R: 82, E: 15, shaftTurns: 1.5, ringBolts: true, bolts: 4, counterweight: true }));
  parts.push(T(224, 536, "ROTOR EM CORTE", { size: 13, fill: K.dim, mono: true, anchor: "middle", spacing: 1 }));

  // ---- panel 2: RX-8 until 2012 -----------------------------------------
  parts.push(`<rect x="392" y="246" width="534" height="318" rx="22" fill="url(#${uid}panel)" stroke="${K.line}" stroke-width="1.8"/>`);
  parts.push(T(416, 282, "RX-8 · ATÉ 2012", { size: 19, fill: K.steelHi, mono: true, weight: 700, spacing: 1 }));
  parts.push(T(416, 306, "último Wankel de produção em massa", { size: 15, fill: K.mid }));

  // simple coupe silhouette (side view)
  const carX = 430;
  const carY = 448;
  parts.push(`<g transform="translate(${carX} ${carY})">`);
  parts.push(`<path d="M6 52 C10 36 34 30 70 28 L128 26 C158 8 200 2 244 4 C286 6 316 18 348 24 C392 32 428 40 444 50 C450 55 448 64 438 66 L18 66 C4 66 0 60 6 52 Z" fill="url(#${uid}ring)" stroke="#0A0F16" stroke-width="2.4"/>`);
  parts.push(`<path d="M140 24 C168 8 204 6 242 8 C276 10 300 20 324 24 Z" fill="#0B121B" stroke="${K.steelLo}" stroke-width="2"/>`);
  parts.push(`<path d="M118 46 H330" stroke="${K.steelLo}" stroke-width="2" opacity="0.8"/>`);
  parts.push(`<rect x="330" y="36" width="34" height="8" rx="4" fill="${K.amberHi}" ${pulseAttrs(0.1, 2.6, 0.3)}/>`);
  // wheels with spinning spokes
  [[104, 64], [352, 64]].forEach(([wx, wy]) => {
    parts.push(`<circle cx="${wx}" cy="${wy}" r="27" fill="#0B1119" stroke="${K.steelLo}" stroke-width="3"/>`);
    parts.push(`<g data-anim="spin" data-cx="${wx}" data-cy="${wy}" data-turns="3" data-direction="1">`);
    parts.push(`<circle cx="${wx}" cy="${wy}" r="12" fill="url(#${uid}shaft)" stroke="#16202E" stroke-width="1.5"/>`);
    for (let i = 0; i < 5; i += 1) {
      const a = (i * Math.PI * 2) / 5;
      parts.push(`<path d="M${fx(wx + Math.cos(a) * 12)} ${fx(wy + Math.sin(a) * 12)} L${fx(wx + Math.cos(a) * 24)} ${fx(wy + Math.sin(a) * 24)}" stroke="${K.steelHi}" stroke-width="2.4" stroke-linecap="round"/>`);
    }
    parts.push(`</g>`);
  });
  parts.push(`<path d="M-2 92 H464" stroke="${K.steelLo}" stroke-width="2" stroke-dasharray="10 10" opacity="0.65"/>`);
  parts.push(`</g>`);
  // timeline 2012 → hoje
  parts.push(`<path d="M416 540 H900" stroke="${K.line}" stroke-width="2"/>`);
  parts.push(`<path d="M416 540 H900" stroke="${K.face}" stroke-width="2.4" stroke-dasharray="8 14" data-anim="flow" data-dash="8 14" data-flow="48"/>`);
  parts.push(`<circle cx="416" cy="540" r="7" fill="${K.steelHi}"/>`);
  parts.push(`<circle cx="900" cy="540" r="8" fill="${K.face}" ${pulseAttrs(0.2, 2.4, 0.4)}/>`);
  parts.push(T(416, 530, "2012", { size: 15, fill: K.steelHi, mono: true, weight: 700 }));
  parts.push(T(900, 530, "HOJE", { size: 15, fill: K.face, mono: true, weight: 700, anchor: "end" }));

  // ---- bottom panel: hybrid range extender --------------------------------
  parts.push(`<rect x="74" y="586" width="852" height="288" rx="22" fill="url(#${uid}panel)" stroke="${K.line}" stroke-width="1.8"/>`);
  parts.push(T(98, 622, "HOJE · GERADOR AUXILIAR EM HÍBRIDOS (RANGE EXTENDER)", { size: 17, fill: K.face, mono: true, weight: 700, spacing: 0.8 }));

  const boxes = [
    { x: 100, w: 172, title: "WANKEL", caption: "gerador" },
    { x: 328, w: 168, title: "BATERIA", caption: "carrega" },
    { x: 552, w: 176, title: "MOTOR", caption: "elétrico" },
    { x: 784, w: 116, title: "RODAS", caption: "tração" },
  ];
  const by = 646;
  const bh = 152;
  boxes.forEach((b) => {
    parts.push(`<rect x="${b.x}" y="${by}" width="${b.w}" height="${bh}" rx="16" fill="#0E151F" stroke="${K.line}" stroke-width="1.6"/>`);
    parts.push(T(b.x + b.w / 2, by + 28, b.title, { size: 17, fill: K.hi, mono: true, weight: 700, anchor: "middle", spacing: 1 }));
    parts.push(T(b.x + b.w / 2, by + bh - 14, b.caption, { size: 14, fill: K.mid, anchor: "middle" }));
  });
  // box 1 icon: mini Wankel generator
  parts.push(wankelAssembly({ uid, cx: 186, cy: 728, R: 34, E: 6, shaftTurns: 1.5, ringBolts: false, counterweight: false }));
  // box 2 icon: battery with pulsing cells
  parts.push(`<rect x="368" y="698" width="88" height="58" rx="9" fill="#0B121B" stroke="${K.steelHi}" stroke-width="2.4"/>`);
  parts.push(`<rect x="456" y="716" width="9" height="22" rx="3" fill="${K.steelHi}"/>`);
  for (let i = 0; i < 3; i += 1) {
    parts.push(`<rect x="${378 + i * 25}" y="708" width="18" height="38" rx="4" fill="${K.green}" ${pulseAttrs(i * 0.22, 2.4, 0.35)}/>`);
  }
  // box 3 icon: electric motor (rotor spinning)
  parts.push(`<circle cx="640" cy="728" r="38" fill="#0B121B" stroke="${K.steelHi}" stroke-width="2.4"/>`);
  parts.push(`<g data-anim="spin" data-cx="640" data-cy="728" data-turns="3" data-direction="1">`);
  parts.push(`<circle cx="640" cy="728" r="22" fill="none" stroke="${K.blue}" stroke-width="3" stroke-dasharray="10 8"/>`);
  parts.push(`<circle cx="640" cy="728" r="12" fill="url(#${uid}shaft)" stroke="#16202E" stroke-width="1.5"/>`);
  parts.push(`<rect x="652" y="721" width="14" height="14" rx="3" fill="${K.blue}"/>`);
  parts.push(`</g>`);
  parts.push(T(640, 706, "M", { size: 16, fill: K.blue, mono: true, weight: 700, anchor: "middle" }));
  // box 4 icon: driven wheels spinning
  [[810, 742], [868, 742]].forEach(([wx, wy]) => {
    parts.push(`<circle cx="${wx}" cy="${wy}" r="22" fill="#0B121B" stroke="${K.steelHi}" stroke-width="2.4"/>`);
    parts.push(`<g data-anim="spin" data-cx="${wx}" data-cy="${wy}" data-turns="3" data-direction="1">`);
    parts.push(`<path d="M${wx - 16} ${wy} H${wx + 16} M${wx} ${wy - 16} V${wy + 16}" stroke="${K.steelHi}" stroke-width="2.4" stroke-linecap="round"/>`);
    parts.push(`<circle cx="${wx}" cy="${wy}" r="6" fill="${K.face}"/>`);
    parts.push(`</g>`);
  });
  // arrows between boxes (flow)
  const linkY = 722;
  parts.push(arrow(276, linkY, 322, linkY, { stroke: K.face, width: 3.2, dash: "8 10", speed: 70 }));
  parts.push(arrow(500, linkY, 546, linkY, { stroke: K.green, width: 3.2, dash: "8 10", speed: 70 }));
  parts.push(arrow(732, linkY, 778, linkY, { stroke: K.blue, width: 3.2, dash: "8 10", speed: 70 }));
  parts.push(T(500, 856, "O Wankel vira gerador: carrega a bateria que move o motor elétrico.", { size: 16, fill: K.mid, anchor: "middle" }));
  return parts.join("\n");
}

// ---------------------------------------------------------------------------
// public builder
// ---------------------------------------------------------------------------
export function buildWankelSvg({ title = "", subtitle = "", bullets = [], sceneNumber = "01", variant = "", eyebrow = "DIAGRAMA TÉCNICO" }) {
  void bullets;
  const num = Number(String(sceneNumber).replace(/\D/g, "")) || 1;
  const uid = `wk${num}`;
  const configs = {
    hook: { eyebrow: "MOTOR ROTATIVO · CORTE TRANSVERSAL", title: "Motor Wankel", subtitle: "Sem pistões: um rotor triangular gira dentro de uma carcaça em forma de oito.", footer: "ROTOR DE REULEAUX · CARCAÇA EPITROCOIDAL", build: buildWkHook },
    rotor_housing: { eyebrow: "GEOMETRIA · ROTOR + CARCAÇA", title: "Rotor e carcaça", subtitle: "Reuleaux de lados convexos girando dentro de uma carcaça epitrocoidal.", footer: "CURVA EPITROCOIDAL · RAIO GERADOR R · EXCENTRICIDADE e", build: buildWkRotorHousing },
    eccentric_shaft: { eyebrow: "CINEMÁTICA · EIXO EXCÊNTRICO", title: "Eixo excêntrico", subtitle: "O rotor gira em volta do eixo como um bambolê: 1 volta do rotor para 3 do eixo.", footer: "RELAÇÃO 1 : 3 · 3 EXPLOSÕES POR VOLTA DO ROTOR", build: buildWkEccentricShaft },
    four_strokes: { eyebrow: "CICLO · QUATRO TEMPOS", title: "4 tempos, 3 câmaras", subtitle: "Admissão, compressão, combustão e exaustão ao mesmo tempo, em fases diferentes.", footer: "JANELAS NO LUGAR DE VÁLVULAS · TRÊS CÂMARAS EM FASES DISTINTAS", build: buildWkFourStrokes },
    vs_piston: { eyebrow: "COMPARATIVO · WANKEL × PISTÃO", title: "Wankel x motor a pistão", subtitle: "Sem bielas: menos peças, giro mais suave e mais potência que um convencional de mesma cilindrada.", footer: "PISTÃO: REFERÊNCIA DE COMPARAÇÃO · MECANISMO PRINCIPAL: WANKEL", build: buildWkVersusPiston },
    disadvantages: { eyebrow: "CUSTOS DO PROJETO · DESVANTAGENS", title: "Desvantagens", subtitle: "Queima longa e selos no ápice: mais consumo, mais HC e desgaste rápido.", footer: "SELOS DO ÁPICE · CONSUMO DE ÓLEO · HIDROCARBONETOS NÃO QUEIMADOS", build: buildWkDisadvantages },
    recap: { eyebrow: "CONCLUSÃO · WANKEL HOJE", title: "Wankel hoje", subtitle: "1 rotor, 3 câmaras, 4 tempos: do RX-8 (até 2012) ao gerador auxiliar em híbridos.", footer: "MAZDA RX-8 ATÉ 2012 · RETORNO COMO RANGE EXTENDER EM HÍBRIDOS", build: buildWkRecap },
  };
  const order = ["hook", "rotor_housing", "eccentric_shaft", "four_strokes", "vs_piston", "disadvantages", "recap"];
  const key = configs[variant] ? variant : order[Math.min(Math.max(num, 1), order.length) - 1];
  const cfg = configs[key];
  const parts = shell({ uid, eyebrow: cfg.eyebrow, title: cfg.title, subtitle: cfg.subtitle, footerLeft: cfg.footer, footerRight: `MOTOR WANKEL · ${String(num).padStart(2, "0")}` });
  parts.push(cfg.build({ uid, title, subtitle, sceneNumber, bullets }));
  void eyebrow;
  void title;
  void subtitle;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000" role="img" aria-label="${escapeXml(cfg.title)}">\n${parts.join("\n")}\n</svg>\n`;
}
