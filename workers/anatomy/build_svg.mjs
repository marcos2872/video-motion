// Anatomy skill illustration: isometric cutaway of the piston-crank rig.
// Deterministic: same inputs always produce the same standalone SVG.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../../skills/anatomy/kit/iso-kit.mjs";
import * as G from "../../skills/anatomy/kit/lathe.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const outArg = process.argv[2];
const outPath = outArg ? resolve(outArg) : join(HERE, "../../projects/demo-phase0/artifacts/svg/piston_rig.svg");
const theme = JSON.parse(readFileSync(join(HERE, "../../templates/visual-themes/phase0.json"), "utf8")).colors;

const WIDTH = 1000;
const HEIGHT = 1000;
const PLANE_Z = 60;

const BASE = { x: -120, y: -60, w: 240, d: 300, r: 14 };
const P = k.fitProjection(
  [
    ...k.boxCorners(BASE, -7, 102),
    [-48, 232, 100],
    [48, -60, 100],
    [0, 0, 104],
    [0, 232, 104],
  ],
  WIDTH,
  HEIGHT,
  { pad: 70, azimuth: 38 },
);

const at = (point) => k.iso(point, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);

function basePlate() {
  const out = [];
  out.push(`<path class="iso-halo" d="${k.haloOf(BASE, -7, 7, P)}"/>`);
  for (const [x, y] of k.corners(BASE, 20)) {
    out.push(S(k.cylinder(x, y, 7, -7, 7, P, 20), { tone: "lo" }));
  }
  out.push(S(k.slabOf(BASE, 0, 12, P, 10, 2), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(BASE, 6), 12, P, 10), { tone: "lo" }));
  out.push(L(k.planOutline(k.insetPlan(BASE, 10), 12, P, 10), { tone: "faint" }));
  for (const [x, y] of k.corners(BASE, 18)) {
    out.push(L(k.ring(x, y, 2.6, 12, P, 16), { tone: "lo" }));
    out.push(D([at([x, y, 12])], { size: 0.55, tone: "mid" }));
  }
  const strip = { x: -104, y: BASE.y + BASE.d - 20, w: 208, d: 10, r: 2 };
  out.push(S(k.slabOf(strip, 12, 0.8, P, 4), { tone: "lo", crease: "none" }));
  const ticks = k.topTicks(strip.x + 6, strip.x + strip.w - 6, 5, 5, strip.y + 1.2, 0.8, [2.4, 4.4], P);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  const label = { x: -104, y: BASE.y + 16, w: 56, d: 24, r: 3 };
  out.push(S(k.slabOf(label, 12, 1.4, P, 4), { tone: "lo" }));
  for (let i = 0; i < 3; i++) {
    const yy = label.y + 7 + i * 5;
    out.push(L(k.lineOnTop([label.x + 6, yy], [label.x + label.w - (i === 2 ? 22 : 6), yy], 13.4, P), { tone: i === 0 ? "mid" : "faint" }));
  }
  return out.join("");
}

function supports() {
  const out = [];
  out.push(S(k.cylinder(0, 0, 28, 12, PLANE_Z - 12 - 7, P, 56), { tone: "mid", crease: "none" }));
  out.push(S(k.cylinder(0, 0, 30, 12, 4, P, 56), { tone: "lo" }));
  out.push(L(k.sideArc(0, 0, 28, 26, P, 36), { tone: "lo" }));
  out.push(L(k.ring(0, 0, 28, 47, P, 56), { tone: "lo" }));
  out.push(D(k.corners({ x: -25, y: -25, w: 50, d: 50 }, 0).map(([x, y]) => at([x * 0.82, y * 0.82, 16])), { size: 0.5, tone: "mid" }));
  for (const cy of [100, 190]) {
    const plan = { x: -44, y: cy - 14, w: 88, d: 28, r: 6 };
    out.push(S(k.slabOf(plan, 12, 18, P, 6, 1.2), { tone: "lo" }));
    out.push(D([[-32, cy], [32, cy]].map(([x, y]) => at([x, y, 30])), { size: 0.55, tone: "mid" }));
    out.push(L(k.lineOnTop([-26, cy - 9], [26, cy - 9], 30, P), { tone: "faint" }));
  }
  return out.join("");
}

function cylinderBlock() {
  const out = [];
  // lower shell of the cutaway tube
  out.push(S(k.slabOf({ x: -32, y: 60, w: 64, d: 166, r: 4 }, 30, 8, P, 6, 1), { tone: "lo" }));
  // far side wall (full)
  out.push(S(k.slabOf({ x: -38, y: 55, w: 12, d: 172, r: 5 }, 30, 60, P, 6, 1.4), { tone: "mid" }));
  out.push(L(k.lineOnTop([-32, 66], [-32, 218], 90, P), { tone: "faint" }));
  for (let y = 74; y <= 214; y += 28) {
    out.push(D([at([-32, y, 90])], { size: 0.4, tone: "lo" }));
  }
  // near side: cutaway frame (sill, top rail, posts) exposing piston and rod
  out.push(S(k.slabOf({ x: 26, y: 55, w: 12, d: 172, r: 4 }, 26, 13, P, 6, 1), { tone: "mid" }));
  out.push(S(k.slabOf({ x: 26, y: 55, w: 12, d: 172, r: 4 }, 77, 13, P, 6, 1), { tone: "mid" }));
  for (const py of [55, 215]) {
    out.push(S(k.slabOf({ x: 26, y: py, w: 12, d: 12, r: 3 }, 39, 38, P, 4, 1), { tone: "mid" }));
  }
  out.push(D([[32, 100]].map(([x, y]) => at([x, y, 90])), { size: 0.4, tone: "lo" }));
  // front flange
  const flange = { x: -46, y: 222, w: 92, d: 12, r: 4 };
  out.push(S(k.slabOf(flange, 26, 68, P, 8, 1.6), { tone: "mid" }));
  out.push(L(k.planOutline({ x: -40, y: 224, w: 80, d: 8, r: 2 }, 94, P, 6), { tone: "lo" }));
  for (const [bx, by] of [[-38, 228], [38, 228], [-38, 236], [38, 236]]) {
    out.push(L(k.ring(bx, by, 2.2, 94, P, 14), { tone: "lo" }));
    out.push(D([at([bx, by, 94])], { size: 0.45, tone: "mid" }));
  }
  return out.join("");
}

