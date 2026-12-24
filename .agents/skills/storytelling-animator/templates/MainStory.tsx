import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import { TransitionPresentation, TransitionSeries, springTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import {
  blurry,
  flicker,
  glitch,
  overlapping,
  paperRip,
  spatialPan,
  zoomPunch,
} from "./components/CustomTransitions";
import {
  CharacterPose,
  CharacterRig,
  GlassesMode,
  MascotVariant,
  PawAction,
} from "./components/CharacterRig";
import { BackgroundEffect, ParallaxStage, StageTheme } from "./components/ParallaxStage";
import { TypewriterCaptions, WordTiming } from "./components/TypewriterCaptions";
import { DynamicCaptions } from "./components/DynamicCaptions";
import { AnimatedProp, ImageFrameStyle, PropEntrance, PropType } from "./components/AnimatedProp";
import { HubNode, ShowcaseCard, ShowcaseCardType, SliderDeckItem } from "./components/ShowcaseCard";
import { TopBar } from "./components/TopBar";

import defaultStoryboard from "../../project/storyboard.json";
import defaultCaptions from "../../project/audio/captions.json";
import defaultAudioLevels from "../../project/audio/audio_levels.json";

const TRANSITION_FRAMES = 12;

export interface StoryboardScene {
  id: string;
  narration: string;
  duration_sec: number;
  theme?: StageTheme;
  bgEffect?: BackgroundEffect;
  captionPosition?: "top" | "middle" | "bottom";
  transition?:
    | "fade"
    | "slide"
    | "spatial_pan"
    | "spatial_pan_right"
    | "spatial_pan_up"
    | "spatial_pan_down"
    | "wipe"
    | "glitch"
    | "overlapping"
    | "flicker"
    | "blurry"
    | "zoom_punch"
    | "paper_rip"
    | "none";
  camera?: {
    zoomStart?: number;
    zoomEnd?: number;
    panX?: number;
    panY?: number;
    shake?: number;
  };
  cards?: Array<{
    type: ShowcaseCardType;
    x?: number;
    y?: number;
    width?: number;
    stepBadge?: string;
    headerText?: string;
    title?: string;
    subtitle?: string;
    lines?: string[];
    calloutLeft?: string;
    calloutRight?: string;
    value?: number;
    suffix?: string;
    nodes?: HubNode[];
    slides?: SliderDeckItem[];
    highlightIndex?: number;
    accentWord?: string;
    scale?: number;
  }>;
  characters?: Array<{
    id: string;
    variant?: MascotVariant;
    pose?: CharacterPose;
    x?: number;
    y?: number;
    scale?: number;
    flipX?: boolean;
    skinColor?: string;
    capColor?: string;
    leaderTarget?: { x: number; y: number };
    glassesMode?: GlassesMode;
    pawAction?: PawAction;
  }>;
  props?: Array<{
    type: PropType;
    x?: number;
    y?: number;
    scale?: number;
    rotation?: number;
    zIndex?: number;
    frameStyle?: ImageFrameStyle;
    delayFrames?: number;
    entrance?: PropEntrance;
    playSfx?: boolean;
    sfxFile?: string;
    label?: string;
    value?: number;
    suffix?: string;
    imageSrc?: string;
    beforeLabel?: string;
    afterLabel?: string;
    beforeValue?: number;
    afterValue?: number;
  }>;
}

export interface StoryboardData {
  title: string;
  handle?: string;
  hideTopBar?: boolean;
  theme?: StageTheme;
  captionStyle?: "typewriter" | "bottom";
  mascotVariant?: MascotVariant;
  fps?: number;
  width?: number;
  height?: number;
  totalFrames?: number;
  palette: {
    bg?: string;
    primary: string;
    accent: string;
    text?: string;
  };
  audio?: {
    bgm?: string;
    bgmVolume?: number;
  };
  scenes: StoryboardScene[];
}

export interface MainStoryProps {
  storyboard?: StoryboardData;
  captions?: WordTiming[];
  audioLevels?: number[];
}

const getPresentation = (type?: string): TransitionPresentation<Record<string, unknown>> => {
  switch (type) {
    case "glitch":
      return glitch() as unknown as TransitionPresentation<Record<string, unknown>>;
    case "overlapping":
      return overlapping() as unknown as TransitionPresentation<Record<string, unknown>>;
    case "flicker":
      return flicker() as unknown as TransitionPresentation<Record<string, unknown>>;
    case "blurry":
      return blurry() as unknown as TransitionPresentation<Record<string, unknown>>;
    case "zoom_punch":
      return zoomPunch() as unknown as TransitionPresentation<Record<string, unknown>>;
    case "paper_rip":
      return paperRip() as unknown as TransitionPresentation<Record<string, unknown>>;
    case "wipe":
      return wipe({ direction: "from-left" }) as unknown as TransitionPresentation<Record<string, unknown>>;
    case "fade":
      return fade() as unknown as TransitionPresentation<Record<string, unknown>>;
    case "spatial_pan":
      return spatialPan({ direction: "left" }) as unknown as TransitionPresentation<Record<string, unknown>>;
    case "spatial_pan_right":
      return spatialPan({ direction: "right" }) as unknown as TransitionPresentation<Record<string, unknown>>;
    case "spatial_pan_up":
      return spatialPan({ direction: "up" }) as unknown as TransitionPresentation<Record<string, unknown>>;
    case "spatial_pan_down":
      return spatialPan({ direction: "down" }) as unknown as TransitionPresentation<Record<string, unknown>>;
    case "slide":
    default:
      return slide({ direction: "from-right" }) as unknown as TransitionPresentation<Record<string, unknown>>;
  }
};

const getTransitionSfx = (prevTransition?: string): string | null => {
  switch (prevTransition) {
    case "paper_rip":
      return "sfx/paper_rip.mp3";
    case "glitch":
    case "flicker":
      return "sfx/glitch.mp3";
    case "zoom_punch":
      return "sfx/zoom_swoosh.mp3";
    case "slide":
    case "spatial_pan":
    case "spatial_pan_right":
    case "spatial_pan_up":
    case "spatial_pan_down":
    case "overlapping":
    case "wipe":
    case "blurry":
      return "sfx/whoosh.mp3";
    default:
      return null;
  }
};

export const MainStory: React.FC<MainStoryProps> = ({
  storyboard = defaultStoryboard as StoryboardData,
  captions = defaultCaptions as WordTiming[],
  audioLevels = defaultAudioLevels as number[],
}) => {
  const { fps } = useVideoConfig();
  const scenes = storyboard.scenes;
  const globalTheme = storyboard.theme ?? "paper_dot";
  const isDarkGlobal = globalTheme === "dark";
  let accumulatedMs = 0;
  let accumulatedFrames = 0;

  const sceneThemes = scenes.reduce<
    Array<{
      startMs: number;
      endMs: number;
      dark: boolean;
      captionPosition: "top" | "middle" | "bottom";
    }>
  >((acc, scene) => {
    const startMs = acc.length > 0 ? acc[acc.length - 1].endMs : 0;
    const endMs = startMs + scene.duration_sec * 1000;
    acc.push({
      startMs,
      endMs,
      dark: sceneIsDark(scene.theme ?? globalTheme),
      captionPosition: scene.captionPosition ?? "top",
    });
    return acc;
  }, []);

  return (
    <AbsoluteFill style={{ backgroundColor: storyboard.palette.bg ?? "#F6F5F0" }}>
      <Audio src={staticFile(storyboard.audio?.voiceover ?? "audio/voiceover.mp3")} />
      {storyboard.audio?.bgm && (
        <Audio
          src={staticFile(storyboard.audio.bgm)}
          volume={(f) => {
            // Dynamic real-time auto audio ducking driven by voiceover RMS audioLevels
            const baseVol = storyboard.audio?.bgmVolume ?? 0.18;
            const winStart = Math.max(0, f - 10);
            const winEnd = Math.min(audioLevels.length - 1, f + 10);
            let peak = 0;
            for (let k = winStart; k <= winEnd; k++) {
              if ((audioLevels[k] ?? 0) > peak) peak = audioLevels[k] ?? 0;
            }
            // Duck smoothly to 32% of baseVol while narrator speaks; swell gently to 100% in pauses
            return peak > 0.08 ? baseVol * 0.32 : baseVol;
          }}
          loop
        />
      )}

      <TransitionSeries>
        {scenes.map((scene, idx) => {
          const isLast = idx === scenes.length - 1;
          const transitionType = scene.transition ?? "slide";
          const hasTransition = !isLast && transitionType !== "none";
          const exactSceneFrames = Math.max(1, Math.round(scene.duration_sec * fps));
          const sequenceFrames = hasTransition
            ? exactSceneFrames + TRANSITION_FRAMES
            : exactSceneFrames;
          const sceneTheme = scene.theme ?? globalTheme;
          const sceneStartMs = accumulatedMs;
          const sceneStartFrame = accumulatedFrames;
          accumulatedMs += scene.duration_sec * 1000;
          accumulatedFrames += exactSceneFrames;

          const prevTransitionSfx = idx > 0 ? getTransitionSfx(scenes[idx - 1]?.transition ?? "slide") : null;

          return (
            <React.Fragment key={scene.id}>
              <TransitionSeries.Sequence durationInFrames={sequenceFrames}>
                <ParallaxStage
                  theme={sceneTheme}
                  bgEffect={scene.bgEffect ?? "none"}
                  camera={{
                    zoomStart: scene.camera?.zoomStart ?? 1.0,
                    zoomEnd: scene.camera?.zoomEnd ?? 1.05,
                    panXEnd: scene.camera?.panX ?? -24,
                    panYEnd: scene.camera?.panY ?? 0,
                    shake: scene.camera?.shake ?? 0,
                  }}
                  backgroundLayer={
                    prevTransitionSfx ? (
                      <Sequence from={0} durationInFrames={24}>
                        <Audio src={staticFile(prevTransitionSfx)} volume={0.38} />
                      </Sequence>
                    ) : null
                  }
                  midgroundLayer={
                    <>
                      {scene.cards?.map((card, index) => (
                        <ShowcaseCard
                          key={`${scene.id}-card-${index}`}
                          type={card.type}
                          x={card.x ?? 540}
                          y={card.y ?? 860}
                          width={card.width ?? 820}
                          delayFrames={index * 10}
                          stepBadge={card.stepBadge}
                          headerText={card.headerText}
                          title={card.title}
                          subtitle={card.subtitle}
                          lines={card.lines}
                          calloutLeft={card.calloutLeft}
                          calloutRight={card.calloutRight}
                          value={card.value}
                          suffix={card.suffix}
                          nodes={card.nodes}
                          slides={card.slides}
                          highlightIndex={card.highlightIndex}
                          scale={card.scale}
                          accentWord={card.accentWord}
                          accentColor={storyboard.palette.accent}
                        />
                      ))}

                      {scene.props?.map((prop, index) => (
                        <AnimatedProp
                          key={`${scene.id}-prop-${index}`}
                          type={prop.type}
                          x={prop.x ?? 540}
                          y={prop.y ?? 620}
                          scale={prop.scale ?? 1}
                          rotation={prop.rotation ?? 0}
                          zIndex={prop.zIndex}
                          frameStyle={prop.frameStyle ?? "polaroid"}
                          delayFrames={prop.delayFrames ?? index * 16}
                          entrance={prop.entrance ?? "pop"}
                          color={storyboard.palette.primary}
                          accentColor={storyboard.palette.accent}
                          playSfx={prop.playSfx ?? true}
                          sfxFile={prop.sfxFile ?? "sfx/pop.mp3"}
                          label={prop.label}
                          value={prop.value}
                          suffix={prop.suffix}
                          imageSrc={prop.imageSrc}
                          beforeLabel={prop.beforeLabel}
                          afterLabel={prop.afterLabel}
                          beforeValue={prop.beforeValue}
                          afterValue={prop.afterValue}
                        />
                      ))}
                    </>
                  }
                  foregroundLayer={
                    <>
                      {scene.characters?.map((char) => {
                        const prevChar =
                          idx > 0
                            ? scenes[idx - 1]?.characters?.find((c) => c.id === char.id) ??
                              scenes[idx - 1]?.characters?.[0]
                            : undefined;
                        return (
                          <CharacterRig
                            key={char.id}
                            variant={char.variant ?? storyboard.mascotVariant ?? "pixel_cat"}
                            pose={char.pose ?? "talking"}
                            x={char.x ?? 760}
                            y={char.y ?? 1480}
                            scale={char.scale ?? 0.82}
                            prevX={prevChar?.x}
                            prevY={prevChar?.y}
                            prevScale={prevChar?.scale}
                            flipX={char.flipX ?? false}
                            primaryColor={storyboard.palette.primary}
                            skinColor={char.skinColor}
                            capColor={char.capColor}
                            leaderTarget={char.leaderTarget}
                            leaderColor={sceneIsDark(sceneTheme) ? "#FFFFFF" : "#111111"}
                            glassesMode={char.glassesMode}
                            pawAction={char.pawAction}
                            captions={captions}
                            sceneStartMs={sceneStartMs}
                            audioLevels={audioLevels}
                            sceneStartFrame={sceneStartFrame}
                          />
                        );
                      })}
                    </>
                  }
                />
              </TransitionSeries.Sequence>

              {hasTransition && (
                <TransitionSeries.Transition
                  presentation={getPresentation(transitionType)}
                  timing={springTiming({
                    config: { damping: 18, stiffness: 160, mass: 0.9 },
                    durationInFrames: TRANSITION_FRAMES,
                  })}
                />
              )}
            </React.Fragment>
          );
        })}
      </TransitionSeries>

      {!storyboard.hideTopBar && (
        <TopBar title={storyboard.title} handle={storyboard.handle ?? "@TheEngineer"} dark={isDarkGlobal} />
      )}

      {storyboard.captionStyle === "bottom" ? (
        <DynamicCaptions
          captions={captions}
          highlightColor={storyboard.palette.accent}
          textColor={storyboard.palette.text ?? "#FFFFFF"}
        />
      ) : (
        <TypewriterCaptions
          captions={captions}
          accentColor={storyboard.palette.accent}
          darkBackground={sceneIsDark(globalTheme)}
          sceneThemes={sceneThemes}
        />
      )}
    </AbsoluteFill>
  );
};

function sceneIsDark(theme: StageTheme): boolean {
  return theme === "dark" || theme === "sage";
}
