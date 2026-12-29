import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildInjectionSvg, isInjectionTopic } from "./injection.mjs";
import { buildWankelSvg, isWankelTopic } from "./wankel.mjs";
import { buildHarnessSvg, isHarnessTopic } from "./harness.mjs";
import { buildFactorySvg, isFactoryTopic } from "./factory.mjs";
// Topic-specific generator version marker: injection diagrams (v1.1), Wankel cutaway (v1.0), harness diagrams (v1.0), factory diagrams (v1.0).

const HERE = dirname(fileURLToPath(import.meta.url));
const theme = JSON.parse(readFileSync(join(HERE, "../../../../templates/styles/tech_dark.json"), "utf8")).colors;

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
    else { lines.push(line); line = word; }
  }
  if (line) lines.push(line);
  return lines;
}

// Generic technical diagram template used when the Asset Router chooses svg_diagram
// for a topic without a bespoke Anatomy figure.
export function isBrushlessTopic(topic = "") {
  return /brushless|sem escovas|motor el[eé]trico|motor de [ií]m[aã]s/i.test(String(topic));
}

function buildBrushlessSvg({ title, subtitle = "", bullets = [], sceneNumber = "01", variant = "motor" }) {
  const W = 1000;
  const H = 1000;
  const parts = [];
  const cx = 500;
  const cy = 560;
  parts.push(`<rect width="${W}" height="${H}" fill="${theme.page}"/>`);
  for (let x = 60; x <= 940; x += 80) parts.push(`<path d="M${x} 150 V900" stroke="${theme.line}" stroke-width="1" opacity="0.35"/>`);
  for (let y = 170; y <= 890; y += 80) parts.push(`<path d="M60 ${y} H940" stroke="${theme.line}" stroke-width="1" opacity="0.35"/>`);
  parts.push(`<rect x="44" y="44" width="912" height="912" rx="34" fill="${theme.card}" stroke="${theme.line}" stroke-width="2"/>`);
  parts.push(`<text x="88" y="112" font-family="ui-monospace, Menlo, monospace" font-size="24" letter-spacing="3" fill="${theme.face}">MOTOR BRUSHLESS · ${escapeXml(sceneNumber)}</text>`);
  const titleLines = wrap(title, 26);
  titleLines.slice(0, 2).forEach((line, i) => parts.push(`<text x="88" y="${176 + i * 56}" font-family="Georgia, serif" font-size="48" font-weight="700" fill="${theme.hi}">${escapeXml(line)}</text>`));
  const subY = titleLines.length > 1 ? 282 : 226;
  if (subtitle) parts.push(`<text x="88" y="${subY}" font-family="ui-sans-serif, system-ui, sans-serif" font-size="26" fill="${theme.mid}">${escapeXml(subtitle)}</text>`);

  // Stator with 12 teeth / 3-phase coils and an 8-pole permanent-magnet rotor.
  const R_STATOR = 248;
  const R_TEETH = 190;
  const R_ROTOR = 152;
  const R_MAGNET = 112;
  parts.push(`<circle cx="${cx}" cy="${cy}" r="${R_STATOR + 24}" fill="none" stroke="${theme.line}" stroke-width="2" stroke-dasharray="8 12"/>`);
  parts.push(`<circle cx="${cx}" cy="${cy}" r="${R_STATOR + 12}" fill="none" stroke="${theme.face}" stroke-width="3" opacity="0.65" data-anim="flow" data-dash="8 22" data-flow="120"/>`);
  parts.push(`<circle cx="${cx}" cy="${cy}" r="${R_STATOR}" fill="${theme.paper}" stroke="${theme.face}" stroke-width="4"/>`);
  for (let i = 0; i < 12; i += 1) {
    const a = (i * 30 - 90) * Math.PI / 180;
    const x1 = cx + Math.cos(a) * R_STATOR;
    const y1 = cy + Math.sin(a) * R_STATOR;
    const x2 = cx + Math.cos(a) * R_TEETH;
    const y2 = cy + Math.sin(a) * R_TEETH;
    parts.push(`<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="${theme.mid}" stroke-width="10" stroke-linecap="round"/>`);
    const coilColor = i % 3 === 0 ? theme.face : i % 3 === 1 ? "#7fb2ff" : "#9be0a8";
    const cxp = cx + Math.cos(a) * (R_STATOR - 26);
    const cyp = cy + Math.sin(a) * (R_STATOR - 26);
    parts.push(`<rect x="${(cxp - 18).toFixed(1)}" y="${(cyp - 12).toFixed(1)}" width="36" height="24" rx="8" fill="${coilColor}" opacity="0.88" transform="rotate(${i * 30} ${cxp.toFixed(1)} ${cyp.toFixed(1)})" data-anim="pulse" data-delay="${(i / 12).toFixed(3)}" data-period="1.5"/>`);
  }
  const rotorParts = [];
  rotorParts.push(`<circle cx="${cx}" cy="${cy}" r="${R_ROTOR}" fill="${theme.card2 || "#0e141e"}" stroke="${theme.mid}" stroke-width="3"/>`);
  for (let i = 0; i < 8; i += 1) {
    const a = (i * 45 + 22.5 - 90) * Math.PI / 180;
    const x = cx + Math.cos(a) * R_MAGNET;
    const y = cy + Math.sin(a) * R_MAGNET;
    const ns = i % 2 === 0 ? "N" : "S";
    const fill = ns === "N" ? theme.face : "#7fb2ff";
    rotorParts.push(`<rect x="${(x - 22).toFixed(1)}" y="${(y - 15).toFixed(1)}" width="44" height="30" rx="9" fill="${fill}" transform="rotate(${i * 45 + 22.5} ${x.toFixed(1)} ${y.toFixed(1)})"/>`);
    rotorParts.push(`<text x="${x.toFixed(1)}" y="${(y + 7).toFixed(1)}" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="19" font-weight="700" fill="${theme.page}" transform="rotate(${i * 45 + 22.5} ${x.toFixed(1)} ${y.toFixed(1)})">${ns}</text>`);
  }
  rotorParts.push(`<circle cx="${cx}" cy="${cy}" r="46" fill="${theme.paper}" stroke="${theme.face}" stroke-width="4"/>`);
  rotorParts.push(`<circle cx="${cx}" cy="${cy}" r="20" fill="${theme.face}"/>`);
  rotorParts.push(`<path d="M${cx - 44} ${cy - 84} A96 96 0 0 1 ${cx + 44} ${cy - 84}" fill="none" stroke="${theme.face}" stroke-width="5" stroke-linecap="round"/>`);
  rotorParts.push(`<path d="M${cx + 44} ${cy - 84} L${cx + 31} ${cy - 91} M${cx + 44} ${cy - 84} L${cx + 30} ${cy - 73}" fill="none" stroke="${theme.face}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`);
  parts.push(`<g data-anim="spin" data-cx="${cx}" data-cy="${cy}" data-turns="3">${rotorParts.join("")}</g>`);

  // Callouts on left/right; variant drive adds the electronic commutation loop.
  const callout = (x, y, text, anchor = "start") => {
    parts.push(`<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="ui-monospace, Menlo, monospace" font-size="21" fill="${theme.mid}">${escapeXml(text)}</text>`);
  };
  parts.push(`<path d="M236 420 H120" stroke="${theme.face}" stroke-width="2"/><circle cx="236" cy="420" r="4" fill="${theme.face}"/>`);
  callout(114, 412, "ESTATOR");
  callout(114, 438, "BOBINAS 3φ");
  parts.push(`<path d="M764 420 H880" stroke="#7fb2ff" stroke-width="2"/><circle cx="764" cy="420" r="4" fill="#7fb2ff"/>`);
  callout(886, 412, "ROTOR");
  callout(886, 438, "ÍMÃS N/S");
  parts.push(`<path d="M264 690 H132" stroke="${theme.mid}" stroke-width="2"/><circle cx="264" cy="690" r="4" fill="${theme.mid}"/>`);
  callout(126, 682, "ENTREFERRO");
  callout(126, 708, "SEM ESCOVAS");
  parts.push(`<path d="M736 690 H868" stroke="${theme.mid}" stroke-width="2"/><circle cx="736" cy="690" r="4" fill="${theme.mid}"/>`);
  callout(874, 682, "EIXO");
  callout(874, 708, "ROTAÇÃO");

  if (variant === "drive") {
    parts.push(`<rect x="88" y="772" width="150" height="74" rx="16" fill="${theme.paper}" stroke="${theme.face}" stroke-width="2"/>`);
    parts.push(`<text x="163" y="803" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="18" fill="${theme.face}">DRIVER / ESC</text>`);
    parts.push(`<text x="163" y="827" text-anchor="middle" font-family="ui-sans-serif, system-ui, sans-serif" font-size="17" fill="${theme.mid}">6 MOSFETs</text>`);
    parts.push(`<path d="M238 808 C310 808 330 760 400 730" fill="none" stroke="${theme.face}" stroke-width="3" stroke-dasharray="10 8" data-anim="flow" data-dash="10 8" data-flow="140"/>`);
    parts.push(`<path d="M390 724 L402 729 L392 738" fill="none" stroke="${theme.face}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`);
    parts.push(`<text x="272" y="862" font-family="ui-monospace, Menlo, monospace" font-size="18" fill="${theme.mid}">3 FASES A-B-C</text>`);
    parts.push(`<rect x="792" y="772" width="144" height="74" rx="16" fill="${theme.paper}" stroke="#7fb2ff" stroke-width="2"/>`);
    parts.push(`<text x="864" y="803" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="18" fill="#7fb2ff">HALL / FGO</text>`);
    parts.push(`<text x="864" y="827" text-anchor="middle" font-family="ui-sans-serif, system-ui, sans-serif" font-size="17" fill="${theme.mid}">posição</text>`);
    parts.push(`<path d="M788 808 C720 808 690 770 625 735" fill="none" stroke="#7fb2ff" stroke-width="3" stroke-dasharray="10 8" data-anim="flow" data-dash="10 8" data-flow="130"/>`);
    parts.push(`<path d="M632 742 L620 735 L632 728" fill="none" stroke="#7fb2ff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`);
    parts.push(`<path d="M264 808 C320 890 690 890 792 808" fill="none" stroke="${theme.mid}" stroke-width="2" stroke-dasharray="6 8" data-anim="flow" data-dash="6 8" data-flow="100"/>`);
  }

  const keyItems = bullets.length ? bullets.slice(0, 3) : ["Estator fixo", "Rotor com ímãs", "Comutação eletrônica"];
  parts.push(`<rect x="88" y="906" width="824" height="28" rx="8" fill="none"/>`);
  keyItems.forEach((item, i) => {
    const x = 120 + i * 282;
    parts.push(`<circle cx="${x}" cy="908" r="5" fill="${theme.face}"/>`);
    parts.push(`<text x="${x + 14}" y="915" font-family="ui-sans-serif, system-ui, sans-serif" font-size="20" fill="${theme.mid}">${escapeXml(String(item).slice(0, 30))}</text>`);
  });
  parts.push(`<text x="88" y="958" font-family="ui-monospace, Menlo, monospace" font-size="18" fill="${theme.lo}">VIDEO MOTION FACTORY · DIAGRAMA BRUSHLESS</text>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${escapeXml(title)}">\n${parts.join("\n")}\n</svg>\n`;
}

export function buildDiagramSvg({ topic = "", title, subtitle = "", bullets = [], eyebrow = "DIAGRAMA TÉCNICO", sceneNumber = "01", variant = "motor" }) {
  if (isFactoryTopic(topic)) return buildFactorySvg({ title, subtitle, bullets, sceneNumber, variant, eyebrow });
  if (isHarnessTopic(topic)) return buildHarnessSvg({ title, subtitle, bullets, sceneNumber, variant, eyebrow });
  if (isWankelTopic(topic)) return buildWankelSvg({ title, subtitle, bullets, sceneNumber, variant, eyebrow });
  if (isInjectionTopic(topic)) return buildInjectionSvg({ title, subtitle, bullets, sceneNumber, variant, eyebrow });
  if (isBrushlessTopic(topic)) return buildBrushlessSvg({ title, subtitle, bullets, sceneNumber, variant });
  const W = 1000;
  const H = 1000;
  const parts = [];
  parts.push(`<rect width="${W}" height="${H}" fill="${theme.page}"/>`);
  // subtle grid
  for (let x = 60; x <= 940; x += 80) {
    parts.push(`<path d="M${x} 150 V900" stroke="${theme.line || "#1c2636"}" stroke-width="1" opacity="0.35"/>`);
  }
  for (let y = 170; y <= 890; y += 80) {
    parts.push(`<path d="M60 ${y} H940" stroke="#1c2636" stroke-width="1" opacity="0.35"/>`);
  }
  parts.push(`<rect x="44" y="44" width="912" height="912" rx="34" fill="${theme.card}" stroke="${theme.line || "#263247"}" stroke-width="2"/>`);
  parts.push(`<text x="88" y="112" font-family="ui-monospace, Menlo, monospace" font-size="24" letter-spacing="3" fill="${theme.face}">${escapeXml(eyebrow)} · ${escapeXml(sceneNumber)}</text>`);
  parts.push(`<text x="88" y="182" font-family="Georgia, serif" font-size="50" font-weight="700" fill="${theme.hi}">${escapeXml(wrap(title, 24)[0] || title)}</text>`);
  if (wrap(title, 24)[1]) {
    parts.push(`<text x="88" y="242" font-family="Georgia, serif" font-size="50" font-weight="700" fill="${theme.hi}">${escapeXml(wrap(title, 24)[1])}</text>`);
  }
  if (subtitle) {
    parts.push(`<text x="88" y="${wrap(title, 24).length > 1 ? 292 : 236}" font-family="ui-sans-serif, system-ui, sans-serif" font-size="26" fill="${theme.mid}">${escapeXml(subtitle)}</text>`);
  }

  // central diagram: three linked nodes from bullets
  const items = bullets.length ? bullets : ["Entrada", "Processo", "Saída"];
  const nodeW = 230;
  const nodeH = 150;
  const gap = 70;
  const totalW = items.length * nodeW + (items.length - 1) * gap;
  const startX = (W - totalW) / 2;
  const nodeY = 440;
  items.slice(0, 3).forEach((item, index) => {
    const x = startX + index * (nodeW + gap);
    const accent = index === 1;
    const nodeParts = [];
    nodeParts.push(`<rect x="${x}" y="${nodeY}" width="${nodeW}" height="${nodeH}" rx="22" fill="${accent ? "#1c2738" : theme.paper}" stroke="${accent ? theme.face : theme.line || "#263247"}" stroke-width="${accent ? 3 : 2}"/>`);
    nodeParts.push(`<circle cx="${x + 36}" cy="${nodeY + 40}" r="16" fill="${accent ? theme.face : theme.shade3}"/>`);
    nodeParts.push(`<text x="${x + 36}" y="${nodeY + 47}" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="20" font-weight="700" fill="${accent ? theme.page : theme.mid}">${index + 1}</text>`);
    const lines = wrap(item, 18).slice(0, 3);
    lines.forEach((line, lineIdx) => {
      nodeParts.push(`<text x="${x + 68}" y="${nodeY + 48 + lineIdx * 30}" font-family="ui-sans-serif, system-ui, sans-serif" font-size="${lineIdx === 0 ? 25 : 20}" font-weight="${lineIdx === 0 ? 650 : 400}" fill="${theme.hi}">${escapeXml(line)}</text>`);
    });
    parts.push(`<g data-anim="pulse" data-delay="${(index * 0.28).toFixed(2)}" data-period="1.8" data-min="0.55">${nodeParts.join("")}</g>`);
    if (index < items.slice(0, 3).length - 1) {
      const ax = x + nodeW + 10;
      const ay = nodeY + nodeH / 2;
      parts.push(`<path d="M${ax} ${ay} H${ax + gap - 20}" stroke="${theme.face}" stroke-width="3" stroke-linecap="round" data-anim="flow" data-dash="8 12" data-flow="130"/>`);
      parts.push(`<path d="M${ax + gap - 32} ${ay - 10} L${ax + gap - 18} ${ay} L${ax + gap - 32} ${ay + 10}" fill="none" stroke="${theme.face}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`);
    }
  });

  // bottom detail strip
  parts.push(`<rect x="88" y="680" width="824" height="170" rx="22" fill="${theme.paper}" stroke="${theme.line || "#263247"}" stroke-width="2"/>`);
  parts.push(`<text x="120" y="726" font-family="ui-monospace, Menlo, monospace" font-size="20" letter-spacing="2" fill="${theme.dim || theme.lo}">PONTOS-CHAVE</text>`);
  const keyLines = wrap(subtitle || bullets.join(" · ") || title, 66).slice(0, 3);
  keyLines.forEach((line, i) => {
    parts.push(`<text x="120" y="${772 + i * 34}" font-family="ui-sans-serif, system-ui, sans-serif" font-size="24" fill="${theme.mid}">${escapeXml(line)}</text>`);
  });
  parts.push(`<circle cx="836" cy="760" r="34" fill="none" stroke="${theme.face}" stroke-width="3"/>`);
  parts.push(`<path d="M820 760 H852 M844 748 L856 760 L844 772" fill="none" stroke="${theme.face}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`);
  parts.push(`<text x="88" y="914" font-family="ui-monospace, Menlo, monospace" font-size="20" fill="${theme.lo}">VIDEO MOTION FACTORY · SVG TEMPLATE</text>`);

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${escapeXml(title)}">
${parts.join("\n")}
</svg>
`;
}
