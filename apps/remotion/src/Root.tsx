import React from "react";
import { Composition } from "remotion";
import project from "./generated/project.json";
import { Main } from "./Main";

const totalFrames = project.scenes.reduce((sum, scene) => sum + scene.duration_frames, 0);

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="Phase0Test"
      component={Main}
      durationInFrames={totalFrames}
      fps={project.video.fps}
      width={project.video.width}
      height={project.video.height}
    />
  );
};
