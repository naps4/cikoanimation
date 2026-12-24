import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { WordTiming } from "./TypewriterCaptions";

export type CharacterPose =
  | "idle"
  | "walking"
  | "pointing"
  | "shocked"
  | "talking"
  | "happy"
  | "laughing"
  | "excited"
  | "sad"
  | "thinking";

export type MascotVariant = "pixel_cat" | "chibi_head" | "chibi_full";
export type GlassesMode = "on" | "off" | "lowered" | "toggle";
export type PawAction = "none" | "point_up" | "cheer";

export interface CharacterRigProps {
  variant?: MascotVariant;
  pose?: CharacterPose;
  x?: number;
  y?: number;
  scale?: number;
  prevX?: number;
  prevY?: number;
  prevScale?: number;
  flipX?: boolean;
  primaryColor?: string;
  skinColor?: string;
  capColor?: string;
  leaderTarget?: { x: number; y: number };
  leaderColor?: string;
  glassesMode?: GlassesMode;
  pawAction?: PawAction;
  captions?: WordTiming[];
  sceneStartMs?: number;
  audioLevels?: number[];
  sceneStartFrame?: number;
}

const PIXEL_CAT_GRID = 28;

// Base 28x28 pixel-art cat WITHOUT sunglasses (so sunglasses can be rendered/animated separately!)
// 1=#111111 outline, 2=#9CA3AF grey fur, 3=#64748B dark grey fur, 4=#FEFCE8 cream fur,
// 5=#FB7185 pink ear/nose, 7=#38BDF8 cyan accent
const CAT_BODY_ROWS: string[] = [
  "............................",
  "............................",
  ".....11............11.......",
  "....1221..........1551......",
  "....12511........15551......",
  "....122221111111122251......",
  "....122222222222222331......",
  "....122222224422223331......",
  "....122222224422223331......",
  "....122222244442223331......",
  "....122222444444223331......",
  "....122222444444223331......",
  "....122222444444223331......",
  "....122224444444223331......",
  "....122224445544422333771...",
  "....122244444444442337771...",
  "....144444444444444377771...",
  "...14444444444444444777771..",
  "...14444444444444444777771..",
  "..144444444444444444477771..",
  "..1444444444444444444777771.",
  "..1444444444444444444777771.",
  ".14444444444444444444477771.",
  ".14444444444444444444477771.",
  ".11111111111111111111111111.",
  "............................",
  "............................",
  "............................",
];

// Separate pixel sunglasses layer (rows 9-13)
const GLASSES_ROWS: Array<{ y: number; row: string }> = [
  { y: 9, row: "...1111111111111111111111..." },
  { y: 10, row: "...1661111111111661111111..." },
  { y: 11, row: "...1166111111111166111111..." },
  { y: 12, row: "...1116611111..1116611111..." },
  { y: 13, row: "....1111111....1111111......" },
];

const CAT_PALETTE: Record<string, string> = {
  "1": "#111111",
  "2": "#9CA3AF",
  "3": "#64748B",
  "4": "#FEFCE8",
  "5": "#FB7185",
  "6": "#FFFFFF",
  "7": "#38BDF8",
};

