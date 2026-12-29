// Deterministic functional-animation check: applies the exact AnimatedSvg
// attribute updates at two progress values and screenshots each SVG.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const PROJECT_DIR = join(HERE, "..");
const CHROME = process.env.CHROME_BIN || "/usr/bin/google-chrome";
const OUT = "/tmp/h2-anim-check";
mkdirSync(OUT, { recursive: true });

const svgFiles = readdirSync(join(PROJECT_DIR, "assets/svg")).filter((f) => /^scene_\d+_diagram\.svg$/.test(f)).sort();
const report = [];

function htmlFor(svg, progress, durationSeconds) {
  return `<!doctype html><html><body style="margin:0;background:#0B0F17;display:flex;align-items:center;justify-content:center;width:1000px;height:1000px;overflow:hidden">
<div style="width:960px;height:960px">${svg.replace(/^\s*<\?xml[^>]*\?>\s*/i, "")}</div>
<script>
const progress=${progress}; const time=${progress * durationSeconds};
const svg=document.querySelector("svg"); svg.style.width="100%"; svg.style.height="100%"; svg.style.display="block";
svg.querySelectorAll('[data-anim="spin"]').forEach((el)=>{const cx=Number(el.getAttribute("data-cx")||500);const cy=Number(el.getAttribute("data-cy")||500);const turns=Number(el.getAttribute("data-turns")||2);const direction=Number(el.getAttribute("data-direction")||1);el.setAttribute("transform","rotate("+(progress*turns*360*direction).toFixed(2)+" "+cx+" "+cy+")");});
svg.querySelectorAll('[data-anim="pulse"]').forEach((el)=>{const min=Number(el.getAttribute("data-min")||0.45);const delay=Number(el.getAttribute("data-delay")||0);const period=Number(el.getAttribute("data-period")||1.5);const wave=0.5+0.5*Math.sin((progress*period-delay)*Math.PI*2);el.style.opacity=(min+(1-min)*wave).toFixed(3);});
svg.querySelectorAll('[data-anim="flow"]').forEach((el)=>{const dash=el.getAttribute("data-dash")||"8 12";const values=dash.split(/\\s+/).map(Number).filter((n)=>Number.isFinite(n)&&n>0);const period=values.reduce((a,b)=>a+b,0)||20;const speed=Number(el.getAttribute("data-flow")||100);const offset=(time*speed)%period;el.style.strokeDasharray=dash;el.style.strokeDashoffset=(-offset).toFixed(2);});
svg.querySelectorAll('[data-anim="oscillate"]').forEach((el)=>{const axis=el.getAttribute("data-axis")||"y";const amp=Number(el.getAttribute("data-amp")||10);const turns=Number(el.getAttribute("data-turns")||2);const offset=Math.sin(progress*Math.PI*2*turns)*amp;const dx=axis==="x"?offset:0;const dy=axis==="y"?offset:0;el.setAttribute("transform","translate("+dx.toFixed(2)+" "+dy.toFixed(2)+")");});
</script></body></html>`;
}

for (const file of svgFiles) {
  const svg = readFileSync(join(PROJECT_DIR, "assets/svg", file), "utf8");
  const sceneId = file.replace("_diagram.svg", "");
  const durationSeconds = 8;
  for (const [tag, progress] of [["a", 0.2], ["b", 0.7]]) {
    const htmlPath = join(OUT, `${sceneId}_${tag}.html`);
    const pngPath = join(OUT, `${sceneId}_${tag}.png`);
    writeFileSync(htmlPath, htmlFor(svg, progress, durationSeconds));
    execFileSync(CHROME, ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1", "--window-size=1000,1000", `--screenshot=${pngPath}`, `file://${htmlPath}`], { stdio: "pipe" });
  }
  report.push({ scene_id: sceneId, a: join(OUT, `${sceneId}_a.png`), b: join(OUT, `${sceneId}_b.png`) });
}
writeFileSync(join(OUT, "frames.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.map((r) => r.scene_id)));
