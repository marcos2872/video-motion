import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile } from "remotion";
import project from "./generated/project.json";
import { AnatomyScene } from "./scenes/AnatomyScene";
import { ThreeScene } from "./scenes/ThreeScene";

export const Main: React.FC = () => {
  const [scene1, scene2] = project.scenes;
  return (
    <AbsoluteFill style={{ backgroundColor: "#0B0F17" }}>
      <Audio src={staticFile("assets/audio/bed.wav")} />
      <Sequence durationInFrames={scene1.duration_frames}>
        <AnatomyScene durationInFrames={scene1.duration_frames} title={scene1.title} />
      </Sequence>
      <Sequence from={scene1.duration_frames} durationInFrames={scene2.duration_frames}>
        <ThreeScene durationInFrames={scene2.duration_frames} title={scene2.title} motion={scene2.motion} />
      </Sequence>
    </AbsoluteFill>
  );
};
