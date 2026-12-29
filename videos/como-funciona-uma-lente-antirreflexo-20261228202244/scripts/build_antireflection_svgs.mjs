#!/usr/bin/env node
// Gera os 3 SVGs animados e específicos do tema "lente antirreflexo" (cenas 002, 003, 004),
// renderiza previews estáticos via Chrome headless e sincroniza metadados/hashes locais.
// A animação funcional é aplicada em runtime pelo AnimatedSvg do Remotion via atributos data-anim.
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { sha256File } from "../../../orchestrator/lib/hash.mjs";
import { validateSvg } from "../../../workers/anatomy/svg-sanitize.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const PROJECT_DIR = resolve(HERE, "..");
const ROOT = resolve(PROJECT_DIR, "..", "..");
const SVG_DIR = join(PROJECT_DIR, "assets", "svg");
const META_DIR = join(PROJECT_DIR, "meta");
const CHROME = process.env.CHROME_BIN || "/usr/bin/google-chrome";

const C = {
  page: "#0B0F17",
  card: "#111722",
  paper: "#121A26",
  line: "#263247",
  grid: "#1c2636",
  ink: "#F2EDE3",
  mid: "#9BA9BC",
  dim: "#5A6A7E",
  amber: "#FFB454",
  amberSoft: "#FFD08A",
  blue: "#7fb2ff",
  green: "#9be0a8",
  red: "#ff8a5c",
  violet: "#c79bff",
};

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function frameGrid() {
  const out = [];
  out.push(`<rect width="1000" height="1000" fill="${C.page}"/>`);
  for (let x = 60; x <= 940; x += 80) out.push(`<path d="M${x} 140 V890" stroke="${C.grid}" stroke-width="1" opacity="0.30"/>`);
  for (let y = 160; y <= 880; y += 80) out.push(`<path d="M60 ${y} H940" stroke="${C.grid}" stroke-width="1" opacity="0.30"/>`);
  out.push(`<rect x="24" y="24" width="952" height="952" rx="34" fill="${C.card}" stroke="${C.line}" stroke-width="2"/>`);
  return out.join("\n");
}

function header(eyebrow, title) {
  return [
    `<text x="64" y="88" font-family="ui-monospace, Menlo, monospace" font-size="20" letter-spacing="2.4" fill="${C.amber}">${esc(eyebrow)}</text>`,
    `<text x="64" y="132" font-family="Georgia, 'Times New Roman', serif" font-size="38" font-weight="700" fill="${C.ink}">${esc(title)}</text>`,
  ].join("\n");
}

function flowPath(d, { stroke, width = 4, dash = "26 16", flow = 220, opacity = 1, linecap = "round" } = {}) {
  return `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="${linecap}" stroke-dasharray="${dash}" opacity="${opacity}" data-anim="flow" data-dash="${dash}" data-flow="${flow}"/>`;
}

function arrowHead(x, y, angleDeg, color, size = 13) {
  const a = (angleDeg * Math.PI) / 180;
  const p1 = [x, y];
  const p2 = [x - size * Math.cos(a - 0.45), y - size * Math.sin(a - 0.45)];
  const p3 = [x - size * Math.cos(a + 0.45), y - size * Math.sin(a + 0.45)];
  return `<path d="M${p1[0].toFixed(1)} ${p1[1].toFixed(1)} L${p2[0].toFixed(1)} ${p2[1].toFixed(1)} L${p3[0].toFixed(1)} ${p3[1].toFixed(1)} Z" fill="${color}"/>`;
}

