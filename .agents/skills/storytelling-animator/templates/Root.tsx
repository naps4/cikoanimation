import React from "react";
import { Composition } from "remotion";
import { MainStory, MainStoryProps } from "./MainStory";
import storyboardData from "../../project/storyboard.json";

const fps = storyboardData.fps ?? 60;
const computedFrames = storyboardData.scenes.reduce(
  (acc, scene) => acc + Math.max(1, Math.round(scene.duration_sec * fps)),
  0
);
const totalFrames = storyboardData.totalFrames ?? Math.max(1, computedFrames);

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="MainStory"
        component={MainStory}
        durationInFrames={totalFrames}
        fps={fps}
        width={storyboardData.width ?? 1080}
        height={storyboardData.height ?? 1920}
        calculateMetadata={({ props }: { props: MainStoryProps }) => {
          const sb = props?.storyboard;
          return {
            width: sb?.width ?? storyboardData.width ?? 1080,
            height: sb?.height ?? storyboardData.height ?? 1920,
            fps: sb?.fps ?? fps,
            durationInFrames: sb?.totalFrames ?? totalFrames,
          };
        }}
      />
    </>
  );
};
