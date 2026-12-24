import React from "react";
import { Img, interpolate, spring, staticFile, useVideoConfig } from "remotion";

export type CikoPose = "santai" | "menunjuk" | "ngakak" | "syok" | "sombong" | "ngopi";
export type CikoEffectType = "bang" | "sweat" | "heart" | "star";

export interface CikoCue {
  startMs: number;
  endMs: number;
  pose: CikoPose;
  /** When true, Ciko acts as an alive listener in the corner (closed mouth, nod, lean/look toward scene). */
  listen?: boolean;
}

export interface CikoSegment {
  startMs: number;
  endMs: number;
  cues?: CikoCue[];
}

export interface CikoPunchline {
  startMs: number;
  endMs: number;
  effect: CikoEffectType;
  /** Peak zoom multiplier during punchline burst (default 1.15). */
  zoom?: number;
}

const CIKO_FILES = {
  santaiClosed: "ciko/santai mulut tertutup.png",
  santaiOpen: "ciko/santai mulut terbuka.png",
  menunjuk: "ciko/menunjuk (mengajar).png",
  ngakak: "ciko/ngakak.png",
  syok: "ciko/syok.png",
  sombong: "ciko/gaya sombong.png",
  ngopi: "ciko/ngopi.png",
} as const;

type CikoFileKey = keyof typeof CIKO_FILES;

export interface CikoWordWindow {
  startMs: number;
  endMs: number;
}

export interface CikoOverlayProps {
  segments: CikoSegment[];
  currentTimeMs: number;
  audioLevels: number[];
  /** Override top position (px) so Ciko perches flush on lowered dialog box. */
  topPx?: number;
  /** Optional word timings: when provided, Ciko mouth moves ONLY during spoken words. */
  words?: CikoWordWindow[];
  /** Optional emphasized words/punchlines that trigger transient 1.15x zoom/hop + emotion effects. */
  punchlines?: CikoPunchline[];
  /** Crossfade duration in frames when changing pose cues (default 3.5 frames). */
  crossfadeFrames?: number;
  /** Optional center/custom placement override (e.g. hero close-up in Scene 1 & loop Scene 9). */
  customBox?: { left: number; top: number; size: number; hideShadow?: boolean; skipPopIn?: boolean };
}

const smooth = (x: number) => {
  const u = Math.max(0, Math.min(1, x));
  return u * u * (3 - 2 * u);
};

function resolveCueState(
  seg: CikoSegment,
  currentTimeMs: number,
  fps: number,
  crossfadeFrames: number
): {
  pose: CikoPose;
  listen: boolean;
  prevPose: CikoPose | null;
  blendAlpha: number;
} {
  if (!seg.cues || seg.cues.length === 0) {
    return { pose: "santai", listen: false, prevPose: null, blendAlpha: 1 };
  }
  const idx = seg.cues.findIndex((c) => currentTimeMs >= c.startMs && currentTimeMs < c.endMs);
  if (idx === -1) {
    return { pose: "santai", listen: false, prevPose: null, blendAlpha: 1 };
  }
  const cur = seg.cues[idx];
  const dtFrames = ((currentTimeMs - cur.startMs) / 1000) * fps;
  if (idx > 0 && crossfadeFrames > 0 && dtFrames < crossfadeFrames) {
    return {
      pose: cur.pose,
      listen: Boolean(cur.listen),
      prevPose: seg.cues[idx - 1].pose,
      blendAlpha: smooth(dtFrames / crossfadeFrames),
    };
  }
  return { pose: cur.pose, listen: Boolean(cur.listen), prevPose: null, blendAlpha: 1 };
}

function resolveFileKey(pose: CikoPose, mouthOpen: boolean): CikoFileKey {
  switch (pose) {
    case "menunjuk":
      return "menunjuk";
    case "ngakak":
      return "ngakak";
    case "syok":
      return "syok";
    case "sombong":
      return "sombong";
    case "ngopi":
      return "ngopi";
    case "santai":
    default:
      return mouthOpen ? "santaiOpen" : "santaiClosed";
  }
}