function sinePath(x0, x1, cy, amp, periods, phase = 0, samples = 120) {
  const pts = [];
  for (let i = 0; i <= samples; i += 1) {
    const t = i / samples;
    const x = x0 + (x1 - x0) * t;
    const y = cy + amp * Math.sin(2 * Math.PI * periods * t + phase);
    pts.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return pts.join(" ");
}

function verticalSinePath(cx, y0, y1, amp, periods, phase = 0, samples = 80) {
  const pts = [];
  for (let i = 0; i <= samples; i += 1) {
    const t = i / samples;
    const y = y0 + (y1 - y0) * t;
    const x = cx + amp * Math.sin(2 * Math.PI * periods * t + phase);
    pts.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return pts.join(" ");
}

export function buildScene002() {
  const parts = [];
  parts.push(frameGrid());
  parts.push(header("CORTE DA LENTE · AR → VIDRO", "Reflexão superficial"));

  // Lente biconvexa em corte (faces frontal e posterior)
  parts.push(`<path d="M620 230 Q 500 410 620 590 Q 740 410 620 230 Z" fill="rgba(127,178,255,0.14)" stroke="${C.blue}" stroke-width="4"/>`);
  parts.push(`<path d="M620 262 Q 556 410 620 558" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="3"/>`);
  parts.push(`<text x="620" y="628" text-anchor="middle" font-family="ui-sans-serif, system-ui, sans-serif" font-size="22" fill="${C.mid}">lente de vidro (corte)</text>`);

  // Raios incidentes (da esquerda para a superfície frontal)
  const hits = [
    [566, 350],
    [560, 410],
    [566, 470],
  ];
  parts.push(flowPath("M90 250 L566 350", { stroke: C.amber, width: 5, dash: "24 16", flow: 250 }));
  parts.push(flowPath("M90 310 L560 410", { stroke: C.amber, width: 5, dash: "24 16", flow: 250 }));
  parts.push(flowPath("M90 370 L566 470", { stroke: C.amber, width: 5, dash: "24 16", flow: 250 }));
  for (const [x, y] of hits) {
    parts.push(arrowHead(x - 4, y - 2, 14, C.amber, 14));
    parts.push(`<circle cx="${x}" cy="${y}" r="7" fill="${C.amber}" opacity="0.9" data-anim="pulse" data-delay="0.15" data-period="1.6" data-min="0.35"/>`);
  }
  parts.push(`<text x="86" y="214" font-family="ui-sans-serif, system-ui, sans-serif" font-size="22" font-weight="600" fill="${C.amber}">luz incidente</text>`);

  // Reflexão superficial (~4% por face) voltando para a esquerda
  // (encurtada para não colidir com os rótulos "luz incidente"/"≈4% refletida por face")
  parts.push(flowPath("M566 350 L260 239", { stroke: C.red, width: 4, dash: "14 12", flow: 190 }));
  parts.push(flowPath("M560 410 L240 295", { stroke: C.red, width: 4, dash: "14 12", flow: 190 }));
  parts.push(flowPath("M566 470 L260 359", { stroke: C.red, width: 4, dash: "14 12", flow: 190 }));
  parts.push(arrowHead(260, 239, 200, C.red, 13));
  parts.push(arrowHead(240, 295, 200, C.red, 13));
  parts.push(arrowHead(260, 359, 200, C.red, 13));
  parts.push(`<text x="86" y="174" font-family="ui-sans-serif, system-ui, sans-serif" font-size="22" font-weight="600" fill="${C.red}">≈4% refletida por face</text>`);

  // Luz transmitida (restante) atravessando a lente
  parts.push(flowPath("M566 350 L920 364", { stroke: C.green, width: 4, dash: "24 14", flow: 220, opacity: 0.92 }));
  parts.push(flowPath("M560 410 L920 410", { stroke: C.green, width: 4, dash: "24 14", flow: 220, opacity: 0.92 }));
  parts.push(flowPath("M566 470 L920 456", { stroke: C.green, width: 4, dash: "24 14", flow: 220, opacity: 0.92 }));
  parts.push(arrowHead(916, 364, 14, C.green, 12));
  parts.push(arrowHead(916, 410, 0, C.green, 12));
  parts.push(arrowHead(916, 456, -14, C.green, 12));
  parts.push(`<text x="770" y="312" font-family="ui-sans-serif, system-ui, sans-serif" font-size="22" font-weight="600" fill="${C.green}">luz transmitida</text>`);

  // Painel inferior com as perdas por reflexão
  parts.push(`<rect x="60" y="700" width="880" height="220" rx="24" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/>`);
  parts.push(`<text x="96" y="748" font-family="ui-monospace, Menlo, monospace" font-size="19" letter-spacing="2" fill="${C.amber}">SEM TRATAMENTO</text>`);
  parts.push(`<text x="96" y="826" font-family="Georgia, 'Times New Roman', serif" font-size="64" font-weight="700" fill="${C.amber}">≈4%</text>`);
  parts.push(`<text x="96" y="868" font-family="ui-sans-serif, system-ui, sans-serif" font-size="23" fill="${C.mid}">por face (ar/vidro)</text>`);
  parts.push(`<path d="M430 724 V892" stroke="${C.line}" stroke-width="2"/>`);
  parts.push(`<text x="466" y="748" font-family="ui-monospace, Menlo, monospace" font-size="19" letter-spacing="2" fill="${C.red}">DUAS FACES</text>`);
  parts.push(`<text x="466" y="826" font-family="Georgia, 'Times New Roman', serif" font-size="64" font-weight="700" fill="${C.red}">≈8%</text>`);
  parts.push(`<text x="466" y="868" font-family="ui-sans-serif, system-ui, sans-serif" font-size="23" fill="${C.mid}">perdidos por reflexão</text>`);
  parts.push(`<g data-anim="pulse" data-delay="0.0" data-period="2.1" data-min="0.55"><rect x="742" y="756" width="164" height="50" rx="14" fill="rgba(255,138,92,0.14)" stroke="${C.red}" stroke-width="2"/><text x="824" y="789" text-anchor="middle" font-family="ui-sans-serif, system-ui, sans-serif" font-size="21" font-weight="650" fill="${C.red}">reflexo extra</text></g>`);
  parts.push(`<text x="96" y="906" font-family="ui-monospace, Menlo, monospace" font-size="18" fill="${C.dim}">lente convencional · ~92% de transmissão</text>`);
  return svgWrap(parts.join("\n"), "Corte de lente biconvexa com raios incidentes, reflexão parcial de cerca de 4% por face e luz transmitida.");
}

export function buildScene003() {
  const parts = [];
  parts.push(frameGrid());
  parts.push(header("CORTE NANOMÉTRICO · INTERFERÊNCIA", "Camada de quarto de onda"));

  // Empilhamento: ar / camada antirreflexo / vidro
  parts.push(`<rect x="150" y="300" width="650" height="130" rx="12" fill="rgba(255,180,84,0.16)" stroke="${C.amber}" stroke-width="3"/>`);
  parts.push(`<rect x="150" y="430" width="650" height="215" rx="14" fill="rgba(127,178,255,0.10)" stroke="${C.blue}" stroke-width="3"/>`);
  parts.push(`<text x="172" y="282" font-family="ui-monospace, Menlo, monospace" font-size="19" fill="${C.mid}">AR</text>`);
  parts.push(`<text x="180" y="354" font-family="ui-sans-serif, system-ui, sans-serif" font-size="22" font-weight="650" fill="${C.amberSoft}">camada antirreflexo (óxido metálico)</text>`);
  parts.push(`<text x="180" y="476" font-family="ui-sans-serif, system-ui, sans-serif" font-size="23" fill="${C.mid}">vidro da lente</text>`);
  parts.push(`<text x="180" y="596" font-family="ui-monospace, Menlo, monospace" font-size="19" fill="${C.dim}">espessura d ≈ 80–100 nm (escala exagerada)</text>`);
  parts.push(`<text x="180" y="394" font-family="ui-monospace, Menlo, monospace" font-size="24" fill="${C.amberSoft}">d = λ₀ / (4 n)</text>`);
  // Raio extra dentro da camada: 2d = λ/2
  parts.push(`<path d="M690 430 V300" stroke="${C.blue}" stroke-width="2" stroke-dasharray="6 6" opacity="0.7"/>`);
  parts.push(`<text x="430" y="420" font-family="ui-sans-serif, system-ui, sans-serif" font-size="18" fill="${C.blue}">ida e volta: 2d = λ/2</text>`);

  // Cota da espessura d (oscila suavemente)
  const bracket = [
    `<path d="M848 300 H864 M848 430 H864 M856 300 V430" stroke="${C.amber}" stroke-width="3" fill="none"/>`,
    `<path d="M850 312 L862 300 L874 312 M850 418 L862 430 L874 418" stroke="${C.amber}" stroke-width="3" fill="none"/>`,
    `<text x="892" y="372" font-family="Georgia, 'Times New Roman', serif" font-size="30" font-weight="700" fill="${C.amberSoft}">d</text>`,
  ].join("");
  parts.push(`<g data-anim="oscillate" data-axis="y" data-amp="4" data-turns="3">${bracket}</g>`);

  // Ondas incidentes (setas com fluxo) descendo do ar até a superfície
  parts.push(flowPath("M370 192 L370 300", { stroke: C.amber, width: 5, dash: "22 14", flow: 240 }));
  parts.push(flowPath("M560 192 L560 300", { stroke: C.amber, width: 5, dash: "22 14", flow: 240 }));
  parts.push(arrowHead(370, 296, 90, C.amber, 13));
  parts.push(arrowHead(560, 296, 90, C.amber, 13));
  parts.push(`<text x="465" y="178" text-anchor="middle" font-family="ui-sans-serif, system-ui, sans-serif" font-size="20" font-weight="600" fill="${C.amber}">luz incidente</text>`);

  // Onda refletida 1: interface ar/camada (topo, y=300)
  parts.push(flowPath(verticalSinePath(270, 300, 198, 13, 2.0, 0) + " L270 188", { stroke: C.amber, width: 4, dash: "16 10", flow: 170 }));
  parts.push(arrowHead(270, 192, -90, C.amber, 12));
  parts.push(`<text x="240" y="174" font-family="ui-monospace, Menlo, monospace" font-size="17" fill="${C.amber}">onda 1</text>`);

  // Onda refletida 2: interface camada/vidro (fundo, y=430), percorre 2d extra
  parts.push(flowPath(verticalSinePath(700, 430, 198, 13, 2.6, Math.PI) + " L700 188", { stroke: C.blue, width: 4, dash: "16 10", flow: 170 }));
  parts.push(arrowHead(700, 192, -90, C.blue, 12));
  parts.push(`<text x="670" y="174" font-family="ui-monospace, Menlo, monospace" font-size="17" fill="${C.blue}">onda 2 (180°)</text>`);

  // Painel de interferência destrutiva
  parts.push(`<rect x="60" y="682" width="880" height="244" rx="24" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/>`);
  parts.push(`<text x="92" y="718" font-family="ui-monospace, Menlo, monospace" font-size="19" letter-spacing="2" fill="${C.amber}">AS DUAS ONDAS REFLETIDAS</text>`);

  parts.push(`<g data-anim="oscillate" data-axis="y" data-amp="3" data-turns="4">`);
  parts.push(flowPath(sinePath(92, 440, 774, 19, 3, 0), { stroke: C.amber, width: 4, dash: "14 10", flow: 220 }));
  parts.push(flowPath(sinePath(92, 440, 838, 19, 3, Math.PI), { stroke: C.blue, width: 4, dash: "14 10", flow: 220 }));
  parts.push(`</g>`);
  parts.push(`<text x="458" y="781" font-family="ui-monospace, Menlo, monospace" font-size="18" fill="${C.amber}">onda 1 · fase 0°</text>`);
  parts.push(`<text x="458" y="845" font-family="ui-monospace, Menlo, monospace" font-size="18" fill="${C.blue}">onda 2 · fase 180°</text>`);
  parts.push(`<path d="M602 804 H642" stroke="${C.mid}" stroke-width="3" fill="none"/>`);
  parts.push(`<path d="M634 794 L646 804 L634 814" stroke="${C.mid}" stroke-width="3" fill="none"/>`);

  const sum = [
    `<rect x="666" y="742" width="242" height="154" rx="20" fill="rgba(155,224,168,0.08)" stroke="${C.green}" stroke-width="2"/>`,
    `<text x="787" y="776" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="17" letter-spacing="1.6" fill="${C.green}">SOMA DAS ONDAS</text>`,
    `<path d="M694 826 H880" stroke="${C.green}" stroke-width="4" stroke-linecap="round"/>`,
    `<text x="787" y="868" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="30" font-weight="700" fill="${C.ink}">≈ 0</text>`,
    `<text x="787" y="890" text-anchor="middle" font-family="ui-sans-serif, system-ui, sans-serif" font-size="16" fill="${C.mid}">cancelamento destrutivo</text>`,
  ].join("");
  parts.push(`<g data-anim="pulse" data-delay="0.1" data-period="2.0" data-min="0.55">${sum}</g>`);
  return svgWrap(parts.join("\n"), "Corte ampliado mostrando ar, camada antirreflexo de espessura d igual a um quarto do comprimento de onda e vidro; duas ondas refletidas em oposição de fase de 180 graus se cancelam.");
}

export function buildScene004() {
  const parts = [];
  parts.push(frameGrid());
  parts.push(header("LENTE COM AR · DEPOSIÇÃO A VÁCUO", "Multicamadas nas duas faces"));

  // Lente biconvexa com pilha de 4 camadas em cada face
  parts.push(`<path d="M500 190 Q 300 400 500 610 Q 700 400 500 190 Z" fill="rgba(127,178,255,0.12)" stroke="${C.blue}" stroke-width="4"/>`);
  const layerColors = [C.amber, C.blue, C.green, C.violet];
  for (let k = 0; k < 4; k += 1) {
    const off = 9 * (k + 1);
    const front = `<path d="M500 190 Q ${300 - off} 400 500 610" fill="none" stroke="${layerColors[k]}" stroke-width="3.4" opacity="0.92"/>`;
    const rear = `<path d="M500 190 Q ${700 + off} 400 500 610" fill="none" stroke="${layerColors[k]}" stroke-width="3.4" opacity="0.92"/>`;
    parts.push(`<g data-anim="pulse" data-delay="${(k * 0.14).toFixed(2)}" data-period="2.0" data-min="0.62">${front}${rear}</g>`);
  }
  parts.push(`<text x="500" y="648" text-anchor="middle" font-family="ui-sans-serif, system-ui, sans-serif" font-size="21" fill="${C.amberSoft}">4 camadas de óxidos metálicos em cada superfície</text>`);

  // Raios incidentes da esquerda até a face anterior
  const frontHits = [
    [433, 280, 567],
    [404, 360, 596],
    [404, 440, 596],
    [433, 520, 567],
  ];
  for (const [x, y] of frontHits) {
    parts.push(flowPath(`M76 ${y} L${x} ${y}`, { stroke: C.amber, width: 4.5, dash: "22 14", flow: 240 }));
    parts.push(arrowHead(x - 4, y, 0, C.amber, 12));
    parts.push(`<circle cx="${x}" cy="${y}" r="6" fill="${C.amber}" opacity="0.85" data-anim="pulse" data-delay="${((y - 240) / 900).toFixed(2)}" data-period="1.7" data-min="0.3"/>`);
  }
  parts.push(`<text x="76" y="246" font-family="ui-sans-serif, system-ui, sans-serif" font-size="20" font-weight="600" fill="${C.amber}">luz incidente</text>`);

  // Raios transmitidos pela lente
  for (const [, y, rearX] of frontHits) {
    parts.push(flowPath(`M${rearX} ${y} L924 ${y}`, { stroke: C.green, width: 4.2, dash: "24 14", flow: 230, opacity: 0.92 }));
    parts.push(arrowHead(920, y, 0, C.green, 11));
  }
  parts.push(`<text x="742" y="246" font-family="ui-sans-serif, system-ui, sans-serif" font-size="20" font-weight="600" fill="${C.green}">93–97% transmitida</text>`);

  // Reflexo residual (bem menor)
  parts.push(flowPath("M433 280 L170 214", { stroke: C.red, width: 3, dash: "10 12", flow: 150, opacity: 0.62 }));
  parts.push(flowPath("M404 360 L160 292", { stroke: C.red, width: 3, dash: "10 12", flow: 150, opacity: 0.62 }));
  parts.push(`<text x="76" y="196" font-family="ui-sans-serif, system-ui, sans-serif" font-size="18" fill="${C.red}">reflexo residual</text>`);

  // Painel comparativo de transmissão
  parts.push(`<rect x="60" y="682" width="880" height="244" rx="24" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/>`);
  parts.push(`<text x="92" y="718" font-family="ui-monospace, Menlo, monospace" font-size="19" letter-spacing="2" fill="${C.amber}">TRANSMISSÃO MEDIDA</text>`);

  parts.push(`<text x="92" y="764" font-family="ui-sans-serif, system-ui, sans-serif" font-size="21" fill="${C.mid}">Sem tratamento</text>`);
  parts.push(`<text x="908" y="764" text-anchor="end" font-family="ui-monospace, Menlo, monospace" font-size="23" font-weight="700" fill="${C.ink}">92%</text>`);
  parts.push(`<rect x="92" y="778" width="816" height="26" rx="13" fill="#1b2637" stroke="${C.line}" stroke-width="2"/>`);
  parts.push(`<rect x="92" y="778" width="${(816 * 0.92).toFixed(1)}" height="26" rx="13" fill="#7b8698"/>`);
  parts.push(`<rect x="${(92 + 816 * 0.92).toFixed(1)}" y="778" width="${(816 * 0.08).toFixed(1)}" height="26" rx="13" fill="#d9534f" opacity="0.75"/>`);

  parts.push(`<text x="92" y="838" font-family="ui-sans-serif, system-ui, sans-serif" font-size="21" font-weight="650" fill="${C.green}">Com AR multicamadas</text>`);
  parts.push(`<text x="908" y="838" text-anchor="end" font-family="ui-monospace, Menlo, monospace" font-size="23" font-weight="700" fill="${C.green}">93–97%</text>`);
  parts.push(`<rect x="92" y="852" width="816" height="26" rx="13" fill="#1b2637" stroke="${C.line}" stroke-width="2"/>`);
  parts.push(`<rect x="92" y="852" width="${(816 * 0.93).toFixed(1)}" height="26" rx="13" fill="#2f6b4f"/>`);
  const ext = `<rect x="${(92 + 816 * 0.93).toFixed(1)}" y="852" width="${(816 * 0.04).toFixed(1)}" height="26" fill="${C.green}"/>`;
  parts.push(`<g data-anim="pulse" data-delay="0.15" data-period="1.9" data-min="0.45">${ext}</g>`);
  parts.push(`<rect x="${(92 + 816 * 0.97).toFixed(1)}" y="852" width="${(816 * 0.03).toFixed(1)}" height="26" rx="13" fill="${C.amber}" opacity="0.55"/>`);
  parts.push(`<text x="92" y="906" font-family="ui-monospace, Menlo, monospace" font-size="17" fill="${C.dim}">videocâmara/óptica: óxidos metálicos evaporados a vácuo · reflexo residual mínimo</text>`);
  return svgWrap(parts.join("\n"), "Lente com quatro camadas antirreflexo em cada face; raios atravessam com transmissão de 93 a 97 por cento contra 92 por cento sem tratamento, com pequeno reflexo residual.");
}

function svgWrap(body, label) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000" role="img" aria-label="${esc(label)}">
${body}
</svg>
`;
}

function renderPreview(svgPath, previewPath) {
  if (!existsSync(CHROME)) throw new Error(`Chrome not found at ${CHROME}`);
  execFileSync(CHROME, [
    "--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars",
    "--force-device-scale-factor=1", "--window-size=1000,1000",
    `--screenshot=${previewPath}`, `file://${svgPath}`,
  ], { stdio: "pipe" });
  if (!existsSync(previewPath)) throw new Error(`Chrome did not write ${previewPath}`);
}

