export function sanitizeSvg(svg) {
  return svg
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*')/gi, "")
    .replace(/\s(href|xlink:href|src)\s*=\s*("(?:https?:|javascript:)[^"]*"|'(?:https?:|javascript:)[^']*')/gi, "")
    .replace(/javascript:/gi, "");
}

export function validateSvg(svg) {
  const errors = [];
  const viewBoxMatch = svg.match(/viewBox="\s*(-?[\d.]+)[\s,]+(-?[\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)\s*"/);
  if (!/^\s*(?:<\?xml[^>]*\?>\s*)?<svg[\s>]/i.test(svg)) errors.push("root element must be <svg>");
  if (!viewBoxMatch) errors.push("missing or invalid viewBox");
  if (viewBoxMatch && (Number(viewBoxMatch[3]) <= 0 || Number(viewBoxMatch[4]) <= 0)) errors.push("viewBox has non-positive size");
  if (/<script\b/i.test(svg)) errors.push("script element found");
  if (/<foreignObject\b/i.test(svg)) errors.push("foreignObject element found");
  if (/\son[a-z]+\s*=/i.test(svg)) errors.push("event handler attribute found");
  if (/(?:href|xlink:href|src)\s*=\s*["']\s*(?:https?:|javascript:)/i.test(svg)) errors.push("external or javascript reference found");
  if (/\bjavascript:/i.test(svg)) errors.push("javascript: URI found");
  if (!/<path\b/i.test(svg)) errors.push("no vector paths found");
  const checks = {
    hasViewBox: Boolean(viewBoxMatch),
    noScripts: !/<script\b/i.test(svg),
    noEventHandlers: !/\son[a-z]+\s*=/i.test(svg),
    noExternalRefs: !/(?:href|xlink:href|src)\s*=\s*["']\s*(?:https?:|javascript:)/i.test(svg),
    vectorPaths: /<path\b/i.test(svg),
  };
  return { valid: errors.length === 0, errors, checks, viewBox: viewBoxMatch ? viewBoxMatch.slice(1).map(Number) : null };
}
