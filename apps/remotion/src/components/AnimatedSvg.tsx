import React, { useLayoutEffect, useRef } from "react";

export const AnimatedSvg: React.FC<{ markup: string; frame: number; durationInFrames: number; fps: number }> = ({ markup, frame, durationInFrames, fps }) => {
  const ref = useRef<HTMLDivElement>(null);
  const progress = durationInFrames > 1 ? Math.min(1, frame / (durationInFrames - 1)) : 1;
  const time = frame / (fps || 30);
  useLayoutEffect(() => {
    const container = ref.current;
    const svg = container?.querySelector("svg") as SVGSVGElement | null;
    if (!svg) return;
    svg.style.width = "100%";
    svg.style.height = "auto";
    svg.style.maxHeight = "800px";
    svg.style.display = "block";
    svg.querySelectorAll('[data-anim="spin"]').forEach((node) => {
      const el = node as SVGElement;
      const cx = Number(el.getAttribute("data-cx") || 500);
      const cy = Number(el.getAttribute("data-cy") || 500);
      const turns = Number(el.getAttribute("data-turns") || 2);
      const direction = Number(el.getAttribute("data-direction") || 1);
      el.setAttribute("transform", `rotate(${(progress * turns * 360 * direction).toFixed(2)} ${cx} ${cy})`);
    });
    svg.querySelectorAll('[data-anim="pulse"]').forEach((node) => {
      const el = node as SVGElement;
      const min = Number(el.getAttribute("data-min") || 0.45);
      const delay = Number(el.getAttribute("data-delay") || 0);
      const period = Number(el.getAttribute("data-period") || 1.5);
      const wave = 0.5 + 0.5 * Math.sin((progress * period - delay) * Math.PI * 2);
      el.style.opacity = (min + (1 - min) * wave).toFixed(3);
    });
    svg.querySelectorAll('[data-anim="flow"]').forEach((node) => {
      const el = node as SVGElement;
      const dash = el.getAttribute("data-dash") || "8 12";
      const values = dash.split(/\s+/).map(Number).filter((n) => Number.isFinite(n) && n > 0);
      const period = values.reduce((sum, n) => sum + n, 0) || 20;
      const speed = Number(el.getAttribute("data-flow") || 100);
      const offset = (time * speed) % period;
      el.style.strokeDasharray = dash;
      el.style.strokeDashoffset = (-offset).toFixed(2);
    });
    svg.querySelectorAll('[data-anim="oscillate"]').forEach((node) => {
      const el = node as SVGElement;
      const axis = el.getAttribute("data-axis") || "y";
      const amp = Number(el.getAttribute("data-amp") || 10);
      const turns = Number(el.getAttribute("data-turns") || 2);
      const offset = Math.sin(progress * Math.PI * 2 * turns) * amp;
      const dx = axis === "x" ? offset : 0;
      const dy = axis === "y" ? offset : 0;
      el.setAttribute("transform", `translate(${dx.toFixed(2)} ${dy.toFixed(2)})`);
    });
  }, [markup, frame, durationInFrames, fps, progress, time]);
  return <div ref={ref} style={{ width: "100%", lineHeight: 0 }} dangerouslySetInnerHTML={{ __html: markup }} />;
};
