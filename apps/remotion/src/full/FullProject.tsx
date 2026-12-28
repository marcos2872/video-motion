import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile } from "remotion";
import { project } from "../project";
import { theme } from "../theme/theme";
import { TRANSITION_FRAMES } from "../motion/utils";
import { SceneRenderer } from "../scenes/SceneRenderer";
import { CaptionOverlay } from "../components/CaptionOverlay";

export const FullProject: React.FC = () => {
  const scenes = project.scenes;
  return (
    <AbsoluteFill style={{ backgroundColor: theme.bg }}>
      <Audio src={staticFile(project.audio)} />
      {scenes.map((scene, index) => {
        const extend = index < scenes.length - 1 ? TRANSITION_FRAMES : 0;
        return (
          <Sequence key={scene.scene_id} from={scene.start_frame} durationInFrames={scene.duration_frames + extend}>
            <SceneRenderer scene={scene} index={index} total={scenes.length} extend={extend} />
          </Sequence>
        );
      })}
      <CaptionOverlay />
    </AbsoluteFill>
  );
};