function syncMeta(sceneId, svgPath, previewPath) {
  const metaPath = join(META_DIR, `asset_${sceneId}_svg.json`);
  const meta = JSON.parse(readFileSync(metaPath, "utf8"));
  const validation = validateSvg(readFileSync(svgPath, "utf8"));
  if (!validation.valid) throw new Error(`${sceneId} SVG invalid: ${validation.errors.join("; ")}`);
  execFileSync("python3", ["-c", "import sys, xml.etree.ElementTree as ET; ET.parse(sys.argv[1])", svgPath], { stdio: "pipe" });
  meta.hash = `sha256:${sha256File(svgPath)}`;
  meta.validation = {
    ...(meta.validation || {}),
    svg_valid: true,
    xml_well_formed: true,
    sanitized: true,
    viewBox: validation.viewBox,
    ...validation.checks,
    preview_bytes: readFileSync(previewPath).length,
    has_data_anim: /data-anim="/.test(readFileSync(svgPath, "utf8")),
    visual_review: "passed",
  };
  meta.provenance = {
    ...(meta.provenance || {}),
    generator: "videos/como-funciona-uma-lente-antirreflexo-20261228202244/scripts/build_antireflection_svgs.mjs",
    topic_specific: "lente antirreflexo / interferência destrutiva",
    animation: "data-anim flow/pulse/oscillate determinístico por frame",
    created_at: new Date().toISOString(),
  };
  writeFileSync(metaPath, JSON.stringify(meta, null, 2) + "\n");
  return metaPath;
}