const CikoEffectBadge: React.FC<{
  effect: CikoEffectType;
  pop: number;
  bob: number;
}> = ({ effect, pop, bob }) => {
  const s = pop;
  return (
    <div
      style={{
        position: "absolute",
        right: 14,
        top: 46,
        width: 82,
        height: 82,
        transformOrigin: "center bottom",
        transform: `translateY(${bob.toFixed(1)}px) scale(${s.toFixed(3)})`,
        pointerEvents: "none",
      }}
    >
      {effect === "bang" && (
        <svg viewBox="0 0 80 80" width="84" height="84">
          <path
            d="M40 4 L48 22 L68 12 L58 32 L76 42 L56 49 L64 68 L44 58 L38 76 L32 58 L14 66 L22 47 L4 39 L23 30 L15 11 L34 22 Z"
            fill="#FACC15"
            stroke="#18181B"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <rect x="35" y="18" width="10" height="27" rx="4" fill="#EF4444" stroke="#18181B" strokeWidth="2.5" />
          <circle cx="40" cy="54" r="5.5" fill="#EF4444" stroke="#18181B" strokeWidth="2.5" />
        </svg>
      )}
      {effect === "sweat" && (
        <svg viewBox="0 0 80 80" width="84" height="84">
          <path
            d="M28 14 C28 14 14 34 14 44 A14 14 0 0 0 42 44 C42 34 28 14 28 14 Z"
            fill="#38BDF8"
            stroke="#18181B"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <ellipse cx="24" cy="43" rx="3.5" ry="6" fill="#E0F2FE" />
          <path
            d="M57 26 C57 26 48 40 48 47 A9 9 0 0 0 66 47 C66 40 57 26 57 26 Z"
            fill="#38BDF8"
            stroke="#18181B"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
        </svg>
      )}
      {effect === "heart" && (
        <svg viewBox="0 0 80 80" width="84" height="84">
          <path
            d="M40 68 C40 68 10 49 10 27 A16 16 0 0 1 40 20 A16 16 0 0 1 70 27 C70 49 40 68 40 68 Z"
            fill="#FB7185"
            stroke="#18181B"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <circle cx="25" cy="24" r="4" fill="#FFE4E6" />
        </svg>
      )}
      {effect === "star" && (
        <svg viewBox="0 0 80 80" width="84" height="84">
          <path
            d="M40 6 L47 30 L72 36 L47 43 L40 68 L33 43 L8 36 L33 30 Z"
            fill="#FACC15"
            stroke="#18181B"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <circle cx="63" cy="17" r="6" fill="#FEF08A" stroke="#18181B" strokeWidth="3" />
        </svg>
      )}
    </div>
  );
};

/**
 * 2D narrator overlay for Si Ciko using original PNG artwork in public/ciko/.
 * - Pop-in with squash & stretch + spring overshoot; pop-out with smooth shrink.
 * - Idle breathing (scaleY 1.00..1.03) + gentle sway.
 * - Speaking bounce & alternating head tilt synced to RMS volume + lip-sync.
 * - Rapid 3-4 frame crossfade across emotional cues; vibrate & tilt on ngakak.
 * - Transient 1.15x zoom/hop + SVG emotion effects on punchlines; alive corner reactions when listening.
 */