export const CharacterRig: React.FC<CharacterRigProps> = ({
  variant = "pixel_cat",
  pose = "talking",
  x: targetX = 780,
  y: targetY = 1480,
  scale: targetScale = 0.82,
  prevX,
  prevY,
  prevScale,
  flipX = false,
  primaryColor = "#22252A",
  skinColor = "#FCD5B5",
  capColor = "#2A2C30",
  leaderTarget,
  leaderColor = "#111111",
  glassesMode,
  pawAction,
  captions = [],
  sceneStartMs = 0,
  audioLevels = [],
  sceneStartFrame = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const globalFrame = Math.max(0, sceneStartFrame + frame);
  const hasRealAudioLevels = audioLevels.length > 0;
  const currentLevel = hasRealAudioLevels
    ? audioLevels[Math.min(globalFrame, audioLevels.length - 1)] ?? 0
    : 0;

  const globalTimeMs = sceneStartMs + (frame / fps) * 1000;
  const activeWord = captions.find(
    (w) => globalTimeMs >= w.startMs - 20 && globalTimeMs <= w.endMs + 40
  );
  const isSpeaking = hasRealAudioLevels
    ? currentLevel >= 0.08
    : Boolean(activeWord) || (captions.length === 0 && pose === "talking");

  const popSpring = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 170, mass: 0.8 },
  });

  // Smoothly glide mascot from previous scene position/scale to current scene target
  const x = prevX !== undefined ? interpolate(popSpring, [0, 1], [prevX, targetX]) : targetX;
  const y = prevY !== undefined ? interpolate(popSpring, [0, 1], [prevY, targetY]) : targetY;
  const scale = prevScale !== undefined ? interpolate(popSpring, [0, 1], [prevScale, targetScale]) : targetScale;

  const floatY =
    pose === "excited"
      ? Math.abs(Math.sin(frame * 0.34)) * -14
      : pose === "laughing"
      ? Math.sin(frame * 0.65) * 6
      : pose === "happy"
      ? Math.abs(Math.sin(frame * 0.22)) * -10
      : pose === "sad"
      ? Math.sin(frame * 0.06) * 2 + 5
      : isSpeaking
      ? Math.sin(frame * 0.38) * 3
      : Math.sin(frame * 0.1) * 4;

  const eyeScaleY = pose === "shocked" ? 1.3 : pose === "sad" ? 0.65 : frame % 95 < 4 ? 0.1 : 1;
  const mouthOpen = isSpeaking
    ? 4 + Math.abs(Math.sin(frame * 0.55)) * 7
    : pose === "shocked" || pose === "laughing"
    ? 10
    : 0;

  const headTilt =
    pose === "laughing"
      ? Math.sin(frame * 0.5) * 5
      : pose === "excited"
      ? Math.sin(frame * 0.3) * 4
      : isSpeaking
      ? Math.sin(frame * 0.24) * 3
      : pose === "thinking"
      ? 8
      : pose === "shocked"
      ? -6
      : Math.sin(frame * 0.06) * 1.5;

  const anchorDotFill = leaderColor === "#FFFFFF" ? "#111111" : "#FFFFFF";

  const renderLeaderLine = () => {
    if (!leaderTarget) return null;
    const dx = leaderTarget.x - x;
    const dy = leaderTarget.y - y;
    const midX = dx * 0.45;
    const midY = dy * 0.15;
    return (
      <svg
        width="1080"
        height="1920"
        style={{
          position: "absolute",
          left: -x,
          top: -y,
          overflow: "visible",
          pointerEvents: "none",
        }}
      >
        <path
          d={`M ${x} ${y - 105 * scale} Q ${x + midX} ${y + midY}, ${leaderTarget.x} ${leaderTarget.y}`}
          fill="none"
          stroke={leaderColor}
          strokeWidth="4"
          strokeDasharray="6 12"
          strokeLinecap="round"
        />
        <circle
          cx={x}
          cy={y - 105 * scale}
          r="7"
          fill={anchorDotFill}
          stroke={leaderColor}
          strokeWidth="3.5"
        />
      </svg>
    );
  };

  if (variant === "pixel_cat") {
    let mouthState: "closed" | "half" | "wide" | "smile" = "closed";
    if (hasRealAudioLevels) {
      if (currentLevel >= 0.3) mouthState = "wide";
      else if (currentLevel >= 0.08) mouthState = "half";
      else mouthState = pose === "happy" || pose === "excited" ? "smile" : "closed";
    } else {
      const mouthWave = isSpeaking ? Math.sin(frame * 0.7) : -1;
      if (pose === "laughing" || pose === "shocked") mouthState = "wide";
      else if (!isSpeaking) mouthState = pose === "happy" || pose === "excited" ? "smile" : "closed";
      else mouthState = mouthWave > 0.25 ? "wide" : "half";
    }

    // Default glasses behavior based on pose if glassesMode is not explicitly set
    const resolvedGlasses: GlassesMode =
      glassesMode ??
      (pose === "shocked" || pose === "laughing" || pose === "excited" ? "toggle" : "on");

    // Default paw behavior based on pose if pawAction is not explicitly set
    const resolvedPaw: PawAction =
      pawAction ??
      (pose === "pointing" ? "point_up" : pose === "excited" || pose === "happy" ? "cheer" : "none");

    const px = 9; // 28 * 9 = 252px crisp pixel art

    // Animate sunglasses lift/lower for "toggle" or "lowered"
    const toggleSpring = spring({
      frame: Math.max(0, frame - 14),
      fps,
      config: { damping: 12, stiffness: 150, mass: 0.8 },
    });

    let glassesOffsetY = 0;
    let glassesOpacity = 1;
    let glassesRotate = 0;
    if (resolvedGlasses === "off") {
      glassesOpacity = 0;
    } else if (resolvedGlasses === "lowered") {
      glassesOffsetY = px * 2.2;
    } else if (resolvedGlasses === "toggle") {
      // Smoothly lift sunglasses up & tilt off the face to reveal expressive eyes!
      glassesOffsetY = interpolate(toggleSpring, [0, 1], [0, -px * 5.2]);
      glassesRotate = interpolate(toggleSpring, [0, 1], [0, -14]);
      glassesOpacity = interpolate(toggleSpring, [0.7, 1], [1, 0], { extrapolateLeft: "clamp" });
    }

    const isBlinking = frame % 85 < 4;
    const pawSpring = spring({
      frame: Math.max(0, frame - 6),
      fps,
      config: { damping: 11, stiffness: 180, mass: 0.7 },
    });
    const pawBob = Math.sin(frame * 0.28) * 5;

    const renderPixelEyes = () => {
      // Drawn at rows 10-12 behind sunglasses (visible when glasses off/lowered/toggle)
      if (pose === "laughing" || pose === "happy") {
        // Cute "^ ^" happy/laughing pixel eyes + rosy cheeks!
        return (
          <g>
            {/* Left ^ */}
            <rect x={7 * px} y={11 * px} width={px} height={px} fill="#111111" />
            <rect x={8 * px} y={10 * px} width={px} height={px} fill="#111111" />
            <rect x={9 * px} y={11 * px} width={px} height={px} fill="#111111" />
            {/* Right ^ */}
            <rect x={15 * px} y={11 * px} width={px} height={px} fill="#111111" />
            <rect x={16 * px} y={10 * px} width={px} height={px} fill="#111111" />
            <rect x={17 * px} y={11 * px} width={px} height={px} fill="#111111" />
            {/* Pink blush */}
            <rect x={6 * px} y={13 * px} width={2 * px} height={px} fill="#FDA4AF" />
            <rect x={17 * px} y={13 * px} width={2 * px} height={px} fill="#FDA4AF" />
          </g>
        );
      }

      if (pose === "shocked") {
        // Big wide O O shocked eyes
        return (
          <g>
            <rect x={7 * px} y={9 * px} width={3 * px} height={3 * px} fill="#FFFFFF" />
            <rect x={8 * px} y={10 * px} width={px} height={px} fill="#111111" />
            <rect x={15 * px} y={9 * px} width={3 * px} height={3 * px} fill="#FFFFFF" />
            <rect x={16 * px} y={10 * px} width={px} height={px} fill="#111111" />
          </g>
        );
      }

      if (pose === "excited") {
        // Starry/sparkly enthusiastic eyes + blush
        return (
          <g>
            <rect x={7 * px} y={10 * px} width={2 * px} height={2 * px} fill="#111111" />
            <rect x={7 * px} y={10 * px} width={px} height={px} fill="#FDE047" />
            <rect x={16 * px} y={10 * px} width={2 * px} height={2 * px} fill="#111111" />
            <rect x={16 * px} y={10 * px} width={px} height={px} fill="#FDE047" />
            <rect x={6 * px} y={13 * px} width={2 * px} height={px} fill="#FDA4AF" />
            <rect x={17 * px} y={13 * px} width={2 * px} height={px} fill="#FDA4AF" />
          </g>
        );
      }

      if (pose === "sad") {
        // Drooping sad eyes + cyan tear pixel
        return (
          <g>
            <rect x={7 * px} y={11 * px} width={2 * px} height={px} fill="#111111" />
            <rect x={16 * px} y={11 * px} width={2 * px} height={px} fill="#111111" />
            <rect x={6 * px} y={12 * px} width={px} height={2 * px} fill="#38BDF8" />
          </g>
        );
      }

      // Default expressive blinking eyes
      if (isBlinking) {
        return (
          <g>
            <rect x={7 * px} y={11 * px} width={2 * px} height={px} fill="#111111" />
            <rect x={16 * px} y={11 * px} width={2 * px} height={px} fill="#111111" />
          </g>
        );
      }

      return (
        <g>
          <rect x={7 * px} y={10 * px} width={2 * px} height={2 * px} fill="#111111" />
          <rect x={7 * px} y={10 * px} width={px} height={px} fill="#FFFFFF" />
          <rect x={16 * px} y={10 * px} width={2 * px} height={2 * px} fill="#111111" />
          <rect x={16 * px} y={10 * px} width={px} height={px} fill="#FFFFFF" />
        </g>
      );
    };

    const renderEmotionSpark = () => {
      if (pose === "excited" || pose === "happy") {
        const sparkBlink = Math.floor(frame / 10) % 2 === 0 ? 1 : 0.4;
        return (
          <g opacity={sparkBlink}>
            <rect x={22 * px} y={2 * px} width={px} height={3 * px} fill="#F59E0B" />
            <rect x={21 * px} y={3 * px} width={3 * px} height={px} fill="#F59E0B" />
            <rect x={1 * px} y={4 * px} width={px} height={3 * px} fill="#38BDF8" />
            <rect x={0} y={5 * px} width={3 * px} height={px} fill="#38BDF8" />
          </g>
        );
      }
      if (pose === "shocked") {
        return (
          <g>
            <rect x={23 * px} y={2 * px} width={px} height={3 * px} fill="#EF4444" />
            <rect x={23 * px} y={6 * px} width={px} height={px} fill="#EF4444" />
          </g>
        );
      }
      if (pose === "laughing") {
        return (
          <g>
            <rect x={22 * px} y={4 * px} width={px} height={px} fill="#38BDF8" />
            <rect x={23 * px} y={5 * px} width={px} height={px} fill="#38BDF8" />
            <rect x={2 * px} y={4 * px} width={px} height={px} fill="#38BDF8" />
          </g>
        );
      }
      return null;
    };

    const renderCatPaw = () => {
      if (resolvedPaw === "none") return null;
      const pawScale = interpolate(pawSpring, [0, 1], [0.4, 1]);

      if (resolvedPaw === "point_up") {
        // Cute pixel cat paw pointing upward toward the card/board!
        return (
          <g
            transform={`translate(${-3 * px}, ${-2 * px + pawBob}) rotate(${interpolate(
              pawSpring,
              [0, 1],
              [25, -18]
            )} ${4 * px} ${16 * px}) scale(${pawScale})`}
          >
            {/* Paw outline & cream arm */}
            <rect x={2 * px} y={4 * px} width={3 * px} height={11 * px} fill="#111111" />
            <rect x={1 * px} y={5 * px} width={5 * px} height={4 * px} fill="#111111" />
            <rect x={3 * px} y={5 * px} width={px} height={9 * px} fill="#FEFCE8" />
            <rect x={2 * px} y={6 * px} width={3 * px} height={7 * px} fill="#FEFCE8" />
            {/* Pink paw toe beans */}
            <rect x={2 * px} y={6 * px} width={px} height={px} fill="#FB7185" />
            <rect x={4 * px} y={6 * px} width={px} height={px} fill="#FB7185" />
            <rect x={3 * px} y={8 * px} width={px} height={px} fill="#FB7185" />
          </g>
        );
      }

      // "cheer" — raised happy paws on both sides!
      return (
        <g transform={`translate(0, ${pawBob})`}>
          {/* Left raised paw */}
          <rect x={-1 * px} y={11 * px} width={4 * px} height={5 * px} fill="#111111" />
          <rect x={0} y={12 * px} width={2 * px} height={3 * px} fill="#FEFCE8" />
          <rect x={0} y={12 * px} width={px} height={px} fill="#FB7185" />
          {/* Right raised paw */}
          <rect x={24 * px} y={11 * px} width={4 * px} height={5 * px} fill="#111111" />
          <rect x={25 * px} y={12 * px} width={2 * px} height={3 * px} fill="#FEFCE8" />
          <rect x={26 * px} y={12 * px} width={px} height={px} fill="#FB7185" />
        </g>
      );
    };

    return (
      <div style={{ position: "absolute", left: x, top: y, pointerEvents: "none" }}>
        {renderLeaderLine()}
        <div
          style={{
            transform: `translate(-50%, -50%) scale(${flipX ? -scale : scale}, ${scale})`,
          }}
        >
          <svg
            width={PIXEL_CAT_GRID * px}
            height={PIXEL_CAT_GRID * px}
            viewBox={`0 0 ${PIXEL_CAT_GRID * px} ${PIXEL_CAT_GRID * px}`}
            shapeRendering="crispEdges"
            overflow="visible"
          >
            <ellipse
              cx={(PIXEL_CAT_GRID * px) / 2}
              cy={PIXEL_CAT_GRID * px - 14}
              rx="88"
              ry="12"
              fill="rgba(0, 0, 0, 0.14)"
            />
            <g transform={`translate(0, ${floatY}) rotate(${headTilt} 126 140)`}>
              {/* Cat Base Body */}
              {CAT_BODY_ROWS.map((row, ry) =>
                row.split("").map((cell, cx) => {
                  const color = CAT_PALETTE[cell];
                  if (!color) return null;
                  return (
                    <rect
                      key={`${ry}-${cx}`}
                      x={cx * px}
                      y={ry * px}
                      width={px}
                      height={px}
                      fill={color}
                    />
                  );
                })
              )}

              {/* Expressive Eyes underneath sunglasses */}
              {renderPixelEyes()}

              {/* Sunglasses layer (on / lowered / animated toggle off) */}
              {glassesOpacity > 0.02 && (
                <g
                  opacity={glassesOpacity}
                  transform={`translate(0, ${glassesOffsetY}) rotate(${glassesRotate} 126 100)`}
                >
                  {GLASSES_ROWS.map(({ y: ry, row }) =>
                    row.split("").map((cell, cx) => {
                      const color = CAT_PALETTE[cell];
                      if (!color) return null;
                      return (
                        <rect
                          key={`g-${ry}-${cx}`}
                          x={cx * px}
                          y={ry * px}
                          width={px}
                          height={px}
                          fill={color}
                        />
                      );
                    })
                  )}
                </g>
              )}

              {/* Pixel Mouth Overlay */}
              {mouthState === "closed" && (
                <>
                  <rect x={10 * px} y={16 * px} width={px} height={px} fill="#111111" />
                  <rect x={11 * px} y={16 * px} width={px} height={px} fill="#111111" />
                  <rect x={12 * px} y={15 * px} width={px} height={px} fill="#111111" />
                  <rect x={13 * px} y={16 * px} width={px} height={px} fill="#111111" />
                  <rect x={14 * px} y={16 * px} width={px} height={px} fill="#111111" />
                </>
              )}

              {mouthState === "smile" && (
                <>
                  <rect x={10 * px} y={15 * px} width={px} height={px} fill="#111111" />
                  <rect x={11 * px} y={16 * px} width={3 * px} height={px} fill="#111111" />
                  <rect x={14 * px} y={15 * px} width={px} height={px} fill="#111111" />
                </>
              )}

              {mouthState === "half" && (
                <>
                  <rect x={11 * px} y={15 * px} width={3 * px} height={px} fill="#111111" />
                  <rect x={11 * px} y={16 * px} width={3 * px} height={px} fill="#FB7185" />
                  <rect x={11 * px} y={17 * px} width={3 * px} height={px} fill="#111111" />
                </>
              )}

              {mouthState === "wide" && (
                <>
                  <rect x={10 * px} y={15 * px} width={5 * px} height={px} fill="#111111" />
                  <rect x={10 * px} y={16 * px} width={px} height={2 * px} fill="#111111" />
                  <rect x={14 * px} y={16 * px} width={px} height={2 * px} fill="#111111" />
                  <rect x={11 * px} y={16 * px} width={3 * px} height={px} fill="#7F1D1D" />
                  <rect x={11 * px} y={17 * px} width={3 * px} height={px} fill="#FB7185" />
                  <rect x={10 * px} y={18 * px} width={5 * px} height={px} fill="#111111" />
                </>
              )}

              {/* Emotion Sparks & Cat Paw */}
              {renderEmotionSpark()}
              {renderCatPaw()}
            </g>
          </svg>
        </div>
      </div>
    );
  }

  if (variant === "chibi_head") {
    return (
      <div style={{ position: "absolute", left: x, top: y, pointerEvents: "none" }}>
        {renderLeaderLine()}
        <div style={{ transform: `translate(-50%, -50%) scale(${flipX ? -scale : scale}, ${scale})` }}>
          <svg width="240" height="240" viewBox="0 0 240 240" overflow="visible">
            <ellipse cx="120" cy="212" rx="68" ry="12" fill="rgba(0, 0, 0, 0.12)" />
            <g transform={`translate(0, ${floatY}) rotate(${headTilt} 120 120)`}>
              <path d="M 155 112 Q 214 118 206 140 Q 186 146 155 135 Z" fill={capColor} stroke="#111111" strokeWidth="5" strokeLinejoin="round" />
              <circle cx="52" cy="126" r="14" fill={skinColor} stroke="#111111" strokeWidth="5" />
              <circle cx="182" cy="126" r="14" fill={skinColor} stroke="#111111" strokeWidth="5" />
              <rect x="56" y="62" width="124" height="122" rx="58" fill={skinColor} stroke="#111111" strokeWidth="5" />
              <path d="M 52 104 C 52 50, 184 50, 184 104 Q 150 88 118 88 Q 84 88 52 104 Z" fill={capColor} stroke="#111111" strokeWidth="5" strokeLinejoin="round" />
              <rect x="95" y="76" width="46" height="16" rx="8" fill="#111111" />
              <path d="M 78 106 Q 94 98 108 106" fill="none" stroke="#111111" strokeWidth="5.5" strokeLinecap="round" />
              <path d="M 128 106 Q 144 98 158 106" fill="none" stroke="#111111" strokeWidth="5.5" strokeLinecap="round" />
              <ellipse cx="94" cy="122" rx="8" ry={9 * eyeScaleY} fill="#111111" />
              <ellipse cx="142" cy="122" rx="8" ry={9 * eyeScaleY} fill="#111111" />
              <circle cx="91" cy="119" r="2.5" fill="#FFFFFF" />
              <circle cx="139" cy="119" r="2.5" fill="#FFFFFF" />
              <path d="M 118 126 Q 124 138 114 142" fill="none" stroke="#111111" strokeWidth="3.5" strokeLinecap="round" />
              {mouthOpen > 0 ? (
                <ellipse cx="118" cy="158" rx="12" ry={mouthOpen} fill="#111111" />
              ) : pose === "sad" ? (
                <path d="M 102 164 Q 118 152 134 164" fill="none" stroke="#111111" strokeWidth="4.5" strokeLinecap="round" />
              ) : (
                <path d="M 98 154 Q 118 168 138 152" fill="none" stroke="#111111" strokeWidth="4.5" strokeLinecap="round" />
              )}
            </g>
          </svg>
        </div>
      </div>
    );
  }

  // Full-body Chibi character (chibi_full)
  const isWalking = pose === "walking";
  const walkCycle = Math.sin(frame * 0.28);
  const leftLegAngle = isWalking ? walkCycle * 26 : 0;
  const rightLegAngle = isWalking ? -walkCycle * 26 : 0;

  let rightArmAngle = isWalking ? -walkCycle * 22 : 12;
  if (pose === "pointing") rightArmAngle = interpolate(popSpring, [0, 1], [15, -100]);
  else if (pose === "talking") rightArmAngle = -35 + Math.sin(frame * 0.35) * 18;
  else if (pose === "shocked" || pose === "happy" || pose === "excited") rightArmAngle = -135;
  else if (pose === "thinking") rightArmAngle = -120;

  const leftArmAngle =
    pose === "shocked" || pose === "happy" || pose === "excited" ? 135 : isWalking ? walkCycle * 22 : -12;

  return (
    <div style={{ position: "absolute", left: x, top: y, pointerEvents: "none" }}>
      {renderLeaderLine()}
      <div style={{ transform: `translate(-50%, -50%) scale(${flipX ? -scale : scale}, ${scale})` }}>
        <svg width="280" height="400" viewBox="0 0 280 400" overflow="visible">
          <ellipse cx="140" cy="378" rx="56" ry="11" fill="rgba(0, 0, 0, 0.14)" />
          <g transform={`translate(0, ${floatY})`}>
            <g style={{ transformOrigin: "115px 175px", transform: `rotate(${leftArmAngle}deg)` }}>
              <rect x="104" y="170" width="20" height="82" rx="10" fill={skinColor} stroke="#111111" strokeWidth="4" />
            </g>
            <g style={{ transformOrigin: "126px 265px", transform: `rotate(${leftLegAngle}deg)` }}>
              <rect x="115" y="260" width="22" height="100" rx="10" fill="#2E4A6D" stroke="#111111" strokeWidth="4" />
            </g>
            <g style={{ transformOrigin: "154px 265px", transform: `rotate(${rightLegAngle}deg)` }}>
              <rect x="143" y="260" width="22" height="100" rx="10" fill="#3B5B84" stroke="#111111" strokeWidth="4" />
            </g>
            <rect x="102" y="160" width="76" height="114" rx="22" fill={primaryColor} stroke="#111111" strokeWidth="4" />
            <g transform={`rotate(${headTilt} 140 120)`}>
              <circle cx="140" cy="100" r="48" fill={skinColor} stroke="#111111" strokeWidth="4" />
              <path d="M 92 92 C 92 48, 188 48, 188 92 Q 140 78 92 92 Z" fill="#18181B" stroke="#111111" strokeWidth="4" />
              <rect x="108" y="92" width="26" height="18" rx="4" fill="none" stroke="#111111" strokeWidth="4" />
              <rect x="146" y="92" width="26" height="18" rx="4" fill="none" stroke="#111111" strokeWidth="4" />
              <line x1="134" y1="100" x2="146" y2="100" stroke="#111111" strokeWidth="4" />
              <ellipse cx="121" cy="101" rx="4" ry={5 * eyeScaleY} fill="#111111" />
              <ellipse cx="159" cy="101" rx="4" ry={5 * eyeScaleY} fill="#111111" />
              {mouthOpen > 0 ? (
                <ellipse cx="140" cy="126" rx="8" ry={mouthOpen * 0.7} fill="#111111" />
              ) : (
                <path d="M 128 124 Q 140 134 152 124" fill="none" stroke="#111111" strokeWidth="3.5" strokeLinecap="round" />
              )}
            </g>
            <g style={{ transformOrigin: "165px 175px", transform: `rotate(${rightArmAngle}deg)` }}>
              <rect x="155" y="170" width="20" height="82" rx="10" fill={skinColor} stroke="#111111" strokeWidth="4" />
            </g>
          </g>
        </svg>
      </div>
    </div>
  );
};
