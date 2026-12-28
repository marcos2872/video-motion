import React from "react";
import { project } from "../project";
import type { Scene } from "../types";
import { HookScene } from "./HookScene";
import { OutroScene } from "./OutroScene";
import { SvgScene } from "./SvgScene";
import { CadScene } from "./CadScene";
import { Procedural3DScene } from "./Procedural3DScene";

export const SceneRenderer: React.FC<{ scene: Scene; index: number; total: number; extend?: number }> = ({ scene, index, total, extend = 0 }) => {
  const kind = scene.asset_plan?.kind || "";
  if (scene.visual_strategy === "procedural_webgl" || kind === "procedural_3d") return <Procedural3DScene scene={scene} index={index} total={total} extend={extend} />;
  if (scene.visual_strategy === "cad_3d" || kind === "cad") return <CadScene scene={scene} index={index} total={total} extend={extend} />;
  if (scene.svgAsset && (kind === "anatomy" || kind === "svg_template" || scene.visual_strategy === "anatomy_isometric" || scene.visual_strategy === "svg_diagram")) {
    return <SvgScene scene={scene} index={index} total={total} extend={extend} />;
  }
  if (scene.asset_plan?.design === "outro" || index === project.scenes.length - 1) return <OutroScene scene={scene} index={index} total={total} extend={extend} />;
  return <HookScene scene={scene} index={index} total={total} extend={extend} />;
};
