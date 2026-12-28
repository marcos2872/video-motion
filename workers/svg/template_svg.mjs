import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const theme = JSON.parse(readFileSync(join(HERE, "../../templates/visual-themes/phase0.json"), "utf8")).colors;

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
export function buildDiagramSvg({ title, subtitle = "", bullets = [], eyebrow = "DIAGRAMA TÉCNICO", sceneNumber = "01" }) {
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
    parts.push(`<rect x="${x}" y="${nodeY}" width="${nodeW}" height="${nodeH}" rx="22" fill="${accent ? "#1c2738" : theme.paper}" stroke="${accent ? theme.face : theme.line || "#263247"}" stroke-width="${accent ? 3 : 2}"/>`);
    parts.push(`<circle cx="${x + 36}" cy="${nodeY + 40}" r="16" fill="${accent ? theme.face : theme.shade3}"/>`);
    parts.push(`<text x="${x + 36}" y="${nodeY + 47}" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="20" font-weight="700" fill="${accent ? theme.page : theme.mid}">${index + 1}</text>`);
    const lines = wrap(item, 18).slice(0, 3);
    lines.forEach((line, lineIdx) => {
      parts.push(`<text x="${x + 68}" y="${nodeY + 48 + lineIdx * 30}" font-family="ui-sans-serif, system-ui, sans-serif" font-size="${lineIdx === 0 ? 25 : 20}" font-weight="${lineIdx === 0 ? 650 : 400}" fill="${theme.hi}">${escapeXml(line)}</text>`);
    });
    if (index < items.slice(0, 3).length - 1) {
      const ax = x + nodeW + 10;
      const ay = nodeY + nodeH / 2;
      parts.push(`<path d="M${ax} ${ay} H${ax + gap - 20}" stroke="${theme.face}" stroke-width="3" stroke-linecap="round"/>`);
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