function crankshaft() {
  const out = [];
  out.push(S(k.cylinder(0, 0, 24, PLANE_Z - 7, 14, P, 48, 1.2), { tone: "hi", crease: "lo" }));
  out.push(L(k.ring(0, 0, 19, PLANE_Z + 7, P, 40), { tone: "lo" }));
  const marks = k.radialTicks(0, 0, 19, 12, 3, PLANE_Z + 7, [1.4, 3], P);
  out.push(L(marks.minor, { tone: "faint" }));
  out.push(S(k.slabOf({ x: -9, y: -8, w: 18, d: 54, r: 6 }, PLANE_Z + 7, 8, P, 6, 1.2), { tone: "hi", crease: "lo" }));
  out.push(S(k.cylinder(0, -14, 15, PLANE_Z + 7, 7, P, 36, 1), { tone: "mid" }));
  out.push(L(k.faceTextSvg(k.topMatrix([0, 14], PLANE_Z + 15, P, "y"), "R40", { size: 3.2, tone: "lo", anchor: "middle" })));
  return out.join("");
}

function piston() {
  const F = G.frameAlong([0, 158, PLANE_Z], [0, 1, 0]);
  const out = [];
  out.push(S(G.disc(0, 44, 22, F, P, { bevel: 1.4 }), { tone: "hi", lit: true }));
  for (const s of [8, 36]) {
    out.push(L(G.circleOf(F, s, 22.4, P, 48), { tone: "lo" }));
  }
  out.push(L(G.circleOf(F, 22, 7, P, 28), { tone: "lo" }));
  out.push(D([G.pointOf(F, 22, 0, 0), G.pointOf(F, 22, 0, Math.PI)].map(at), { size: 0.5, tone: "mid" }));
  return out.join("");
}

function connectingRod() {
  const out = [];
  out.push(S(k.slabOf({ x: -8, y: 40, w: 16, d: 140, r: 8 }, 66, 7, P, 6, 1.2), { tone: "mid", crease: "lo" }));
  out.push(S(k.cylinder(0, 40, 14, 66, 9, P, 36, 1), { tone: "hi" }));
  out.push(S(k.cylinder(0, 180, 10, 66, 9, P, 32, 1), { tone: "hi" }));
  out.push(L(k.ring(0, 40, 14, 75, P, 36), { tone: "lo" }));
  out.push(L(k.ring(0, 180, 10, 75, P, 32), { tone: "lo" }));
  out.push(S(k.cylinder(0, 40, 8, 75, 10, P, 28, 1), { tone: "hi", lit: true }));
  out.push(D([at([0, 40, 85])], { size: 0.5, tone: "mid" }));
  out.push(S(k.cylinder(0, 180, 6, 75, 8, P, 24, 0.8), { tone: "hi" }));
  out.push(L(k.lineOnTop([-8, 110], [8, 110], 73, P), { tone: "faint" }));
  out.push(D([at([0, 120, 73])], { size: 0.4, tone: "lo" }));
  return out.join("");
}

const themeCss = `<style>
.iso,.iso-svg{
  --anatomy-page:${theme.page};--anatomy-card:${theme.card};--anatomy-text:${theme.mid};--anatomy-strong:${theme.hi};--anatomy-muted:${theme.lo};
  --anatomy-paper:${theme.paper};--anatomy-face:${theme.face};--anatomy-top:${theme.top};
  --anatomy-shade-0:${theme.shade0};--anatomy-shade-1:${theme.shade1};--anatomy-shade-2:${theme.shade2};--anatomy-shade-3:${theme.shade3};
  --anatomy-lit-top:${theme.litTop};--anatomy-lit-shade:${theme.litShade};
  --anatomy-hi:${theme.hi};--anatomy-mid:${theme.mid};--anatomy-lo:${theme.lo};--anatomy-faint:${theme.faint};--anatomy-lit:${theme.lit};
  --anatomy-halo:${theme.halo};--anatomy-dot:${theme.dot};--anatomy-weight:.8px;
}
.iso-svg{background:${theme.page}}
</style>`;

const body = [
  themeCss,
  basePlate(),
  supports(),
  cylinderBlock(),
  crankshaft(),
  `<g data-anim="oscillate" data-axis="y" data-amp="14" data-turns="2">${piston()}${connectingRod()}</g>`,
];

const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label:
    "Corte isométrico de um conjunto pistão-biela-virabrequim: bloco cilíndrico com janela de corte, pistão em destaque, biela ligando o pino do pistão ao pino do virabrequim, mancal e placa de base.",
  body,
  standalone: "dark",
});

mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, `<?xml version="1.0" encoding="UTF-8"?>\n${svg}\n`);
console.log(JSON.stringify({ out: outPath, width: WIDTH, height: HEIGHT, bytes: svg.length }));