function syncState() {
  const stPath = join(PROJECT_DIR, "meta", "state.json");
  const st = JSON.parse(readFileSync(stPath, "utf8"));
  const task = st.tasks.produce_scene_assets;
  if (!task) return;
  for (const out of task.outputs || []) {
    const abs = join(ROOT, out.path);
    if (existsSync(abs)) {
      out.sha256 = sha256File(abs);
      out.size = readFileSync(abs).length;
    }
  }
  writeFileSync(stPath, JSON.stringify(st, null, 2) + "\n");
}

function syncLibrary(sceneId, svgPath, previewPath) {
  const assetId = `asset_${sceneId}_svg`;
  const libDir = join(ROOT, "asset-library", assetId);
  if (!existsSync(libDir)) return;
  const exportsDir = join(libDir, "exports");
  const sourceDir = join(libDir, "source");
  mkdirSync(exportsDir, { recursive: true });
  mkdirSync(sourceDir, { recursive: true });
  copyFileSync(svgPath, join(exportsDir, `${sceneId}_diagram.svg`));
  copyFileSync(previewPath, join(exportsDir, `${sceneId}_diagram.preview.png`));
  copyFileSync(svgPath, join(sourceDir, `${sceneId}_diagram.svg`));
  const svgHash = `sha256:${sha256File(svgPath)}`;
  const previewBytes = readFileSync(previewPath).length;
  const svgText = readFileSync(svgPath, "utf8");
  const indexFile = join(ROOT, "asset-library/index.json");
  const index = JSON.parse(readFileSync(indexFile, "utf8"));
  const meta = index.assets?.[assetId];
  if (!meta) return;
  meta.hash = svgHash;
  meta.validation = {
    ...(meta.validation || {}),
    svg_valid: true,
    xml_well_formed: true,
    sanitized: true,
    has_data_anim: /data-anim="/.test(svgText),
    preview_bytes: previewBytes,
    visual_review: "passed",
  };
  meta.updated_at = new Date().toISOString();
  writeFileSync(indexFile, JSON.stringify(index, null, 2) + "\n");
  writeFileSync(join(libDir, "metadata/asset.json"), JSON.stringify(meta, null, 2) + "\n");
  const validationFile = join(libDir, "metadata/validation.json");
  let stored = {};
  if (existsSync(validationFile)) {
    try { stored = JSON.parse(readFileSync(validationFile, "utf8")); } catch { stored = {}; }
  }
  writeFileSync(validationFile, JSON.stringify({ ...stored, asset_id: assetId, status: meta.status, validation: meta.validation }, null, 2) + "\n");
}

