import React from "react";
import { Composition } from "remotion";
import { OtwToyFullV8, TOY_V8_FPS, TOY_V8_FRAMES } from "./videos/otw3d/OtwToyFullV8";
import { OtwToyFullV9, TOY_V9_FPS, TOY_V9_FRAMES } from "./videos/otw3d/OtwToyFullV9";
import { Ep2, EP2_FPS, EP2_FRAMES } from "./videos/otw3d/Ep2";
import { Episode2Utang, EPISODE2_UTANG_FPS, EPISODE2_UTANG_FRAMES } from "./scenes/Episode2Utang";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="OtwToyFullV8"
        component={OtwToyFullV8}
        durationInFrames={TOY_V8_FRAMES}
        fps={TOY_V8_FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="OtwToyFullV9"
        component={OtwToyFullV9}
        durationInFrames={TOY_V9_FRAMES}
        fps={TOY_V9_FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="Ep2"
        component={Ep2}
        durationInFrames={EP2_FRAMES}
        fps={EP2_FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="Episode2Utang"
        component={Episode2Utang}
        durationInFrames={EPISODE2_UTANG_FRAMES}
        fps={EPISODE2_UTANG_FPS}
        width={1080}
        height={1920}
      />
    </>
  );
};
