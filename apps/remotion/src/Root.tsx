import React from "react";
import { Composition } from "remotion";
import project from "./generated/project.json";
import activeProject from "./generated/active-project.json";
import { Main } from "./Main";
import { FullProject } from "./full/FullProject";

const totalFrames = project.scenes.reduce((sum, scene) => sum + scene.duration_frames, 0);

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="Phase0Test"
        component={Main}
        durationInFrames={totalFrames}
        fps={project.video.fps}
        width={project.video.width}
        height={project.video.height}
      />
      <Composition
        id="VideoProject"
        component={FullProject}
        durationInFrames={activeProject.total_frames || 1}
        fps={activeProject.fps || 30}
        width={activeProject.width || 1080}
        height={activeProject.height || 1920}
      />
    </>
  );
};