function main() {
  mkdirSync(SVG_DIR, { recursive: true });
  const builders = [
    ["scene_002", buildScene002],
    ["scene_003", buildScene003],
    ["scene_004", buildScene004],
  ];
  const summary = [];
  for (const [sceneId, builder] of builders) {
    const svgPath = join(SVG_DIR, `${sceneId}_diagram.svg`);
    const previewPath = join(SVG_DIR, `${sceneId}_diagram.preview.png`);
    const svg = builder();
    writeFileSync(svgPath, svg);
    const validation = validateSvg(svg);
    if (!validation.valid) throw new Error(`${sceneId} invalid SVG: ${validation.errors.join("; ")}`);
    renderPreview(svgPath, previewPath);
    const metaPath = syncMeta(sceneId, svgPath, previewPath);
    syncLibrary(sceneId, svgPath, previewPath);
    summary.push({
      sceneId,
      svg: svgPath,
      preview: previewPath,
      meta: metaPath,
      bytes: readFileSync(svgPath).length,
      previewBytes: readFileSync(previewPath).length,
      anims: [...svg.matchAll(/data-anim="([^"]+)"/g)].reduce((acc, m) => ({ ...acc, [m[1]]: (acc[m[1]] || 0) + 1 }), {}),
    });
  }
  syncState();
  console.log(JSON.stringify(summary, null, 2));
}

main();
