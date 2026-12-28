import React from "react";
import { Composition } from "remotion";
import activeProject from "./generated/active-project.json";
import { FullProject } from "./full/FullProject";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="VideoProject"
      component={FullProject}
      durationInFrames={activeProject.total_frames || 1}
      fps={activeProject.fps || 30}
      width={activeProject.width || 1080}
      height={activeProject.height || 1920}
    />
  );
};