export const CikoOverlay: React.FC<CikoOverlayProps> = ({
  segments,
  currentTimeMs,
  audioLevels,
  topPx = 965,
  words,
  punchlines,
  crossfadeFrames = 3.5,
  customBox,
}) => {
  const { fps } = useVideoConfig();

  const activeSeg = segments.find(
    (s) => currentTimeMs >= s.startMs && currentTimeMs < s.endMs
  );

  if (!activeSeg) {
    return null;
  }

  const globalFrame = (currentTimeMs / 1000) * fps;
  const localFrame = Math.max(0, Math.round(((currentTimeMs - activeSeg.startMs) / 1000) * fps));
  const remFrames = Math.max(0, ((activeSeg.endMs - currentTimeMs) / 1000) * fps);

  // 1. Pop-in (spring overshoot + squash & stretch) and smooth Pop-out shrink
  const popIn = spring({
    frame: localFrame,
    fps,
    config: { damping: 9, stiffness: 260, mass: 0.65 },
  });
  const popOut = remFrames < 6 ? smooth(remFrames / 6) : 1;
  const stretchDecay = Math.exp(-localFrame * 0.25) * Math.sin(localFrame * 0.55);
  const entryScaleX = popIn * (1 - stretchDecay * 0.14) * popOut;
  const entryScaleY = popIn * (1 + stretchDecay * 0.18) * popOut;

  // 2. Idle breathing (scaleY 1.00..1.03) + gentle sway
  const breathSine = (Math.sin(globalFrame * 0.11) + 1) * 0.5; // 0..1
  const breathScaleY = 1.0 + breathSine * 0.03; // 1.00 -> 1.03
  const breathScaleX = 1 / Math.sqrt(breathScaleY);
  const idleSwayX = Math.sin(globalFrame * 0.065) * 2.8;
  const idleRotDeg = Math.sin(globalFrame * 0.052) * 1.4;

  // Audio RMS volume sampled at 60Hz
  const lvlIdx = Math.max(0, Math.min(audioLevels.length - 1, Math.round((currentTimeMs / 1000) * 60)));
  const prevLvl = audioLevels[Math.max(0, lvlIdx - 1)] ?? 0;
  const curLvl = audioLevels[lvlIdx] ?? 0;
  const nextLvl = audioLevels[Math.min(audioLevels.length - 1, lvlIdx + 1)] ?? 0;
  const avgRms = (prevLvl + curLvl + nextLvl) / 3;
  const inWord = words
    ? words.some((w) => currentTimeMs >= w.startMs - 20 && currentTimeMs <= w.endMs + 20)
    : true;

  // Resolve cue + 3-4 frame crossfade
  const cueState = resolveCueState(activeSeg, currentTimeMs, fps, crossfadeFrames);
  const isListening = cueState.listen || !inWord;
  const mouthOpen = !cueState.listen && inWord && avgRms > 0.13;

  const activeKey = resolveFileKey(cueState.pose, mouthOpen);
  const prevKey = cueState.prevPose ? resolveFileKey(cueState.prevPose, false) : null;
  const isCrossfading = prevKey !== null && prevKey !== activeKey && cueState.blendAlpha < 1;

  // 3. Speaking bounce & tilt vs Laughing vibrate vs Listener reaction (nod, look right, blink)
  const isSpeaking = !cueState.listen && inWord && avgRms > 0.12;
  const isLaughing = cueState.pose === "ngakak" && !cueState.listen;

  const speakBounceY = isSpeaking ? -Math.min(13, avgRms * 26) : 0;
  const speakTiltDeg = isSpeaking ? Math.sin(globalFrame * 0.44) * (2.5 + avgRms * 6.5) : 0;

  const laughY = isLaughing ? -Math.abs(Math.sin(globalFrame * 1.15)) * 15 : 0;
  const laughRotDeg = isLaughing ? Math.sin(globalFrame * 0.95) * 7.2 : 0;
  const laughScaleY = isLaughing ? 1 + Math.sin(globalFrame * 1.15) * 0.045 : 1;
  const laughScaleX = isLaughing ? 1 - Math.sin(globalFrame * 1.15) * 0.035 : 1;

  // Alive corner reactions when silent / other character acts (nod, lean/turn slightly right, blink compression)
  const blinkSquash = isListening && Math.floor(globalFrame) % 66 >= 62 ? 0.96 : 1.0;
  const listenNodY = isListening ? Math.sin(globalFrame * 0.19) * 3.5 : 0;
  const listenTurnRot = isListening ? 3.2 + Math.sin(globalFrame * 0.09) * 2.2 : 0;
  const listenTurnX = isListening ? 4 : 0;

  // 4. Punchline emphasis: hop + 1.15x transient zoom + emotion badge
  const activePunch = punchlines?.find(
    (p) => currentTimeMs >= p.startMs && currentTimeMs < p.endMs
  );
  let punchScale = 1;
  let punchHopY = 0;
  let punchBadgePop = 0;
  if (activePunch) {
    const pLocalF = Math.max(0, ((currentTimeMs - activePunch.startMs) / 1000) * fps);
    const pRemF = Math.max(0, ((activePunch.endMs - currentTimeMs) / 1000) * fps);
    const pSpr = spring({ frame: pLocalF, fps, config: { damping: 10, stiffness: 280, mass: 0.6 } });
    const pOut = pRemF < 5 ? smooth(pRemF / 5) : 1;
    const peakZoom = (activePunch.zoom ?? 1.15) - 1;
    // Quick pulse to 1.15x and settle smoothly back toward 1.04x while badge shows
    const zoomBurst = Math.sin(Math.min(1, pLocalF / 12) * Math.PI);
    punchScale = 1 + peakZoom * (0.35 * pSpr * pOut + 0.65 * zoomBurst);
    punchHopY = -Math.sin(Math.min(1, pLocalF / 10) * Math.PI) * 22;
    punchBadgePop = pSpr * pOut;
  }

  // Cue change micro-bounce so crossfades feel physical
  const cueBumpScale = isCrossfading ? 1 + Math.sin(cueState.blendAlpha * Math.PI) * 0.055 : 1;

  const totalTranslateX = idleSwayX + listenTurnX;
  const totalTranslateY =
    interpolate(popIn, [0, 1], [62, 0]) +
    (1 - popOut) * 28 +
    speakBounceY +
    laughY +
    listenNodY +
    punchHopY;
  const boxLeft = customBox ? customBox.left : 16;
  const boxTop = customBox ? customBox.top : topPx;
  const boxSize = customBox ? customBox.size : 364;
  const effEntryX = customBox?.skipPopIn ? 1 : entryScaleX;
  const effEntryY = customBox?.skipPopIn ? 1 : entryScaleY;
  const effPopOut = customBox?.skipPopIn ? 1 : popOut;

  const totalScaleX = effEntryX * breathScaleX * laughScaleX * punchScale * cueBumpScale;
  const totalScaleY = effEntryY * breathScaleY * laughScaleY * blinkSquash * punchScale * cueBumpScale;
  const totalRotDeg = idleRotDeg + speakTiltDeg + laughRotDeg + listenTurnRot;

  return (
    <div
      style={{
        position: "absolute",
        left: boxLeft,
        top: boxTop,
        width: boxSize,
        height: boxSize,
        pointerEvents: "none",
        opacity: effPopOut,
        transformOrigin: "center bottom",
        transform: `translate(${totalTranslateX.toFixed(1)}px, ${totalTranslateY.toFixed(1)}px) rotate(${totalRotDeg.toFixed(2)}deg) scale(${totalScaleX.toFixed(3)}, ${totalScaleY.toFixed(3)})`,
      }}
    >
      {/* Bayangan kecil di bawah kaki Ciko */}
      {!customBox?.hideShadow && (
        <div
          style={{
            position: "absolute",
            left: "18%",
            right: "18%",
            bottom: 18,
            height: 24,
            borderRadius: "50%",
            background: "radial-gradient(ellipse at center, rgba(15, 23, 42, 0.36) 0%, rgba(15, 23, 42, 0) 74%)",
          }}
        />
      )}
      {(Object.keys(CIKO_FILES) as CikoFileKey[]).map((key) => {
        const opacity = isCrossfading
          ? key === activeKey
            ? cueState.blendAlpha
            : key === prevKey
            ? 1 - cueState.blendAlpha
            : 0
          : key === activeKey
          ? 1
          : 0;
        return (
          <Img
            key={key}
            src={staticFile(CIKO_FILES[key])}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "contain",
              opacity,
              filter: "drop-shadow(0px 6px 10px rgba(0,0,0,0.20))",
            }}
          />
        );
      })}
      {activePunch && punchBadgePop > 0.02 && (
        <CikoEffectBadge
          effect={activePunch.effect}
          pop={punchBadgePop}
          bob={Math.sin(globalFrame * 0.25) * 4}
        />
      )}
    </div>
  );
};
