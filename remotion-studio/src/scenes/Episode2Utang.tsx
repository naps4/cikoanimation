import React from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { loadFont as loadSans } from "@remotion/google-fonts/PlusJakartaSans";
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";
import {
  AUDIO_PATHS,
  CameraKeyframe,
  ENABLE_AUDIO,
  EPS2_DURATION_SEC,
  EPS2_FPS,
  EPS2_TOTAL_FRAMES,
  SCENES,
  SFX_PATHS,
  SceneConfig,
  bgmVolume,
  getSceneAtFrame,
} from "../data/episode2Timeline";
import { Scene3DPrototype } from "../three/Scene3DPrototype";
import { AmnesiaMeter } from "../ui/AmnesiaMeter";
import { CalendarFlip } from "../ui/CalendarFlip";
import { ChatOverlay } from "../ui/ChatOverlay";
import { CikoOverlay } from "../ui/CikoOverlay";
import { SocialFrame } from "../ui/SocialFrame";

const { fontFamily: sansFont } = loadSans("normal", { weights: ["700", "800"], subsets: ["latin"] });
const { fontFamily: monoFont } = loadMono("normal", { weights: ["700"], subsets: ["latin"] });

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smooth(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function interpolateCamera(a: CameraKeyframe, b: CameraKeyframe, t: number): Required<CameraKeyframe> {
  const e = smooth(t);
  return {
    position: [
      lerp(a.position[0], b.position[0], e),
      lerp(a.position[1], b.position[1], e),
      lerp(a.position[2], b.position[2], e),
    ],
    lookAt: [
      lerp(a.lookAt[0], b.lookAt[0], e),
      lerp(a.lookAt[1], b.lookAt[1], e),
      lerp(a.lookAt[2], b.lookAt[2], e),
    ],
    fov: lerp(a.fov ?? 48, b.fov ?? 48, e),
  };
}

function resolveSceneFrameState(scene: SceneConfig, sec: number) {
  const afterCut = scene.cutSec !== undefined && sec >= scene.cutSec;
  const camStart =
    afterCut && scene.cameraAfterCutStart ? scene.cameraAfterCutStart : scene.cameraStart;
  const camEnd =
    afterCut && scene.cameraAfterCutEnd ? scene.cameraAfterCutEnd : scene.cameraEnd;

  const spanStart = afterCut && scene.cutSec !== undefined ? scene.cutSec : scene.startSec;
  const spanEnd = !afterCut && scene.cutSec !== undefined ? scene.cutSec : scene.endSec;
  const t = spanEnd > spanStart ? (sec - spanStart) / (spanEnd - spanStart) : 0;

  const camera = interpolateCamera(camStart, camEnd, t);
  const charA =
    scene.hideCharacters
      ? { ...scene.charA, visible: false }
      : afterCut && scene.charAAfterCut
      ? scene.charAAfterCut
      : scene.charA;
  const charB =
    scene.hideCharacters
      ? { ...scene.charB, visible: false }
      : afterCut && scene.charBAfterCut
      ? scene.charBAfterCut
      : scene.charB;

  return { camera, charA, charB };
}

/**
 * Renders max-2-line mobile-friendly subtitle with high-contrast Neo-Brutalism
 * keyword highlights (`yellow` or `red`) for fast readability on phone screens.
 */
const HighlightedSubtitle: React.FC<{
  text: string;
  highlights: string[];
  color: "yellow" | "red";
}> = ({ text, highlights, color }) => {
  const lines = text.split("\n").slice(0, 2);
  const badgeBg = color === "red" ? "#EF4444" : "#FDE047";
  const badgeFg = color === "red" ? "#FFFFFF" : "#111111";

  const renderLine = (line: string, lineIdx: number) => {
    if (!highlights.length) return line;
    const escaped = highlights
      .map((h) => h.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      .join("|");
    const regex = new RegExp(`(${escaped})`, "gi");
    const parts = line.split(regex);
    return parts.map((part, i) => {
      const matched = highlights.some((h) => h.toLowerCase() === part.toLowerCase());
      if (!matched) return <React.Fragment key={`${lineIdx}-${i}`}>{part}</React.Fragment>;
      return (
        <span
          key={`${lineIdx}-${i}`}
          style={{
            backgroundColor: badgeBg,
            color: badgeFg,
            border: "3px solid #111111",
            borderRadius: 10,
            padding: "1px 8px",
            marginLeft: 2,
            marginRight: 2,
            display: "inline-block",
            lineHeight: 1.15,
          }}
        >
          {part}
        </span>
      );
    });
  };

  return (
    <>
      {lines.map((ln, idx) => (
        <div key={idx} style={{ marginTop: idx > 0 ? 6 : 0 }}>
          {renderLine(ln, idx)}
        </div>
      ))}
    </>
  );
};

/**
 * YouTube Shorts 9:16 composition ("Episode2Utang").
 * - Single persistent <ThreeCanvas> layer (`Scene3DPrototype`) running across all 1500 frames.
 * - 100% deterministic frame math (`useCurrentFrame`, `interpolate`, `spring`) — no `useFrame` clock.
 * - TikTok/Reels/Shorts safe zone compliant (top >= 220px, right >= 130px, bottom >= 360px clear).
 */
export const Episode2Utang: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const sec = frame / fps;

  const scene = getSceneAtFrame(frame);
  const { camera, charA, charB } = resolveSceneFrameState(scene, sec);

  const secFrames = Math.round(scene.startSec * fps);
  const localFrame = Math.max(0, frame - secFrames);

  const hookPop =
    scene.id === 1
      ? 1
      : spring({
          frame: localFrame,
          fps,
          config: { damping: 13, stiffness: 200, mass: 0.72 },
        });

  const scene1Zoom = interpolate(frame, [0, 60, 120], [1.0, 1.0, 1.06], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const scene9Zoom = interpolate(frame, [1350, EPS2_TOTAL_FRAMES - 1], [1.06, 1.0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const bannerVisible =
    scene.id === 1 ||
    scene.id === 2 ||
    scene.id === 7 ||
    scene.id === 9 ||
    (scene.id === 3 && sec >= 12);

  return (
    <AbsoluteFill style={{ backgroundColor: "#FEF3C7" }}>
      {ENABLE_AUDIO && (
        <>
          <Audio src={staticFile(AUDIO_PATHS.vo)} />
          <Audio src={staticFile(AUDIO_PATHS.bgm)} volume={(f) => bgmVolume(f)} loop />
          {SCENES.flatMap((sc) =>
            sc.sfxTriggers.map((sfx, idx) => (
              <Sequence
                key={`sfx-${sc.id}-${idx}`}
                from={Math.max(0, Math.round(sfx.atSec * fps))}
                durationInFrames={45}
              >
                <Audio src={staticFile(SFX_PATHS[sfx.key])} volume={sfx.volume ?? 0.75} />
              </Sequence>
            ))
          )}
        </>
      )}

      {/* Layer 1: Single Persistent 3D World across entire composition */}
      <Scene3DPrototype
        frame={frame}
        width={width}
        height={height}
        location={scene.lokasi}
        cameraPosition={camera.position}
        cameraLookAt={camera.lookAt}
        cameraFov={camera.fov}
        charA={charA}
        charB={charB}
      />

      {/* Layer 2: Safe-Zone Top Chip & Contrast Neo-Brutalism Headlines */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          paddingTop: 224,
          paddingLeft: 64,
          paddingRight: 140,
          pointerEvents: "none",
          fontFamily: sansFont,
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            backgroundColor: scene.id === 1 ? "#EF4444" : "#FFFFFF",
            color: scene.id === 1 ? "#FFFFFF" : "#111111",
            border: "5px solid #111111",
            borderRadius: 999,
            padding: "10px 22px",
            boxShadow: "6px 7px 0px #111111",
            fontFamily: monoFont,
            fontSize: 22,
          }}
        >
          <span
            style={{
              width: 13,
              height: 13,
              borderRadius: "50%",
              backgroundColor: scene.id === 1 ? "#FDE047" : "#EF4444",
              border: "2.5px solid #111111",
            }}
          />
          <span>{scene.chipLabel}</span>
        </div>

        {bannerVisible && (
          <div
            style={{
              marginTop: 18,
              transform: `scale(${(0.9 + 0.1 * hookPop).toFixed(3)})`,
              transformOrigin: "top left",
            }}
          >
            <div
              style={{
                display: "inline-block",
                backgroundColor: scene.id === 7 ? "#EF4444" : "#FDE047",
                color: scene.id === 7 ? "#FFFFFF" : "#111111",
                border: "6px solid #111111",
                borderRadius: 22,
                padding: "14px 24px",
                boxShadow: "9px 11px 0px #111111",
                fontSize: scene.id === 1 || scene.id === 9 ? 46 : 38,
                fontWeight: 800,
                lineHeight: 1.16,
              }}
            >
              {scene.teksLayar}
            </div>
          </div>
        )}
      </div>

      {/* Layer 3: Scene-Specific Sequences (2D Overlays & Si Ciko) */}
      <Sequence from={0} durationInFrames={Math.round(4 * fps)}>
        <CikoOverlay pose="sombong" layout="center" instantAppear zoomScale={scene1Zoom} />
      </Sequence>
      <Sequence from={Math.round(2 * fps)} durationInFrames={Math.round(2 * fps)}>
        <AbsoluteFill style={{ pointerEvents: "none" }}>
          <div
            style={{
              position: "absolute",
              top: 1055,
              left: 72,
              right: 148,
              textAlign: "center",
              fontFamily: sansFont,
            }}
          >
            <div
              style={{
                display: "inline-block",
                backgroundColor: "#FDE047",
                color: "#111111",
                border: "6px solid #111111",
                borderRadius: 22,
                padding: "16px 26px",
                boxShadow: "9px 11px 0px #111111",
                fontSize: 38,
                fontWeight: 800,
              }}
            >
              MANTRA HILANG INGATAN! ✨
            </div>
          </div>
        </AbsoluteFill>
      </Sequence>

      <Sequence from={Math.round(10 * fps)} durationInFrames={Math.round(2.1 * fps)}>
        <ChatOverlay mode="ramah" topPx={310} />
      </Sequence>
      <Sequence from={Math.round(12.6 * fps)} durationInFrames={Math.round(2.4 * fps)}>
        <CikoOverlay pose="syok" layout="corner" cardText="MELAS MODE ON!" cardVariant="yellow" />
      </Sequence>

      <Sequence from={Math.round(17 * fps)} durationInFrames={Math.round(4 * fps)}>
        <AmnesiaMeter topPx={304} />
      </Sequence>

      <Sequence from={Math.round(21 * fps)} durationInFrames={Math.round(3 * fps)}>
        <ChatOverlay mode="centangSatu" topPx={304} />
      </Sequence>
      <Sequence from={Math.round(24 * fps)} durationInFrames={Math.round(3 * fps)}>
        <CalendarFlip topPx={320} />
      </Sequence>

      <Sequence from={Math.round(30 * fps)} durationInFrames={Math.round(3 * fps)}>
        <SocialFrame topPx={304} />
      </Sequence>

      <Sequence from={Math.round(42 * fps)} durationInFrames={Math.round(3 * fps)}>
        <CikoOverlay
          pose="ngakak"
          layout="corner"
          cardText="NGEMIS DUIT SENDIRI!"
          cardVariant="pink"
        />
      </Sequence>

      <Sequence from={Math.round(45 * fps)} durationInFrames={EPS2_TOTAL_FRAMES - Math.round(45 * fps)}>
        <CikoOverlay pose="nunjuk" layout="center" instantAppear zoomScale={scene9Zoom} />
      </Sequence>

      {/* Layer 4: Enlarged 2-line Highlighted Subtitle Bar (safe above 360px bottom margin) */}
      <div
        style={{
          position: "absolute",
          bottom: 372,
          left: 56,
          right: 136,
          pointerEvents: "none",
          fontFamily: sansFont,
        }}
      >
        <div
          style={{
            backgroundColor: "rgba(255, 253, 245, 0.97)",
            border: "5px solid #111111",
            borderRadius: 24,
            padding: "16px 22px",
            boxShadow: "8px 10px 0px #111111",
            color: "#111111",
            fontSize: 36,
            fontWeight: 800,
            lineHeight: 1.24,
          }}
        >
          <HighlightedSubtitle
            text={scene.subtitleLines}
            highlights={scene.highlightWords}
            color={scene.highlightColor ?? "yellow"}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const EPISODE2_UTANG_FPS = EPS2_FPS;
export const EPISODE2_UTANG_FRAMES = EPS2_TOTAL_FRAMES;
export const EPISODE2_UTANG_DURATION_SEC = EPS2_DURATION_SEC;
