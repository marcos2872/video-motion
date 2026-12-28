import type { CSSProperties } from "react";
import { project } from "../project";

export type ThemeTokens = {
  bg: string;
  card: string;
  line: string;
  ink: string;
  mid: string;
  dim: string;
  accent: string;
  accentSoft: string;
  accent2: string;
  gradientFrom: string;
  gradientTo: string;
  captionBg: string;
  captionBorder: string;
  displayFont: string;
  bodyFont: string;
  monoFont: string;
  titleWeight: number;
  titleTracking: number;
  captionWeight: number;
  backgroundStyle: "radial" | "grid" | "mesh";
};

type RawStyle = {
  colors?: Record<string, string>;
  fonts?: Record<string, string>;
  typography?: Record<string, unknown>;
  motion?: Record<string, unknown>;
};

const raw = (project.styleTokens || {}) as RawStyle;
const colors = raw.colors || {};
const fonts = raw.fonts || {};
const typo = raw.typography || {};

export const theme: ThemeTokens = {
  bg: colors.bg || colors.page || "#0B0F17",
  card: colors.card || "#111722",
  line: colors.line || "#263247",
  ink: colors.ink || colors.hi || "#F2EDE3",
  mid: colors.mid || "#9BA9BC",
  dim: colors.dim || "#5A6A7E",
  accent: colors.accent || colors.face || "#FFB454",
  accentSoft: colors.accentSoft || "rgba(255,180,84,.14)",
  accent2: colors.accent2 || colors.face || "#FB923C",
  gradientFrom: colors.gradientFrom || "#162033",
  gradientTo: colors.gradientTo || colors.bg || colors.page || "#0B0F17",
  captionBg: colors.captionBg || "rgba(11,15,23,.9)",
  captionBorder: colors.captionBorder || colors.line || "#263247",
  displayFont: fonts.display || "ui-sans-serif, system-ui, -apple-system, sans-serif",
  bodyFont: fonts.body || "ui-sans-serif, system-ui, -apple-system, sans-serif",
  monoFont: fonts.mono || "ui-monospace, Menlo, monospace",
  titleWeight: Number(typo.titleWeight || 750),
  titleTracking: Number(typo.titleTracking ?? -1.5),
  captionWeight: Number(typo.captionWeight || 550),
  backgroundStyle: (typo.backgroundStyle as ThemeTokens["backgroundStyle"]) || "radial",
};

export function backdropStyle(t: ThemeTokens = theme): CSSProperties {
  if (t.backgroundStyle === "grid") {
    return {
      backgroundColor: t.bg,
      backgroundImage: `linear-gradient(${t.line}33 1px, transparent 1px), linear-gradient(90deg, ${t.line}33 1px, transparent 1px), radial-gradient(circle at 50% 40%, ${t.gradientFrom} 0%, ${t.gradientTo} 74%)`,
      backgroundSize: "54px 54px, 54px 54px, 100% 100%",
    };
  }
  if (t.backgroundStyle === "mesh") {
    return {
      backgroundColor: t.bg,
      backgroundImage: `radial-gradient(circle at 18% 18%, ${t.gradientFrom} 0%, transparent 52%), radial-gradient(circle at 84% 30%, ${t.accent}22 0%, transparent 46%), radial-gradient(circle at 50% 82%, ${t.accent2}18 0%, transparent 54%), linear-gradient(160deg, ${t.gradientFrom} 0%, ${t.gradientTo} 100%)`,
    };
  }
  return {
    backgroundColor: t.bg,
    backgroundImage: `radial-gradient(circle at 50% 44%, ${t.gradientFrom} 0%, ${t.gradientTo} 68%)`,
  };
}
