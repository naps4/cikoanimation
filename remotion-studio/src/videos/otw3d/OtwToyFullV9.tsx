import React, { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useRemotionEnvironment } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { GradeEffect, GradeParams } from "./post/grade";
import { getSkyMat } from "./IndonesianScene";
import { PhoneChat3D, PieChart3D, getPieLabelMat } from "./FullProps";
import { MuseumFrameV2, PhoneBackdropV2 } from "./V2Sets";
import { PieKenneySet, ToyFullLocationId } from "./OtwToyFullSets";
import {
  SCOOTER_WHEEL_RADIUS,
  SkyBackdropV3,
  SofaV3Set,
  TOY_FULL_V3_ASSETS,
  TOY_FULL_V3_TEXS,
  TerasV3Set,
} from "./OtwToyFullV3Sets";
import { BathroomV4Set, BedroomV4Set, RoadV4Set, WardrobeV4Set } from "./OtwToyFullV4Sets";
import { ToyCharacter, ToyCharacterHandle, ToyPose } from "./ToyCharacter";
import { OtwHud, WordTiming } from "./OtwHud";
import { CikoOverlay, CikoPunchline, CikoSegment } from "./CikoOverlay";
import { LoadedAssetRecord, useAssetBundle, useTextureBundle } from "./assetLoader";
import { LIGHTS } from "./post/lights";
import { TONE } from "./post/shade";
import { loadFont as loadSans } from "@remotion/google-fonts/PlusJakartaSans";

import captionsV7Data from "../../../../project/audio/captions_v7.json";
import audioLevelsV7Data from "../../../../project/audio/audio_levels_v7.json";
import ajakanLevelsData from "../../../../project/audio/ajakan_levels.json";

const { fontFamily: sansFont } = loadSans("normal", {
  weights: ["800"],
  subsets: ["latin"],
});

export const TOY_V9_FPS = 30;
export const TOY_V9_OUTRO_START = 2512;
export const TOY_V9_FRAMES = 2608; // 86.933s @ 30fps

// Surface-calculated furniture heights (verified from GLB Box3 bounds, +2.4cm clearance)
const BED_FLOOR_Y = 0.11;
const BED_MATTRESS_TOP_Y = BED_FLOOR_Y + 0.26 * 1.12; // 0.4012m
const BED_LIE_ROOT_Y = BED_MATTRESS_TOP_Y + 0.242; // 0.643m (torso back clears mattress without floating)
const BED_SIT_ROOT_Y = BED_MATTRESS_TOP_Y + 0.024 - 0.395; // +0.030m (thigh underside clears mattress)
const SOFA_SEAT_TOP_Y = 0.11 + 0.2 * 1.35; // 0.380m
const SOFA_LIE_ROOT_Y = SOFA_SEAT_TOP_Y + 0.23 * 0.85 + 0.018; // 0.594m

// Audio parameters: 12-15% backsound + pre-punchline dip + 1s fade-in + 2s fade-out
export const BACKSOUND_V9_DURATION_SEC = 210.077;
const BACKSOUND_TOTAL_FRAMES = Math.floor(BACKSOUND_V9_DURATION_SEC * TOY_V9_FPS);
const BACKSOUND_NEEDS_LOOP = BACKSOUND_TOTAL_FRAMES < TOY_V9_FRAMES;
const BACKSOUND_XFADE_FRAMES = 60;
const BACKSOUND_LOOP2_START = BACKSOUND_TOTAL_FRAMES - BACKSOUND_XFADE_FRAMES;
const AJAKAN_START_FRAME = 2516;

const FADE_IN_FRAMES = 30;
const FADE_OUT_FRAMES = 60;
const BGM_VOL_SPEECH = 0.125; // 12.5% during narration / ajakan
const BGM_VOL_PAUSE = 0.15; // 15% in normal pauses

// Pre-punchline windows [startMs, peakDipMs, punchlineHitMs] where music dips briefly right before punchline
const PUNCHLINE_PRE_DIPS_MS: Array<[number, number, number]> = [
  [5400, 5800, 6040], // before "Gue OTW."
  [15750, 16180, 16400], // before "kamar mandi."
  [26020, 26440, 26680], // before "[chuckles] hehe"
  [49200, 49640, 49850], // before "gravitasi sendiri"
  [65380, 65780, 66000], // before "barang antik"
  [79120, 79560, 79760], // before "baru aja selesai milih baju"
];

const _captionsV7 = captionsV7Data as WordTiming[];
const _narasiLevels = audioLevelsV7Data as number[];
const _ajakanLevels = ajakanLevelsData as number[];

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (x: number) => {
  const u = clamp01(x);
  return u * u * (3 - 2 * u);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpV3 = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];

function rawSpeechAtTime(levels: number[], timeSec: number): number {
  if (timeSec < 0) return 0;
  const idx = timeSec * 60;
  const i0 = Math.floor(idx);
  if (i0 >= levels.length) return 0;
  const i1 = Math.min(levels.length - 1, i0 + 1);
  const f = idx - i0;
  return levels[i0] * (1 - f) + levels[i1] * f;
}

function prePunchlineDipAtMs(ms: number): number {
  let mult = 1;
  for (let i = 0; i < PUNCHLINE_PRE_DIPS_MS.length; i++) {
    const [s, mid, e] = PUNCHLINE_PRE_DIPS_MS[i];
    if (ms >= s && ms <= e) {
      const dip = ms <= mid ? smooth((ms - s) / (mid - s)) : 1 - smooth((ms - mid) / (e - mid));
      const m = 1 - 0.45 * dip; // drops ~45% briefly (~7% vol) right before punchline
      if (m < mult) mult = m;
    }
  }
  return mult;
}

function buildBacksoundV9Curve(): Float32Array {
  const curve = new Float32Array(TOY_V9_FRAMES);
  const ajakanStartSec = AJAKAN_START_FRAME / TOY_V9_FPS;
  const rawPresence = new Float32Array(TOY_V9_FRAMES);

  for (let f = 0; f < TOY_V9_FRAMES; f++) {
    const tCenter = f / TOY_V9_FPS;
    let peak = 0;
    for (let dt = -0.04; dt <= 0.081; dt += 0.02) {
      const t = tCenter + dt;
      const nLvl = rawSpeechAtTime(_narasiLevels, t);
      const aLvl = t >= ajakanStartSec ? rawSpeechAtTime(_ajakanLevels, t - ajakanStartSec) : 0;
      const m = nLvl > aLvl ? nLvl : aLvl;
      if (m > peak) peak = m;
    }
    rawPresence[f] = clamp01((peak - 0.055) / 0.11);
  }

  let env = rawPresence[0];
  for (let f = 0; f < TOY_V9_FRAMES; f++) {
    const target = rawPresence[f];
    env += (target - env) * (target > env ? 0.4 : 0.15);
    const ducked = lerp(BGM_VOL_PAUSE, BGM_VOL_SPEECH, env);
    const preDip = prePunchlineDipAtMs((f / TOY_V9_FPS) * 1000);
    const fadeIn = f < FADE_IN_FRAMES ? smooth(f / FADE_IN_FRAMES) : 1;
    const fadeOutStart = TOY_V9_FRAMES - FADE_OUT_FRAMES;
    const fadeOut = f >= fadeOutStart ? 1 - smooth((f - fadeOutStart) / FADE_OUT_FRAMES) : 1;
    curve[f] = ducked * preDip * fadeIn * fadeOut;
  }
  return curve;
}

export const BACKSOUND_V9_CURVE = buildBacksoundV9Curve();

const loop1V9Volume = (localFrame: number): number => {
  const f = Math.max(0, Math.min(TOY_V9_FRAMES - 1, Math.round(localFrame)));
  const xfade =
    !BACKSOUND_NEEDS_LOOP || f < BACKSOUND_LOOP2_START
      ? 1
      : Math.cos(clamp01((f - BACKSOUND_LOOP2_START) / BACKSOUND_XFADE_FRAMES) * (Math.PI / 2));
  return BACKSOUND_V9_CURVE[f] * xfade;
};

const loop2V9Volume = (localFrame: number): number => {
  const lf = Math.max(0, Math.round(localFrame));
  const globalF = Math.min(TOY_V9_FRAMES - 1, BACKSOUND_LOOP2_START + lf);
  const xfade =
    lf < BACKSOUND_XFADE_FRAMES
      ? Math.sin(clamp01(lf / BACKSOUND_XFADE_FRAMES) * (Math.PI / 2))
      : 1;
  return BACKSOUND_V9_CURVE[globalF] * xfade;
};

const _lookTarget = new THREE.Vector3();
const _ikLeftWristW = new THREE.Vector3();
const _ikRightWristW = new THREE.Vector3();
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);

// Vibrant ACES Color Grading presets
const GRADE_PAGI_V9: GradeParams = {
  ky: [0.0, 0.072, 0.228, 0.562, 0.818, 0.936, 1.0],
  sat: [1.26, 1.32, 1.24],
  tintS: [-0.012, 0.012],
  tintM: [-0.022, 0.022],
  tintH: [-0.026, 0.028],
  vig: [0.09, 0.54],
};

const GRADE_MANDI_V9: GradeParams = {
  ky: [0.0, 0.074, 0.232, 0.558, 0.818, 0.938, 1.0],
  sat: [1.22, 1.28, 1.22],
  tintS: [0.036, -0.014],
  tintM: [0.012, -0.004],
  tintH: [0.016, -0.006],
  vig: [0.08, 0.55],
};

const GRADE_SENJA_V9: GradeParams = {
  ky: [0.0, 0.07, 0.222, 0.544, 0.81, 0.934, 1.0],
  sat: [1.22, 1.26, 1.28],
  tintS: [-0.008, 0.02],
  tintM: [-0.032, 0.04],
  tintH: [-0.042, 0.048],
  vig: [0.13, 0.49],
};

const GRADE_JALAN_V9: GradeParams = {
  ky: [0.0, 0.072, 0.232, 0.562, 0.82, 0.938, 1.0],
  sat: [1.26, 1.32, 1.26],
  tintS: [0.008, 0.002],
  tintM: [-0.01, 0.012],
  tintH: [-0.016, 0.016],
  vig: [0.09, 0.54],
};

const GRADE_MALAM_V9: GradeParams = {
  ky: [0.0, 0.068, 0.22, 0.535, 0.8, 0.932, 1.0],
  sat: [1.2, 1.26, 1.24],
  tintS: [0.042, -0.014],
  tintM: [-0.012, 0.016],
  tintH: [-0.028, 0.03],
  vig: [0.15, 0.48],
};

const CIKO_V9_SEGMENTS: CikoSegment[] = [
  {
    startMs: 60,
    endMs: 8250,
    cues: [
      { startMs: 60, endMs: 2800, pose: "santai" },
      { startMs: 2800, endMs: 5320, pose: "menunjuk" },
      { startMs: 5320, endMs: 6020, pose: "santai", listen: true },
      { startMs: 6020, endMs: 7980, pose: "sombong" },
      { startMs: 7980, endMs: 8250, pose: "santai", listen: true },
    ],
  },
  {
    startMs: 8450,
    endMs: 27650,
    cues: [
      { startMs: 8450, endMs: 11800, pose: "santai" },
      { startMs: 11800, endMs: 16360, pose: "menunjuk" },
      { startMs: 16360, endMs: 16700, pose: "santai", listen: true },
      { startMs: 16700, endMs: 18380, pose: "syok" },
      { startMs: 18380, endMs: 24200, pose: "santai" },
      { startMs: 24200, endMs: 26640, pose: "menunjuk" },
      { startMs: 26640, endMs: 27650, pose: "ngakak" },
    ],
  },
  {
    startMs: 27760,
    endMs: 53380,
    cues: [
      { startMs: 27760, endMs: 29800, pose: "menunjuk" },
      { startMs: 29800, endMs: 32120, pose: "santai" },
      { startMs: 32120, endMs: 32540, pose: "santai", listen: true },
      { startMs: 32540, endMs: 36500, pose: "santai" },
      { startMs: 36500, endMs: 39100, pose: "syok" },
      { startMs: 39100, endMs: 41440, pose: "menunjuk" },
      { startMs: 41440, endMs: 44400, pose: "santai" },
      { startMs: 44400, endMs: 44880, pose: "santai", listen: true },
      { startMs: 44880, endMs: 49800, pose: "syok" },
      { startMs: 49800, endMs: 52040, pose: "santai" },
      { startMs: 52040, endMs: 53380, pose: "ngakak" },
    ],
  },
  {
    startMs: 53500,
    endMs: 70650,
    cues: [
      { startMs: 53500, endMs: 57500, pose: "menunjuk" },
      { startMs: 57500, endMs: 60120, pose: "sombong" },
      { startMs: 60120, endMs: 65560, pose: "santai" },
      { startMs: 65560, endMs: 65940, pose: "santai", listen: true },
      { startMs: 65940, endMs: 69680, pose: "sombong" },
      { startMs: 69680, endMs: 70650, pose: "ngakak" },
    ],
  },
  {
    startMs: 70840,
    endMs: 83600,
    cues: [
      { startMs: 70840, endMs: 75340, pose: "menunjuk" },
      { startMs: 75340, endMs: 77220, pose: "santai" },
      { startMs: 77220, endMs: 77660, pose: "santai", listen: true },
      { startMs: 77660, endMs: 79340, pose: "santai" },
      { startMs: 79340, endMs: 79720, pose: "santai", listen: true },
      { startMs: 79720, endMs: 81760, pose: "menunjuk" },
      { startMs: 81760, endMs: 83600, pose: "ngakak" },
    ],
  },
];

const CIKO_V9_PUNCHLINES: CikoPunchline[] = [
  { startMs: 6020, endMs: 7980, effect: "bang", zoom: 1.15 },
  { startMs: 12180, endMs: 13200, effect: "bang", zoom: 1.15 },
  { startMs: 16700, endMs: 17920, effect: "sweat", zoom: 1.14 },
  { startMs: 24900, endMs: 27400, effect: "star", zoom: 1.15 },
  { startMs: 28460, endMs: 29640, effect: "bang", zoom: 1.14 },
  { startMs: 36940, endMs: 37700, effect: "sweat", zoom: 1.15 },
  { startMs: 43660, endMs: 44400, effect: "star", zoom: 1.14 },
  { startMs: 50060, endMs: 53380, effect: "sweat", zoom: 1.15 },
  { startMs: 54600, endMs: 57480, effect: "star", zoom: 1.15 },
  { startMs: 64120, endMs: 65560, effect: "heart", zoom: 1.15 },
  { startMs: 67520, endMs: 70500, effect: "star", zoom: 1.15 },
  { startMs: 76340, endMs: 77220, effect: "heart", zoom: 1.12 },
  { startMs: 81040, endMs: 83500, effect: "bang", zoom: 1.15 },
];

export const TOY_V9_BOUNDARIES = [254, 498, 833, 975, 1602, 1722, 2125, 2265, 2388, TOY_V9_OUTRO_START] as const;

type MoodKind = "pagi" | "mandi" | "senja" | "jalan" | "malam";

interface V9State {
  loc: ToyFullLocationId;
  pos: [number, number, number];
  look: [number, number, number];
  fov: number;
  timeLabel: string;
  locationLabel: string;
  skySunset: number;
  sunY: number;
  winLightIntensity: number;
  rideX: number;
  mood: MoodKind;
  senjaBlend: number;
}

function getRideX(f: number): number {
  if (f < 1722) return 0;
  if (f >= 2125) return 14.8;
  const u = (f - 1722) / (2125 - 1722);
  const eased = u < 0.08 ? 0.5 * (u / 0.08) * u : u - 0.04 + 0.04 * (u / 0.92);
  return lerp(0, 14.8, Math.min(1, eased));
}

function stateAtFrameV9(f: number): V9State {
  // SCENE 1 (0..254): Teras + Phone1 (safely inside 10% margins & above 1245px safe zone)
  if (f < 110) {
    const t = smooth(f / 110);
    return {
      loc: "teras",
      pos: lerpV3([2.1, 2.08, 11.4], [0.75, 1.92, 10.3], t),
      look: lerpV3([0.05, 1.38, -0.8], [0.05, 1.34, -0.6], t),
      fov: 50,
      timeLabel: "08:15 WIB",
      locationLabel: "Kompleks Pagi • Depan Rumah",
      skySunset: 0,
      sunY: 2.2,
      winLightIntensity: 0,
      rideX: 0,
      mood: "pagi",
      senjaBlend: 0,
    };
  }
  if (f < 176) {
    const t = smooth((f - 110) / 66);
    return {
      loc: "teras",
      pos: lerpV3([-0.45, 1.66, 6.7], [-0.08, 1.6, 6.1], t),
      look: [0.18, 0.96, 0.4],
      fov: 48,
      timeLabel: "08:15 WIB",
      locationLabel: "Teras Rumah • Janji OTW",
      skySunset: 0,
      sunY: 2.2,
      winLightIntensity: 0,
      rideX: 0,
      mood: "pagi",
      senjaBlend: 0,
    };
  }
  if (f < 238) {
    const t = smooth((f - 176) / 62);
    return {
      loc: "teras",
      pos: lerpV3([0, 1.38, 6.95], [0, 1.36, 6.75], t),
      look: [0, 0.98, 3.0],
      fov: 43,
      timeLabel: "08:15 WIB",
      locationLabel: 'Chat WhatsApp • "Gue OTW."',
      skySunset: 0,
      sunY: 2.2,
      winLightIntensity: 0,
      rideX: 0,
      mood: "pagi",
      senjaBlend: 0,
    };
  }
  if (f < 254) {
    return {
      loc: "teras",
      pos: [0.85, 1.78, 7.3],
      look: [0.22, 1.25, -0.4],
      fov: 49,
      timeLabel: "08:16 WIB",
      locationLabel: "Halaman Rumah • Pagi",
      skySunset: 0,
      sunY: 2.2,
      winLightIntensity: 0,
      rideX: 0,
      mood: "pagi",
      senjaBlend: 0,
    };
  }

  // SCENE 2 (254..498): Pie 80% Kamar Mandi (Pie left-center, Dimas cleanly inside right 10% margin)
  if (f < 365) {
    const t = smooth((f - 254) / 111);
    return {
      loc: "pie",
      pos: lerpV3([0.65, 1.66, 7.7], [0.18, 1.6, 7.3], t),
      look: [0.06, 0.96, 0.45],
      fov: 46,
      timeLabel: "08:16 WIB",
      locationLabel: "Statistik • 80% Kamar Mandi",
      skySunset: 0,
      sunY: 2.2,
      winLightIntensity: 0,
      rideX: 0,
      mood: "pagi",
      senjaBlend: 0,
    };
  }
  if (f < 432) {
    const t = smooth((f - 365) / 67);
    return {
      loc: "pie",
      pos: lerpV3([-0.15, 1.6, 6.7], [-0.08, 1.56, 6.55], t),
      look: [0.0, 1.02, 0.4],
      fov: 45,
      timeLabel: "08:16 WIB",
      locationLabel: "Statistik • 80% Kamar Mandi",
      skySunset: 0,
      sunY: 2.2,
      winLightIntensity: 0,
      rideX: 0,
      mood: "pagi",
      senjaBlend: 0,
    };
  }
  if (f < 498) {
    const t = smooth((f - 432) / 66);
    return {
      loc: "pie",
      pos: lerpV3([0.5, 1.62, 7.25], [0.2, 1.62, 7.35], t),
      look: [0.08, 0.94, 0.45],
      fov: 46,
      timeLabel: "08:17 WIB",
      locationLabel: "Statistik • 80% Kamar Mandi",
      skySunset: 0,
      sunY: 2.2,
      winLightIntensity: 0,
      rideX: 0,
      mood: "pagi",
      senjaBlend: 0,
    };
  }

  // SCENE 3 (498..833): Kamar Mandi (Tanpa topi & sepatu; aman di dalam margin 10% & di atas safe zone)
  if (f < 602) {
    const t = smooth((f - 498) / 104);
    return {
      loc: "bathroom",
      pos: lerpV3([0.24, 1.54, 4.35], [0.02, 1.5, 4.2], t),
      look: [0.0, 0.72, -0.5],
      fov: 50,
      timeLabel: "08:18 WIB",
      locationLabel: "Kamar Mandi • Belum Pegang Handuk",
      skySunset: 0,
      sunY: 2.2,
      winLightIntensity: 0,
      rideX: 0,
      mood: "mandi",
      senjaBlend: 0,
    };
  }
  if (f < 674) {
    const t = smooth((f - 602) / 72);
    return {
      loc: "bathroom",
      pos: lerpV3([0.02, 1.5, 4.2], [-0.12, 1.46, 3.85], t),
      look: [0.0, 0.74, -0.5],
      fov: lerp(50, 47, t),
      timeLabel: "08:18 WIB",
      locationLabel: "Kamar Mandi • Ngetik OTW",
      skySunset: 0,
      sunY: 2.2,
      winLightIntensity: 0,
      rideX: 0,
      mood: "mandi",
      senjaBlend: 0,
    };
  }
  if (f < 692) {
    const tToBucket = smooth((f - 674) / 18);
    return {
      loc: "bathroom",
      pos: lerpV3([-0.12, 1.46, 3.85], [-0.3, 1.28, 0.14], tToBucket),
      look: lerpV3([0.0, 0.74, -0.5], [-0.68, 0.45, -1.63], tToBucket),
      fov: lerp(47, 43, tToBucket),
      timeLabel: "08:18 WIB",
      locationLabel: "Kamar Mandi • Nunggu Ember Penuh",
      skySunset: 0,
      sunY: 2.2,
      winLightIntensity: 0,
      rideX: 0,
      mood: "mandi",
      senjaBlend: 0,
    };
  }
  if (f < 728) {
    const tZoom = smooth((f - 692) / 36);
    return {
      loc: "bathroom",
      pos: lerpV3([-0.3, 1.28, 0.14], [-0.32, 1.25, 0.04], tZoom),
      look: lerpV3([-0.68, 0.45, -1.63], [-0.68, 0.44, -1.63], tZoom),
      fov: lerp(43, 41, tZoom),
      timeLabel: "08:18 WIB",
      locationLabel: "Kamar Mandi • Nunggu Ember Penuh",
      skySunset: 0,
      sunY: 2.2,
      winLightIntensity: 0,
      rideX: 0,
      mood: "mandi",
      senjaBlend: 0,
    };
  }
  if (f < 748) {
    const tBack = smooth((f - 728) / 20);
    return {
      loc: "bathroom",
      pos: lerpV3([-0.32, 1.25, 0.04], [-0.04, 1.52, 4.3], tBack),
      look: lerpV3([-0.68, 0.44, -1.63], [0.0, 0.72, -0.55], smooth(Math.min(1, tBack * 1.2))),
      fov: lerp(41, 50, tBack),
      timeLabel: "08:19 WIB",
      locationLabel: "Konser Solo Kamar Mandi",
      skySunset: 0,
      sunY: 2.2,
      winLightIntensity: 0,
      rideX: 0,
      mood: "mandi",
      senjaBlend: 0,
    };
  }
  if (f < 833) {
    const t = smooth((f - 748) / 85);
    const chuckleHop = f >= 799 ? Math.abs(Math.sin((f - 799) * 0.55)) * 0.035 : 0;
    return {
      loc: "bathroom",
      pos: lerpV3([-0.04, 1.52, 4.3], [-0.18, 1.5 + chuckleHop, 4.15], t),
      look: [0.0, 0.72, -0.55],
      fov: 50,
      timeLabel: "08:19 WIB",
      locationLabel: "Konser Solo Kamar Mandi",
      skySunset: 0,
      sunY: 2.2,
      winLightIntensity: 0,
      rideX: 0,
      mood: "mandi",
      senjaBlend: 0,
    };
  }

  // SCENE 4 (833..975): Pie 15% Bangun Tidur — Mirrored composition (Raka Left, Pie tilted Right)
  if (f < 905) {
    const t = smooth((f - 833) / 72);
    return {
      loc: "pie",
      pos: lerpV3([-0.55, 1.72, 7.65], [-0.12, 1.66, 7.25], t),
      look: [-0.08, 0.94, 0.45],
      fov: 46,
      timeLabel: "08:20 WIB",
      locationLabel: "Statistik • 15% Bangun Tidur",
      skySunset: 0,
      sunY: 2.2,
      winLightIntensity: 0,
      rideX: 0,
      mood: "pagi",
      senjaBlend: 0,
    };
  }
  if (f < 975) {
    const t = smooth((f - 905) / 70);
    return {
      loc: "pie",
      pos: lerpV3([0.25, 1.66, 7.05], [-0.08, 1.68, 7.3], t),
      look: [-0.08, 0.94, 0.45],
      fov: 46,
      timeLabel: "08:20 WIB",
      locationLabel: "Statistik • 15% Bangun Tidur",
      skySunset: 0,
      sunY: 2.2,
      winLightIntensity: 0,
      rideX: 0,
      mood: "pagi",
      senjaBlend: 0,
    };
  }

  // SCENE 5 (975..1342): Kamar Tidur -> Senja -> Refleks OTW (wider framing + no cropped head)
  const senjaMix = smooth((f - 1030) / 100);
  if (f < 1076) {
    const t = smooth((f - 975) / 101);
    return {
      loc: "bedroom",
      pos: lerpV3([1.25, 1.98, 2.35], [0.85, 1.88, 2.85], t),
      look: [-0.68, 0.72, -0.82],
      fov: 49,
      timeLabel: "08:25 WIB",
      locationLabel: "Kamar Tidur • Merem 5 Menit",
      skySunset: 0,
      sunY: lerp(2.22, 2.02, smooth((f - 1030) / 46)),
      winLightIntensity: lerp(0.8, 2.6, smooth((f - 1030) / 46)),
      rideX: 0,
      mood: "pagi",
      senjaBlend: senjaMix,
    };
  }
  if (f < 1158) {
    const t = smooth((f - 1076) / 82);
    return {
      loc: "bedroom",
      pos: lerpV3([0.85, 1.88, 2.85], [0.55, 1.62, 4.15], t),
      look: lerpV3([-0.68, 0.72, -0.82], [-0.55, 0.86, -0.75], t),
      fov: 50,
      timeLabel: "17:10 WIB",
      locationLabel: "Kamar Tidur • Langit Senja",
      skySunset: 0,
      sunY: lerp(2.02, 1.62, t),
      winLightIntensity: lerp(2.6, 4.6, t),
      rideX: 0,
      mood: "senja",
      senjaBlend: 1,
    };
  }
  if (f < 1262) {
    const t = smooth((f - 1158) / 104);
    return {
      loc: "bedroom",
      pos: lerpV3([0.55, 1.62, 4.15], [-0.05, 1.56, 4.35], smooth(Math.min(1, t * 1.25))),
      look: lerpV3([-0.55, 0.86, -0.75], [-0.62, 0.76, -0.35], smooth(Math.min(1, t * 1.25))),
      fov: 50,
      timeLabel: "17:35 WIB",
      locationLabel: "Kamar Tidur • Refleks Ketik OTW",
      skySunset: 0,
      sunY: lerp(1.62, 1.26, t),
      winLightIntensity: lerp(4.6, 1.45, t),
      rideX: 0,
      mood: "senja",
      senjaBlend: 1,
    };
  }
  if (f < 1342) {
    const t = smooth((f - 1262) / 80);
    return {
      loc: "bedroom",
      pos: lerpV3([-0.05, 1.56, 4.35], [0.1, 1.58, 4.4], t),
      look: [-0.62, 0.76, -0.2],
      fov: 50,
      timeLabel: "17:50 WIB",
      locationLabel: "Kamar Tidur • Alam Mimpi",
      skySunset: 0,
      sunY: lerp(1.26, 1.12, t),
      winLightIntensity: lerp(1.45, 0.8, t),
      rideX: 0,
      mood: "senja",
      senjaBlend: 1,
    };
  }

  // SCENE 6 (1342..1602): Gravitasi Kasur (fixed centering so Raka never crops on left edge!)
  if (f < 1448) {
    const t = smooth((f - 1342) / 106);
    return {
      loc: "bedroom",
      pos: lerpV3([0.1, 1.58, 4.4], [-0.15, 1.54, 4.48], t),
      look: [-0.68, 0.74, -0.05],
      fov: 50,
      timeLabel: "17:55 WIB",
      locationLabel: "Kamar Tidur • Sering Gini Juga",
      skySunset: 0,
      sunY: 1.14,
      winLightIntensity: 0.95,
      rideX: 0,
      mood: "senja",
      senjaBlend: 1,
    };
  }
  if (f < 1505) {
    const t = smooth((f - 1448) / 57);
    return {
      loc: "bedroom",
      pos: lerpV3([-0.15, 1.54, 4.48], [-0.32, 1.5, 4.35], t),
      look: [-0.74, 0.76, 0.1],
      fov: 50,
      timeLabel: "17:55 WIB",
      locationLabel: "Kamar Tidur • Malu-maluin",
      skySunset: 0,
      sunY: 1.14,
      winLightIntensity: 0.95,
      rideX: 0,
      mood: "senja",
      senjaBlend: 1,
    };
  }
  if (f < 1602) {
    const t = smooth((f - 1505) / 97);
    const laughCam = f >= 1561 ? Math.sin((f - 1561) * 0.75) * 0.03 : 0;
    return {
      loc: "bedroom",
      pos: lerpV3([-0.32, 1.5, 4.35], [0.85, 1.88 + laughCam, 2.95], t),
      look: [-0.66, 0.7, -0.78],
      fov: 50,
      timeLabel: "17:55 WIB",
      locationLabel: "Kamar Tidur • Gravitasi Kasur",
      skySunset: 0,
      sunY: 1.14,
      winLightIntensity: 0.95,
      rideX: 0,
      mood: "senja",
      senjaBlend: 1,
    };
  }

  // SCENE 7a (1602..1722): Pie 5% di Jalan — Low heroic angle looking up at popped gold slice
  if (f < 1662) {
    const t = smooth((f - 1602) / 60);
    return {
      loc: "pie",
      pos: lerpV3([0.3, 1.25, 7.25], [-0.1, 1.32, 6.85], t),
      look: [0.05, 1.15, 0.45],
      fov: 46,
      timeLabel: "08:30 WIB",
      locationLabel: "Statistik • 5% di Jalan",
      skySunset: 0,
      sunY: 2.2,
      winLightIntensity: 0,
      rideX: 0,
      mood: "pagi",
      senjaBlend: 0,
    };
  }
  if (f < 1722) {
    const t = smooth((f - 1662) / 60);
    return {
      loc: "pie",
      pos: lerpV3([-0.2, 1.34, 6.75], [0.12, 1.38, 7.05], t),
      look: [0.05, 1.15, 0.45],
      fov: 46,
      timeLabel: "08:30 WIB",
      locationLabel: "Statistik • 5% di Jalan",
      skySunset: 0,
      sunY: 2.2,
      winLightIntensity: 0,
      rideX: 0,
      mood: "pagi",
      senjaBlend: 0,
    };
  }

  // SCENE 7b + 8 (1722..2125): Motor di Jalan Raya + Museum Frame (inside 10% margins)
  const rideX = getRideX(f);
  if (f < 1828) {
    const t = smooth((f - 1722) / 106);
    return {
      loc: "road",
      pos: [rideX + lerp(2.4, 1.8, t), lerp(2.15, 2.05, t), lerp(7.5, 7.3, t)],
      look: [rideX - 0.1, 1.32, -1.4],
      fov: 50,
      timeLabel: "08:31 WIB",
      locationLabel: "Jalan Kompleks • Beneran di Jalan",
      skySunset: 0,
      sunY: 2.2,
      winLightIntensity: 0,
      rideX,
      mood: "jalan",
      senjaBlend: 0,
    };
  }
  if (f < 1945) {
    const t = smooth((f - 1828) / 117);
    return {
      loc: "road",
      pos: [rideX + lerp(-1.1, 1.2, t), 1.66, lerp(6.6, 6.9, t)],
      look: [rideX + 0.08, 1.18, -1.1],
      fov: 49,
      timeLabel: "08:31 WIB",
      locationLabel: "Jalan Kompleks • Jaga Baik-Baik!",
      skySunset: 0,
      sunY: 2.2,
      winLightIntensity: 0,
      rideX,
      mood: "jalan",
      senjaBlend: 0,
    };
  }
  if (f < 2040) {
    const t = smooth((f - 1945) / 95);
    return {
      loc: "road",
      pos: [rideX + lerp(1.0, 0.2, t), lerp(2.15, 2.28, t), lerp(8.4, 9.25, t)],
      look: [rideX - 0.05, 1.38, -1.5],
      fov: 51,
      timeLabel: "08:31 WIB",
      locationLabel: "Barang Antik • Spesies Langka!",
      skySunset: 0,
      sunY: 2.2,
      winLightIntensity: 0,
      rideX,
      mood: "jalan",
      senjaBlend: 0,
    };
  }
  if (f < 2125) {
    const t = smooth((f - 2040) / 85);
    const giggleBounce = f >= 2090 ? Math.abs(Math.sin((f - 2090) * 0.65)) * 0.04 : 0;
    return {
      loc: "road",
      pos: [rideX + lerp(0.2, -0.4, t), 2.28 + giggleBounce, lerp(9.25, 9.55, t)],
      look: [rideX - 0.05, 1.38, -1.5],
      fov: 51,
      timeLabel: "08:31 WIB",
      locationLabel: "Barang Antik • Susah Dicari!",
      skySunset: 0,
      sunY: 2.2,
      winLightIntensity: 0,
      rideX,
      mood: "jalan",
      senjaBlend: 0,
    };
  }

  // SCENE 9a (2125..2265): Phone9 (inside 10% margins & above safe zone)
  if (f < 2195) {
    const t = smooth((f - 2125) / 70);
    return {
      loc: "phone9",
      pos: lerpV3([0, 1.34, 3.65], [0, 1.32, 3.5], t),
      look: [0, 0.96, 0],
      fov: 44,
      timeLabel: "08:35 WIB",
      locationLabel: "Chat Masuk • OTW 10 Menit",
      skySunset: 0,
      sunY: 2.2,
      winLightIntensity: 0,
      rideX: 0,
      mood: "pagi",
      senjaBlend: 0,
    };
  }
  if (f < 2265) {
    const t = smooth((f - 2195) / 70);
    return {
      loc: "phone9",
      pos: lerpV3([0.18, 1.32, 3.45], [-0.14, 1.3, 3.52], t),
      look: [0, 0.96, 0],
      fov: 44,
      timeLabel: "08:35 WIB",
      locationLabel: "Chat Masuk • 10 Menit Katanya",
      skySunset: 0,
      sunY: 2.2,
      winLightIntensity: 0,
      rideX: 0,
      mood: "pagi",
      senjaBlend: 0,
    };
  }

  // SCENE 9b (2265..2388): Malam Sofa
  if (f < 2325) {
    const t = smooth((f - 2265) / 60);
    return {
      loc: "sofa",
      pos: lerpV3([-0.25, 1.62, 4.15], [0.05, 1.56, 3.95], t),
      look: [-0.08, 0.58, -0.8],
      fov: 45,
      timeLabel: "21:15 WIB",
      locationLabel: "Malam • Ketiduran di Sofa",
      skySunset: 0,
      sunY: 2.2,
      winLightIntensity: 0,
      rideX: 0,
      mood: "malam",
      senjaBlend: 0,
    };
  }
  if (f < 2388) {
    const t = smooth((f - 2325) / 63);
    return {
      loc: "sofa",
      pos: lerpV3([0.08, 1.54, 3.78], [0.14, 1.52, 3.68], t),
      look: [-0.08, 0.56, -0.82],
      fov: 45,
      timeLabel: "21:15 WIB",
      locationLabel: "Malam • Pas Lo Bangun...",
      skySunset: 0,
      sunY: 2.2,
      winLightIntensity: 0,
      rideX: 0,
      mood: "malam",
      senjaBlend: 0,
    };
  }

  // SCENE 9c (2388..2512): Malam Lemari
  if (f < 2452) {
    const t = smooth((f - 2388) / 64);
    return {
      loc: "wardrobe",
      pos: lerpV3([0.24, 1.48, 4.35], [-0.02, 1.44, 4.15], t),
      look: [-0.22, 0.7, -0.38],
      fov: 46,
      timeLabel: "21:30 WIB",
      locationLabel: "Malam • Baru Selesai Milih Baju",
      skySunset: 0,
      sunY: 2.2,
      winLightIntensity: 0,
      rideX: 0,
      mood: "malam",
      senjaBlend: 0,
    };
  }
  if (f < TOY_V9_OUTRO_START) {
    const t = smooth((f - 2452) / 60);
    const hardLaughShake = f >= 2453 ? Math.sin((f - 2453) * 0.9) * 0.04 : 0;
    return {
      loc: "wardrobe",
      pos: lerpV3([-0.08, 1.44 + hardLaughShake, 3.95], [-0.16, 1.42 + hardLaughShake, 3.85], t),
      look: [-0.22, 0.72, -0.38],
      fov: 46,
      timeLabel: "21:30 WIB",
      locationLabel: "Malam • Baru Selesai Milih Baju!",
      skySunset: 0,
      sunY: 2.2,
      winLightIntensity: 0,
      rideX: 0,
      mood: "malam",
      senjaBlend: 0,
    };
  }

  return {
    loc: "outro",
    pos: [0, 1.5, 5],
    look: [0, 1, 0],
    fov: 42,
    timeLabel: "TAG TEMEN LO",
    locationLabel: "Suka OTW Gini Juga?",
    skySunset: 0,
    sunY: 2.2,
    winLightIntensity: 0,
    rideX: 0,
    mood: "malam",
    senjaBlend: 0,
  };
}

function computeV9CharacterPoses(
  f: number,
  st: V9State
): { rakaVisible: boolean; dimasVisible: boolean; rakaScale: number; dimasScale: number; raka: ToyPose; dimas: ToyPose } {
  const blinkR = f % 94 >= 88;
  const blinkD = (f + 41) % 97 >= 91;
  const breath = f * 0.075;
  const idleSway = Math.sin(f * 0.055) * 0.025;

  const baseR: ToyPose = {
    position: [0, 0, 0],
    yaw: 0,
    walkPhase: 0,
    walkAmount: 0,
    breathPhase: breath,
    pointRight: 0,
    pointPitch: 0,
    pointYaw: 0,
    headYaw: 0,
    headPitch: 0,
    headRoll: 0,
    torsoRoll: 0,
    leftArmPose: "idle",
    expression: "neutral",
    isSpeaking: false,
    mouthOpen: 0,
    blink: blinkR,
    showCap: true,
    barefoot: false,
    contactShadowOpacity: 0.72,
    contactShadowLocalY: 0.028,
  };
  const baseD: ToyPose = { ...baseR, expression: "neutral", blink: blinkD };

  switch (st.loc) {
    case "teras": {
      const walkAntic = f < 10 ? smooth(f / 10) : 1 - smooth((f - 10) / 8);
      const walkT = smooth(Math.min(1, Math.max(0, (f - 6) / 62)));
      const walkLag = smooth(Math.min(1, Math.max(0, (f - 11) / 62)));
      const walkAmt = f >= 6 && f < 68 ? Math.sin(((f - 6) / 62) * Math.PI) : 0;
      const pointSpr = f >= 84 && f < 176 ? springEase(f, 84, 11, 160, 0.8) : 0;
      const pointLag = f >= 88 && f < 176 ? springEase(f, 88, 12, 140, 0.85) : 0;
      const inPause = f >= 160 && f < 176;
      const showChars = f < 176 || f >= 238;
      return {
        rakaVisible: showChars,
        dimasVisible: showChars,
        rakaScale: 0.85,
        dimasScale: 0.85,
        raka: {
          ...baseR,
          position: [lerp(-0.2, -0.5, walkT) / 0.85, (0.135 - walkAntic * 0.018) / 0.85, lerp(-0.35, 0.55, walkT) / 0.85],
          yaw: lerp(0.45, 0.16, walkT),
          torsoPitch: walkAntic * 0.12 + walkAmt * 0.12 + pointSpr * 0.06,
          torsoRoll: Math.sin(f * 0.28) * 0.04 * walkAmt,
          headYaw: lerp(0.28, -0.05, walkLag) + pointLag * 0.16 + (inPause ? 0.22 : idleSway),
          headPitch: 0.04 * walkAmt - pointLag * 0.05,
          headRoll: -Math.sin(f * 0.28) * 0.03 * walkAmt + pointLag * 0.04,
          walkPhase: f * 0.28,
          walkAmount: walkAmt,
          pointRight: inPause ? 0 : pointSpr,
          pointYaw: -0.85,
          leftArmPose: f >= 54 ? "phone" : "idle",
          expression: f >= 150 ? "smirk" : "happy",
        },
        dimas: {
          ...baseD,
          position: [0.82 / 0.85, 0.135 / 0.85, 0.9 / 0.85],
          yaw: -0.48,
          torsoRoll: Math.sin(f * 0.06) * 0.025,
          headYaw: f < 176 ? -0.32 + Math.sin(f * 0.05) * 0.08 : -0.68,
          headRoll: f >= 238 ? 0.08 : idleSway,
          leftArmPose: "phone",
          expression: f >= 238 ? "shocked" : "neutral",
        },
      };
    }

    case "pie": {
      const isScene2 = f < 498;
      const isScene4 = f >= 833 && f < 975;
      const startF = isScene2 ? 254 : isScene4 ? 833 : 1602;
      const spr = springEase(f, startF + 8, 12, 130, 0.9);
      const headSpr = springEase(f, startF + 13, 13, 120, 0.9);
      if (isScene2) {
        return {
          rakaVisible: false,
          dimasVisible: true,
          rakaScale: 0.85,
          dimasScale: 0.85,
          raka: baseR,
          dimas: {
            ...baseD,
            position: [0.68 / 0.85, 0.11 / 0.85, 0.72 / 0.85],
            yaw: -0.46,
            torsoPitch: spr * 0.08,
            torsoRoll: Math.sin(f * 0.09) * 0.03,
            headYaw: Math.sin(f * 0.07) * 0.2 * headSpr,
            headRoll: -Math.sin(f * 0.07) * 0.04,
            pointRight: 0.85 * spr,
            pointYaw: 0.42,
            leftArmPose: "hip",
            expression: "smirk",
          },
        };
      }
      if (isScene4) {
        // Scene 4 mirrored layout: sleepy Raka stands on LEFT without cap
        return {
          rakaVisible: true,
          dimasVisible: false,
          rakaScale: 0.85,
          dimasScale: 0.85,
          raka: {
            ...baseR,
            position: [-0.72 / 0.85, 0.11 / 0.85, 0.72 / 0.85],
            yaw: 0.48,
            showCap: false,
            torsoPitch: 0.06,
            torsoRoll: Math.sin(f * 0.08) * 0.03,
            headYaw: Math.sin(f * 0.07) * 0.2 * headSpr,
            headRoll: 0.05,
            leftArmPose: "hip",
            eyeOpenFactor: 0.52,
            expression: "shocked",
          },
          dimas: baseD,
        };
      }
      // Scene 7a: Dimas wearing yellow helmet ready to ride
      return {
        rakaVisible: false,
        dimasVisible: true,
        rakaScale: 0.85,
        dimasScale: 0.85,
        raka: baseR,
        dimas: {
          ...baseD,
          position: [0.62 / 0.85, 0.11 / 0.85, 0.75 / 0.85],
          yaw: -0.45,
          showHelmet: true,
          torsoPitch: spr * 0.08,
          torsoRoll: Math.sin(f * 0.09) * 0.03,
          headYaw: Math.sin(f * 0.07) * 0.2 * headSpr,
          pointRight: 0.85 * spr,
          pointYaw: 0.42,
          leftArmPose: "hip",
          expression: "happy",
        },
      };
    }

    case "bathroom": {
      // Kostum sesuai narasi kamar mandi: tanpa topi & tanpa sepatu (barefoot)
      if (f < 726) {
        return {
          rakaVisible: true,
          dimasVisible: false,
          rakaScale: 0.85,
          dimasScale: 0.85,
          raka: {
            ...baseR,
            position: [0.04 / 0.85, 0.088 / 0.85, -0.3 / 0.85],
            yaw: 0.08,
            showCap: false,
            barefoot: true,
            torsoPitch: 0.06,
            torsoRoll: idleSway * 0.8,
            walkPhase: f * 0.35,
            headYaw: Math.sin((f - 498) * 0.05) * 0.16,
            headPitch: 0.12,
            headRoll: -idleSway * 0.6,
            leftArmPose: "phone",
            rightArmPose: "scroll",
            showPhone: true,
            expression: f > 600 ? "shocked" : "neutral",
          },
          dimas: baseD,
        };
      }
      const stepT = smooth(Math.min(1, (f - 726) / 22));
      const isChuckle = f >= 799;
      const chucklePulse = isChuckle ? Math.abs(Math.sin((f - 799) * 0.65)) : 0;
      const sing = Math.sin(Math.max(0, f - 742) * 0.22);
      const singLag = Math.sin(Math.max(0, f - 746) * 0.22);
      const kneeBounce = 0.08 + Math.abs(sing) * 0.16 * stepT + chucklePulse * 0.12;
      const showGayung = f >= 730;
      return {
        rakaVisible: true,
        dimasVisible: false,
        rakaScale: 0.85,
        dimasScale: 0.85,
        raka: {
          ...baseR,
          position: [lerp(0.04, 0.02, stepT) / 0.85, (0.088 - kneeBounce * 0.025) / 0.85, -0.3 / 0.85],
          yaw: 0.08 + sing * 0.16 * stepT,
          showCap: false,
          barefoot: true,
          torsoPitch: 0.06 + Math.sin((f - 726) * 0.11) * 0.05 + chucklePulse * 0.06,
          torsoRoll: (isChuckle ? Math.sin((f - 799) * 0.7) * 0.09 : sing * 0.06) * stepT,
          kneeBend: kneeBounce,
          headYaw: singLag * 0.22 * stepT,
          headPitch: -0.1 + Math.abs(singLag) * 0.08 * stepT - chucklePulse * 0.06,
          headRoll: singLag * 0.05 * stepT,
          walkPhase: f * 0.2,
          leftArmPose: showGayung ? "sing" : "idle",
          rightArmPose: "idle",
          showGayung,
          showPhone: !showGayung,
          expression: "happy",
        },
        dimas: baseD,
      };
    }

    case "bedroom": {
      // Tanpa topi & sepatu saat di kasur; tinggi berbaring & duduk dihitung dari BED_MATTRESS_TOP_Y
      if (f < 1072) {
        const wakeEyes = smooth((f - 1020) / 38);
        return {
          rakaVisible: true,
          dimasVisible: false,
          rakaScale: 1.0,
          dimasScale: 0.85,
          raka: {
          ...baseR,
          position: [-0.85, BED_LIE_ROOT_Y, -0.06],
          showCap: false,
          barefoot: true,
          bodyPitch: -1.56,
          torsoPitch: 0.04,
          hipPitch: -0.22,
          kneeBend: 0.44,
          headPitch: lerp(0.28, 0.36, wakeEyes),
          headYaw: lerp(0, 0.16, wakeEyes),
          eyeOpenFactor: lerp(0.08, 1.08, wakeEyes),
          expression: f < 1028 ? "sleeping" : "shocked",
          contactShadowOpacity: 0,
        },
          dimas: baseD,
        };
      }
      if (f < 1158) {
        const antic = f < 1088 ? smooth((f - 1072) / 16) : 0;
        const tSit = springEase(f, 1086, 15, 110, 1.0);
        const headLagSit = springEase(f, 1091, 15, 105, 1.0);
        return {
          rakaVisible: true,
          dimasVisible: false,
          rakaScale: 1.0,
          dimasScale: 0.85,
          raka: {
            ...baseR,
            position: [-0.85, lerp(BED_LIE_ROOT_Y, BED_SIT_ROOT_Y + 0.04, tSit), lerp(-0.06, -0.58, tSit)],
            showCap: false,
            barefoot: true,
            bodyPitch: lerp(-1.56, 0, tSit),
            torsoPitch: lerp(0.04, 0.18, tSit) + antic * 0.12,
            torsoRoll: Math.sin(tSit * Math.PI) * 0.05,
            hipPitch: lerp(-0.22, -1.25, tSit),
            kneeBend: lerp(0.42, 0.55, tSit),
            yaw: lerp(0, 0.28, tSit),
            headPitch: lerp(0.32, 0.08, headLagSit),
            headYaw: lerp(0.12, -0.36, smooth(Math.max(0, (f - 1105) / 40))),
            headRoll: Math.sin(headLagSit * Math.PI) * 0.06,
            leftArmPose: "wave",
            expression: "shocked",
            eyeOpenFactor: 1.08,
            contactShadowOpacity: 0,
          },
          dimas: baseD,
        };
      }
      if (f < 1262) {
        const tDrop = springEase(f, 1158, 16, 120, 0.95);
        const headLag = Math.sin(Math.max(0, f - 1163) * 0.08) * 0.22;
        return {
          rakaVisible: true,
          dimasVisible: false,
          rakaScale: 1.0,
          dimasScale: 0.85,
          raka: {
            ...baseR,
            position: [-0.85, BED_SIT_ROOT_Y, lerp(-0.58, 0.24, tDrop)],
            showCap: false,
            barefoot: true,
            yaw: lerp(0.28, 0.12, tDrop),
            sitAmount: 1,
            legSpread: 0.14,
            hipPitch: lerp(-1.25, -1.12, tDrop),
            kneeBend: lerp(0.55, 1.18, tDrop),
            torsoPitch: 0.14,
            torsoRoll: idleSway * 0.6,
            headPitch: 0.14,
            headYaw: headLag,
            headRoll: -headLag * 0.1,
            leftArmPose: f >= 1180 ? "phone" : "idle",
            showPhone: f >= 1180,
            expression: f >= 1190 ? "neutral" : "shocked",
            eyeOpenFactor: f >= 1190 ? (f % 48 >= 40 ? 0.15 : 0.84) : 1.0,
            contactShadowOpacity: Math.min(1, tDrop) * 0.72,
            contactShadowLocalY: 0.095,
          },
          dimas: baseD,
        };
      }
      if (f < 1342) {
        const antic = smooth(Math.min(1, (f - 1262) / 17)) * (1 - smooth(Math.max(0, (f - 1279) / 16)));
        const tStand = springEase(f, 1274, 15, 115, 0.95);
        const headLagStand = Math.sin(Math.max(0, f - 1268) * 0.07) * 0.24;
        return {
          rakaVisible: true,
          dimasVisible: false,
          rakaScale: 1.0,
          dimasScale: 0.85,
          raka: {
            ...baseR,
            position: [-0.85, lerp(BED_SIT_ROOT_Y, 0.115, tStand), lerp(0.24, 0.56, tStand)],
            showCap: false,
            barefoot: true,
            yaw: lerp(0.12, 0.06, tStand),
            sitAmount: Math.max(0, 1 - tStand),
            hipPitch: lerp(-1.12, 0, tStand),
            kneeBend: lerp(1.18, 0.08, tStand),
            torsoPitch: antic * 0.28 + Math.sin(Math.min(1, tStand) * Math.PI) * 0.22,
            torsoRoll: idleSway * 0.6,
            headPitch: 0.08 + Math.sin(Math.min(1, tStand) * Math.PI) * 0.08,
            headYaw: headLagStand,
            headRoll: -headLagStand * 0.1,
            leftArmPose: "idle",
            expression: "neutral",
            eyeOpenFactor: f % 45 >= 35 ? 0.15 : 0.82,
            contactShadowOpacity: 0.72,
            contactShadowLocalY: lerp(0.095, 0.024, Math.min(1, tStand)),
          },
          dimas: baseD,
        };
      }
      const pullStart = 1505;
      if (f < pullStart) {
        const antic = f < 1356 ? smooth((f - 1342) / 14) : 0;
        const walkT = smooth(Math.max(0, Math.min(1, (f - 1352) / 50)));
        const walkAmt = f >= 1352 && f < 1405 ? Math.sin(((f - 1352) / 53) * Math.PI) : 0;
        const headLook = Math.sin(Math.max(0, f - 1347) * 0.08) * 0.25;
        return {
          rakaVisible: true,
          dimasVisible: false,
          rakaScale: 1.0,
          dimasScale: 0.85,
          raka: {
            ...baseR,
            position: [-0.85, 0.115 - antic * 0.018, lerp(0.56, 0.92, walkT)],
            showCap: false,
            barefoot: true,
            yaw: 0.08,
            torsoPitch: antic * 0.1 + walkAmt * 0.12,
            torsoRoll: Math.sin(f * 0.25) * 0.04 * walkAmt + idleSway,
            kneeBend: 0.08 + antic * 0.22,
            headPitch: 0.05,
            headYaw: headLook,
            headRoll: -headLook * 0.12,
            walkPhase: f * 0.25,
            walkAmount: walkAmt,
            leftArmPose: "hip",
            expression: "neutral",
            contactShadowOpacity: 0.72,
            contactShadowLocalY: 0.024,
          },
          dimas: baseD,
        };
      }
      // Pulled back onto bed + bounce + [laughs] hahaha
      const pT = smooth(Math.min(1, (f - pullStart) / 28));
      const bounce =
        f > pullStart + 28
          ? Math.sin((f - pullStart - 28) * 0.36) * Math.exp(-(f - pullStart - 28) * 0.1) * 0.06
          : 0;
      const bedLaugh = f >= 1561 ? Math.sin((f - 1561) * 0.85) * 0.05 : 0;
      const headLagPull = Math.min(1, Math.max(0, (f - (pullStart + 4)) / 28));
      return {
        rakaVisible: true,
        dimasVisible: false,
        rakaScale: 1.0,
        dimasScale: 0.85,
        raka: {
          ...baseR,
          position: [-0.85, lerp(0.115, BED_LIE_ROOT_Y, pT) + Math.abs(bedLaugh) * 0.2, lerp(0.92, -0.06, pT)],
          showCap: false,
          barefoot: true,
          bodyPitch: lerp(0, -1.56, pT) + bounce + bedLaugh * 0.32,
          torsoPitch: lerp(0.06, 0.04, pT),
          hipPitch: lerp(0, -0.22, pT),
          kneeBend: lerp(0.08, 0.44, pT),
          yaw: lerp(0.08, 0, pT),
          headPitch: lerp(0.08, 0.34, headLagPull) + bounce * 1.1,
          leftArmPose: "wave",
          expression: f >= 1561 ? "happy" : "shocked",
          contactShadowOpacity: (1 - pT) * 0.72,
        },
        dimas: baseD,
      };
    }

    case "road": {
      const isGiggle = f >= 2090;
      const roadBounce = Math.sin(f * 0.35) * 0.008 + (isGiggle ? Math.abs(Math.sin((f - 2090) * 0.75)) * 0.015 : 0);
      return {
        rakaVisible: false,
        dimasVisible: true,
        rakaScale: 0.85,
        dimasScale: 0.85,
        raka: baseR,
        dimas: {
          ...baseD,
          position: [(st.rideX - 0.13) / 0.85, (0.345 + roadBounce) / 0.85, 0],
          yaw: Math.PI / 2,
          torsoPitch: 0.44,
          torsoRoll: Math.sin(f * 0.09) * 0.03 + (isGiggle ? Math.sin((f - 2090) * 0.6) * 0.06 : 0),
          headPitch: -0.26 + Math.sin((f - 3) * 0.35) * 0.025,
          headYaw: 0.12 + Math.sin((f - 4) * 0.09) * 0.06,
          headRoll: -Math.sin((f - 4) * 0.09) * 0.04,
          leftArmPose: "handlebars",
          handlebarArmPitch: -0.78,
          hideHands: true,
          sitAmount: 1,
          hipPitch: -1.04,
          kneeBend: 1.26,
          legSpread: 0.42,
          showHelmet: true,
          expression: "happy",
          contactShadowOpacity: 0,
        },
      };
    }

    case "phone9":
    case "outro":
      return { rakaVisible: false, dimasVisible: false, rakaScale: 0.85, dimasScale: 0.85, raka: baseR, dimas: baseD };

    case "sofa":
      // Curled relaxed sleep pose computed cleanly from SOFA_SEAT_TOP_Y
      return {
        rakaVisible: true,
        dimasVisible: false,
        rakaScale: 0.85,
        dimasScale: 0.85,
        raka: {
          ...baseR,
          position: [0.68 / 0.85, SOFA_LIE_ROOT_Y / 0.85, -0.9 / 0.85],
          showCap: false,
          barefoot: true,
          yaw: 0,
          bodyPitch: 0.28,
          bodyRoll: Math.PI / 2,
          torsoPitch: 0.16,
          torsoRoll: 0.06,
          hipPitch: -0.52,
          kneeBend: 0.72,
          headPitch: 0.16,
          headRoll: -0.14,
          leftArmPose: "hip",
          expression: "sleeping",
          blink: true,
          contactShadowOpacity: 0,
        },
        dimas: baseD,
      };

    case "wardrobe": {
      const shirtSpr = Math.sin((f - 2388) * 0.12);
      const shirtHeadLag = Math.sin(Math.max(0, f - 2393) * 0.12);
      const hardLaugh = f >= 2453;
      const laughVib = hardLaugh ? Math.abs(Math.sin((f - 2453) * 0.9)) : 0;
      const laughTilt = hardLaugh ? Math.sin((f - 2453) * 0.75) : 0;
      return {
        rakaVisible: false,
        dimasVisible: true,
        rakaScale: 0.85,
        dimasScale: 0.85,
        raka: baseR,
        dimas: {
          ...baseD,
          position: [-0.25 / 0.85, (0.107 + laughVib * 0.015) / 0.85, -0.25 / 0.85],
          yaw: -0.25 + shirtSpr * 0.08 + laughTilt * 0.14,
          torsoPitch: 0.08 + laughVib * 0.06,
          torsoRoll: shirtSpr * 0.04 + laughTilt * 0.08,
          kneeBend: 0.1 + laughVib * 0.14,
          headPitch: 0.04,
          headYaw: shirtHeadLag * 0.42,
          headRoll: -shirtHeadLag * 0.05 + laughTilt * 0.07,
          leftArmPose: "hold",
          showShirt: true,
          expression: hardLaugh ? "happy" : "smirk",
        },
      };
    }
  }
}

function springEase(f: number, startF: number, damping = 13, stiffness = 140, mass = 1): number {
  if (f <= startF) return 0;
  return spring({ frame: f - startF, fps: TOY_V9_FPS, config: { damping, stiffness, mass } });
}

const PostChainV9: React.FC<{
  gradeRef: React.MutableRefObject<GradeEffect | null>;
}> = React.memo(({ gradeRef }) => {
  const fx = useMemo(() => {
    const grade = new GradeEffect(GRADE_PAGI_V9, 1);
    gradeRef.current = grade;
    return {
      tone: new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }),
      grade,
    };
  }, [gradeRef]);

  useEffect(
    () => () => {
      if (gradeRef.current === fx.grade) gradeRef.current = null;
    },
    [fx, gradeRef]
  );

  return (
    <EffectComposer multisampling={0}>
      <primitive object={fx.tone} dispose={null} />
      <primitive object={fx.grade} dispose={null} />
    </EffectComposer>
  );
});
PostChainV9.displayName = "PostChainV9";

const ToyV9Driver: React.FC<{
  frameRef: React.MutableRefObject<number>;
  frame: number;
  rakaGroupRef: React.RefObject<THREE.Group | null>;
  dimasGroupRef: React.RefObject<THREE.Group | null>;
  rakaRef: React.RefObject<ToyCharacterHandle | null>;
  dimasRef: React.RefObject<ToyCharacterHandle | null>;
  motoRef: React.RefObject<THREE.Group | null>;
  frontWheelRef: React.RefObject<THREE.Group | null>;
  rearWheelRef: React.RefObject<THREE.Group | null>;
  steerRef: React.RefObject<THREE.Group | null>;
  leftWristRef: React.RefObject<THREE.Group | null>;
  rightWristRef: React.RefObject<THREE.Group | null>;
  windRef: React.RefObject<THREE.Group | null>;
  phone1Ref: React.RefObject<THREE.Group | null>;
  phone9Ref: React.RefObject<THREE.Group | null>;
  pieRef: React.RefObject<THREE.Group | null>;
  slice80Ref: React.RefObject<THREE.Mesh | null>;
  slice15Ref: React.RefObject<THREE.Mesh | null>;
  slice5Ref: React.RefObject<THREE.Mesh | null>;
  pieLabelRef: React.RefObject<THREE.Mesh | null>;
  waterPoolRef: React.RefObject<THREE.Mesh | null>;
  waterDropRef: React.RefObject<THREE.Mesh | null>;
  waterRippleRef: React.RefObject<THREE.Mesh | null>;
  waterRipple2Ref: React.RefObject<THREE.Mesh | null>;
  restGayungRef: React.RefObject<THREE.Group | null>;
  museumRef: React.RefObject<THREE.Group | null>;
  sunOrbRef: React.RefObject<THREE.Mesh | null>;
  sunGlowRef: React.RefObject<THREE.Mesh | null>;
  windowLightRef: React.RefObject<THREE.DirectionalLight | null>;
  gradeRef: React.MutableRefObject<GradeEffect | null>;
}> = ({
  frameRef,
  frame,
  rakaGroupRef,
  dimasGroupRef,
  rakaRef,
  dimasRef,
  motoRef,
  frontWheelRef,
  rearWheelRef,
  steerRef,
  leftWristRef,
  rightWristRef,
  windRef,
  phone1Ref,
  phone9Ref,
  pieRef,
  slice80Ref,
  slice15Ref,
  slice5Ref,
  pieLabelRef,
  waterPoolRef,
  waterDropRef,
  waterRippleRef,
  waterRipple2Ref,
  restGayungRef,
  museumRef,
  sunOrbRef,
  sunGlowRef,
  windowLightRef,
  gradeRef,
}) => {
  const { camera } = useThree();
  const pieMats = useMemo(
    () => ({
      m80: getPieLabelMat("80%", "Kamar\nMandi", "#EF4444"),
      m15: getPieLabelMat("15%", "Bangun\nTidur", "#8B5CF6"),
      m5: getPieLabelMat("5%", "Beneran\ndi Jalan", "#D97706"),
    }),
    []
  );

  const applyFrame = (f: number) => {
    const st = stateAtFrameV9(f);
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.set(st.pos[0], st.pos[1], st.pos[2]);

    let whipLateral = 0;
    for (const b of TOY_V9_BOUNDARIES) {
      const df = f - b;
      if (df >= -6 && df < 0) whipLateral += (smooth((df + 6) / 6) ** 2) * 0.65;
      else if (df >= 0 && df < 7) whipLateral -= ((1 - smooth(df / 7)) ** 2) * 0.65;
    }

    _lookTarget.set(st.look[0], st.look[1], st.look[2]);
    if (Math.abs(whipLateral) > 0.001) {
      _camForward.copy(_lookTarget).sub(cam.position).normalize();
      _camRight.crossVectors(_camForward, _upAxis).normalize();
      _lookTarget.addScaledVector(_camRight, whipLateral);
    }

    if (cam.fov !== st.fov) {
      cam.fov = st.fov;
      cam.updateProjectionMatrix();
    }
    cam.lookAt(_lookTarget);

    const pD = LIGHTS.day;
    TONE.uLitCol.value.set(pD.lit[0], pD.lit[1], pD.lit[2]);
    TONE.uShadeCol.value.set(0.42, 0.38, 0.44);
    TONE.uShadeLift.value.set(0.06, 0.06, 0.08);
    TONE.uLambert.value = pD.lambert;
    TONE.uSideK.value = pD.sideK;
    TONE.uTerm.value = pD.term;
    TONE.uBounce.value.set(0.04, 0.03, 0.01);
    TONE.uSat.value = 1.28;
    getSkyMat().uniforms.uGolden.value = st.skySunset;

    if (gradeRef.current) {
      if (st.mood === "malam") gradeRef.current.set(GRADE_MALAM_V9);
      else if (st.mood === "mandi") gradeRef.current.set(GRADE_MANDI_V9);
      else if (st.mood === "jalan") gradeRef.current.set(GRADE_JALAN_V9);
      else if (st.senjaBlend > 0) gradeRef.current.set(GRADE_PAGI_V9, GRADE_SENJA_V9, st.senjaBlend);
      else gradeRef.current.set(GRADE_PAGI_V9);
      gradeRef.current.amount = 1;
    }

    if (sunOrbRef.current && sunGlowRef.current) {
      sunOrbRef.current.position.set(0.3, st.sunY, -2.75);
      sunGlowRef.current.position.set(0.3, st.sunY, -2.75);
      (sunGlowRef.current.material as THREE.MeshBasicMaterial).opacity = Math.max(0.14, 0.48 * (st.winLightIntensity / 4.6));
    }
    if (windowLightRef.current) {
      windowLightRef.current.position.set(0.35, Math.max(0.45, st.sunY * 0.95), -5.8);
      windowLightRef.current.intensity = st.winLightIntensity;
    }

    const res = computeV9CharacterPoses(f, st);
    if (rakaGroupRef.current) {
      rakaGroupRef.current.visible = res.rakaVisible;
      rakaGroupRef.current.scale.setScalar(res.rakaScale);
    }
    if (dimasGroupRef.current) {
      dimasGroupRef.current.visible = res.dimasVisible;
      dimasGroupRef.current.scale.setScalar(res.dimasScale);
    }
    if (res.rakaVisible) rakaRef.current?.applyPose(res.raka);
    if (res.dimasVisible) dimasRef.current?.applyPose(res.dimas);

    if (phone1Ref.current) {
      const show1 = st.loc === "teras" && f >= 176 && f < 238;
      phone1Ref.current.visible = show1;
      if (show1) {
        phone1Ref.current.position.set(0, 1.4, 3.0);
        phone1Ref.current.scale.setScalar(0.88);
        phone1Ref.current.rotation.set(-0.04, 0, 0);
      }
    }
    if (phone9Ref.current) {
      phone9Ref.current.visible = st.loc === "phone9";
      if (st.loc === "phone9") {
        phone9Ref.current.position.set(0, 1.35, 0);
        phone9Ref.current.scale.setScalar(0.88);
        phone9Ref.current.rotation.set(-0.04, 0, 0);
      }
    }

    if (pieRef.current) {
      pieRef.current.visible = st.loc === "pie";
      if (st.loc === "pie") {
        const s2 = f < 498;
        const s4 = f >= 833 && f < 975;
        const locStart = s2 ? 254 : s4 ? 833 : 1602;
        const popScale = springEase(f, locStart, 11, 150, 0.8);
        const slideT = springEase(f, locStart + 10, 12, 135, 0.9);
        if (s2) {
          pieRef.current.position.set(-0.36, 1.6, 0.35);
          pieRef.current.scale.setScalar(0.6 * popScale);
          pieRef.current.rotation.set(0, -0.18 + Math.sin(f * 0.04) * 0.08, 0);
        } else if (s4) {
          // Distinct mirrored tilted angle for 15% Bangun Tidur
          pieRef.current.position.set(0.32, 1.66, 0.35);
          pieRef.current.scale.setScalar(0.6 * popScale);
          pieRef.current.rotation.set(0.06, 0.24 + Math.sin(f * 0.04) * 0.08, -0.05);
        } else {
          // Distinct heroic angled presentation for 5% di Jalan
          pieRef.current.position.set(-0.18, 1.72, 0.45);
          pieRef.current.scale.setScalar(0.62 * popScale);
          pieRef.current.rotation.set(-0.1, 0.12 + Math.sin(f * 0.04) * 0.1, 0);
        }
        // Slide active slice outward radially along its bisecting angle + pop toward viewer
        if (slice80Ref.current) {
          slice80Ref.current.position.set(s2 ? 0.13 * slideT : 0, s2 ? 0.14 * slideT : 0, s2 ? -0.18 * slideT : 0);
        }
        if (slice15Ref.current) {
          slice15Ref.current.position.set(s4 ? -0.155 * slideT : 0, s4 ? 0.14 * slideT : 0, s4 ? 0.155 * slideT : 0);
        }
        if (slice5Ref.current) {
          const s5 = !s2 && !s4;
          slice5Ref.current.position.set(s5 ? -0.042 * slideT : 0, s5 ? 0.17 * slideT : 0, s5 ? 0.257 * slideT : 0);
        }
        if (pieLabelRef.current) {
          pieLabelRef.current.material = s2 ? pieMats.m80 : s4 ? pieMats.m15 : pieMats.m5;
        }
      }
    }

    if (st.loc === "bathroom") {
      const fillT = smooth((f - 498) / 230);
      const poolCenterY = lerp(0.36, 0.4, fillT);
      const poolTopY = poolCenterY + 0.03;
      if (waterPoolRef.current) waterPoolRef.current.position.y = poolCenterY;
      if (waterDropRef.current) {
        const dp = ((f + 8) % 18) / 18;
        waterDropRef.current.position.set(0, lerp(0.84, poolTopY, dp * dp), -0.18);
      }
      if (waterRippleRef.current) {
        const rp1 = (f % 18) / 18;
        const s1 = 0.28 + rp1 * 1.65;
        waterRippleRef.current.position.set(0, poolTopY + 0.006, -0.18);
        waterRippleRef.current.scale.set(s1, s1, 1);
      }
      if (waterRipple2Ref.current) {
        const rp2 = ((f + 9) % 18) / 18;
        const s2 = 0.28 + rp2 * 1.65;
        waterRipple2Ref.current.position.set(0, poolTopY + 0.007, -0.18);
        waterRipple2Ref.current.scale.set(s2, s2, 1);
      }
      if (restGayungRef.current) restGayungRef.current.visible = f < 730;
    }

    if (motoRef.current) {
      const roadBounce = Math.sin(f * 0.35) * 0.008;
      motoRef.current.position.set(st.rideX, 0.08 + roadBounce, 0);
      const wheelRotZ = -st.rideX / SCOOTER_WHEEL_RADIUS;
      if (frontWheelRef.current) frontWheelRef.current.rotation.z = wheelRotZ;
      if (rearWheelRef.current) rearWheelRef.current.rotation.z = wheelRotZ;
      if (steerRef.current) steerRef.current.rotation.y = Math.sin(f * 0.09) * 0.035;

      if (windRef.current && st.loc === "road") {
        windRef.current.children.forEach((child, idx) => {
          const cycle = ((f * 0.14 + idx * 0.31) % 1.8) / 1.8;
          child.position.x = 0.65 - cycle * 1.95;
          child.scale.y = 0.65 + Math.sin(cycle * Math.PI) * 0.55;
        });
      }

      if (st.loc === "road" && dimasGroupRef.current && leftWristRef.current && rightWristRef.current) {
        motoRef.current.updateWorldMatrix(true, true);
        dimasGroupRef.current.updateWorldMatrix(true, true);
        leftWristRef.current.getWorldPosition(_ikLeftWristW);
        rightWristRef.current.getWorldPosition(_ikRightWristW);
        dimasRef.current?.aimArmsToWorldTargets(_ikLeftWristW, _ikRightWristW);
      }
    }

    if (museumRef.current) {
      const showMus = st.loc === "road" && f >= 1980;
      museumRef.current.visible = showMus;
      if (showMus) {
        museumRef.current.position.set(st.rideX, 0.24, 0);
        museumRef.current.scale.setScalar(1.0 * springEase(f, 1980, 12, 160, 0.85));
      }
    }
  };

  useLayoutEffect(() => {
    applyFrame(frame);
  });

  useFrame(() => {
    applyFrame(frameRef.current);
  });

  return null;
};

const ToyV9WipeCurtain: React.FC<{ frame: number }> = ({ frame }) => {
  for (const b of TOY_V9_BOUNDARIES) {
    const df = frame - b;
    if (df >= -6 && df <= 7) {
      const p = (df + 6) / 13;
      const translateX = lerp(1280, -1480, smooth(p));
      return (
        <div
          style={{
            position: "absolute",
            top: -140,
            bottom: -140,
            left: -200,
            width: 1920,
            pointerEvents: "none",
            transform: `translateX(${translateX.toFixed(1)}px) skewX(-9deg)`,
            background: "linear-gradient(90deg, #FACC15 0%, #FFFBEB 22%, #38BDF8 50%, #FFFBEB 78%, #EF4444 100%)",
            borderLeft: "14px solid #18181B",
            borderRight: "14px solid #18181B",
            boxShadow: "0px 0px 30px rgba(24,24,27,0.45)",
          }}
        />
      );
    }
  }
  return null;
};

const ClosingOutroCtaV9: React.FC<{ frame: number }> = ({ frame }) => {
  const localF = frame - TOY_V9_OUTRO_START;
  const pop = spring({ frame: localF, fps: TOY_V9_FPS, config: { damping: 12, stiffness: 200, mass: 0.75 } });
  const bob = Math.sin(localF * 0.14) * 8;
  const cardOp = interpolate(localF, [4, 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill
      style={{
        background: "radial-gradient(circle at 46% 40%, #FFFDF5 0%, #FEF3C7 48%, #DBEAFE 100%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 280,
          left: 190,
          width: 560,
          height: 560,
          transformOrigin: "center bottom",
          transform: `translateY(${bob.toFixed(1)}px) scale(${pop.toFixed(3)})`,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <Img
          src={staticFile("ciko/menunjuk (mengajar).png")}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "contain",
            filter: "drop-shadow(0px 14px 20px rgba(15, 23, 42, 0.25))",
          }}
        />
      </div>

      <div
        style={{
          position: "absolute",
          top: 890,
          left: 68,
          right: 200,
          opacity: cardOp,
          transform: `scale(${(0.92 + 0.08 * pop).toFixed(3)})`,
          backgroundColor: "#FFFBEB",
          border: "5px solid #18181B",
          borderRadius: 34,
          padding: "26px 32px",
          boxShadow: "8px 10px 0px #18181B",
          textAlign: "center",
          fontFamily: sansFont,
        }}
      >
        <div
          style={{
            display: "inline-block",
            backgroundColor: "#EF4444",
            color: "#FFFFFF",
            border: "3px solid #18181B",
            borderRadius: 999,
            padding: "6px 22px",
            fontSize: 24,
            fontWeight: 800,
            marginBottom: 14,
          }}
        >
          CIKO MAU NANYA NIH! 👇
        </div>
        <div style={{ fontSize: 44, fontWeight: 800, lineHeight: 1.24, color: "#18181B" }}>
          Tag temen kamu yang suka gini juga!
        </div>
      </div>
    </AbsoluteFill>
  );
};

const SFX_EVENTS_V9: Array<{ from: number; dur: number; file: string; vol: number }> = [
  { from: 178, dur: 22, file: "sfx/ting_notif.wav", vol: 0.28 },
  { from: 250, dur: 20, file: "sfx/whoosh.mp3", vol: 0.22 },
  { from: 365, dur: 18, file: "sfx/pop.mp3", vol: 0.28 },
  { from: 494, dur: 20, file: "sfx/whoosh.mp3", vol: 0.22 },
  { from: 540, dur: 48, file: "sfx/water_drip.wav", vol: 0.26 },
  { from: 680, dur: 48, file: "sfx/water_drip.wav", vol: 0.24 },
  { from: 829, dur: 20, file: "sfx/whoosh.mp3", vol: 0.22 },
  { from: 855, dur: 18, file: "sfx/pop.mp3", vol: 0.26 },
  { from: 971, dur: 20, file: "sfx/whoosh.mp3", vol: 0.2 },
  { from: 1072, dur: 34, file: "sfx/alarm_beep.wav", vol: 0.26 },
  { from: 1205, dur: 16, file: "sfx/click.mp3", vol: 0.28 },
  { from: 1524, dur: 16, file: "sfx/bed_thud.wav", vol: 0.42 }, // Copyright-free mattress impact thud
  { from: 1534, dur: 22, file: "sfx/boing.wav", vol: 0.22 },
  { from: 1625, dur: 30, file: "sfx/chime.mp3", vol: 0.26 },
  { from: 1718, dur: 20, file: "sfx/whoosh.mp3", vol: 0.22 },
  { from: 1982, dur: 30, file: "sfx/chime.mp3", vol: 0.26 },
  { from: 2261, dur: 18, file: "sfx/record_scratch.wav", vol: 0.28 }, // Mood flip to sofa malam
  { from: 2386, dur: 18, file: "sfx/record_scratch.wav", vol: 0.22 }, // Punchline wardrobe reveal
  { from: 2512, dur: 24, file: "sfx/pop.mp3", vol: 0.26 },
];

export const OtwToyFullV9: React.FC<{ previewMode?: boolean }> = ({ previewMode }) => {
  const frame = useCurrentFrame();
  const env = useRemotionEnvironment();
  const lightweight = previewMode ?? env.isStudio;
  const bundle = useAssetBundle(TOY_FULL_V3_ASSETS) as Record<string, LoadedAssetRecord> | null;
  const texs = useTextureBundle(TOY_FULL_V3_TEXS);

  const frameRef = useRef(frame);
  frameRef.current = frame;

  const gradeRef = useRef<GradeEffect | null>(null);
  const rakaGroupRef = useRef<THREE.Group>(null);
  const dimasGroupRef = useRef<THREE.Group>(null);
  const rakaRef = useRef<ToyCharacterHandle>(null);
  const dimasRef = useRef<ToyCharacterHandle>(null);
  const motoRef = useRef<THREE.Group>(null);
  const frontWheelRef = useRef<THREE.Group>(null);
  const rearWheelRef = useRef<THREE.Group>(null);
  const steerRef = useRef<THREE.Group>(null);
  const leftWristRef = useRef<THREE.Group>(null);
  const rightWristRef = useRef<THREE.Group>(null);
  const windRef = useRef<THREE.Group>(null);
  const phone1Ref = useRef<THREE.Group>(null);
  const phone9Ref = useRef<THREE.Group>(null);
  const pieRef = useRef<THREE.Group>(null);
  const slice80Ref = useRef<THREE.Mesh>(null);
  const slice15Ref = useRef<THREE.Mesh>(null);
  const slice5Ref = useRef<THREE.Mesh>(null);
  const pieLabelRef = useRef<THREE.Mesh>(null);
  const waterPoolRef = useRef<THREE.Mesh>(null);
  const waterDropRef = useRef<THREE.Mesh>(null);
  const waterRippleRef = useRef<THREE.Mesh>(null);
  const waterRipple2Ref = useRef<THREE.Mesh>(null);
  const restGayungRef = useRef<THREE.Group>(null);
  const museumRef = useRef<THREE.Group>(null);
  const sunOrbRef = useRef<THREE.Mesh>(null);
  const sunGlowRef = useRef<THREE.Mesh>(null);
  const windowLightRef = useRef<THREE.DirectionalLight>(null);

  useEffect(() => {
    const pD = LIGHTS.day;
    TONE.uLitCol.value.set(pD.lit[0], pD.lit[1], pD.lit[2]);
    TONE.uShadeCol.value.set(0.42, 0.38, 0.44);
    TONE.uShadeLift.value.set(0.06, 0.06, 0.08);
    TONE.uLambert.value = pD.lambert;
    TONE.uSideK.value = pD.sideK;
    TONE.uTerm.value = pD.term;
    TONE.uBounce.value.set(0.04, 0.03, 0.01);
    TONE.uSat.value = 1.28;
    getSkyMat().uniforms.uGolden.value = 0;
  }, []);

  if (!bundle || !texs) {
    return <AbsoluteFill style={{ backgroundColor: "#b8d0ec" }} />;
  }

  const currentTimeMs = (frame / TOY_V9_FPS) * 1000;
  const st = stateAtFrameV9(frame);
  const isOutro = st.loc === "outro";
  const isEnclosedInterior = st.loc === "bedroom" || st.loc === "bathroom" || st.loc === "sofa" || st.loc === "wardrobe";
  const isNight = st.mood === "malam";
  const cikoActive = !isOutro && CIKO_V9_SEGMENTS.some((s) => currentTimeMs >= s.startMs && currentTimeMs < s.endMs);
  const activePieSlice: "80" | "15" | "5" | null =
    st.loc === "pie" ? (frame < 498 ? "80" : frame < 975 ? "15" : "5") : null;

  return (
    <AbsoluteFill style={{ backgroundColor: isNight ? "#0f172a" : isEnclosedInterior ? "#1e293b" : "#b8d0ec" }}>
      <Sequence from={0} durationInFrames={2508}>
        <Audio src={staticFile("narasi.mp3")} />
      </Sequence>

      <Sequence from={2516} durationInFrames={85}>
        <Audio src={staticFile("ajakan.mp3")} />
      </Sequence>

      <Sequence from={0} durationInFrames={Math.min(TOY_V9_FRAMES, BACKSOUND_TOTAL_FRAMES)}>
        <Audio src={staticFile("backsound.mp3")} volume={loop1V9Volume} />
      </Sequence>

      {BACKSOUND_NEEDS_LOOP && (
        <Sequence from={BACKSOUND_LOOP2_START} durationInFrames={TOY_V9_FRAMES - BACKSOUND_LOOP2_START}>
          <Audio src={staticFile("backsound.mp3")} volume={loop2V9Volume} />
        </Sequence>
      )}

      {SFX_EVENTS_V9.map((ev, i) => (
        <Sequence key={i} from={ev.from} durationInFrames={ev.dur}>
          <Audio src={staticFile(ev.file)} volume={ev.vol} />
        </Sequence>
      ))}

      {!isOutro && (
        <ThreeCanvas
          width={1080}
          height={1920}
          dpr={lightweight ? 0.7 : undefined}
          shadows={!lightweight}
          gl={{
            antialias: true,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.18,
          }}
          camera={{ fov: 43, near: 0.15, far: 500 }}
        >
          <ambientLight
            intensity={
              isNight
                ? 0.28
                : st.loc === "bedroom"
                ? lerp(0.42, 0.34, st.senjaBlend)
                : st.loc === "bathroom"
                ? 0.44
                : 0.34
            }
            color={
              isNight
                ? "#93C5FD"
                : st.loc === "bedroom" && st.senjaBlend > 0.35
                ? "#FFC899"
                : st.loc === "bathroom"
                ? "#EEF7FF"
                : "#F4F9FF"
            }
          />
          <hemisphereLight
            intensity={
              isNight
                ? 0.24
                : st.loc === "bedroom"
                ? lerp(0.36, 0.3, st.senjaBlend)
                : st.loc === "bathroom"
                ? 0.36
                : 0.34
            }
            color={
              isNight
                ? "#FED7AA"
                : st.loc === "bedroom" && st.senjaBlend > 0.35
                ? "#FFB07A"
                : st.loc === "bathroom"
                ? "#F5FBFF"
                : "#FFF8E8"
            }
            groundColor={
              isNight
                ? "#1E293B"
                : st.loc === "bedroom" && st.senjaBlend > 0.35
                ? "#785260"
                : st.loc === "bathroom"
                ? "#7C8FA6"
                : "#64748B"
            }
          />
          <directionalLight
            position={[3, 7, 5]}
            intensity={
              isNight
                ? 0.44
                : st.loc === "bedroom"
                ? lerp(0.88, 0.42, st.senjaBlend)
                : st.loc === "bathroom"
                ? 0.95
                : 1.25
            }
            color={
              isNight
                ? "#FDBA74"
                : st.loc === "bedroom" && st.senjaBlend > 0.35
                ? "#FFD0A0"
                : "#FFF4DE"
            }
            castShadow={!lightweight}
            shadow-mapSize={[1024, 1024]}
            shadow-radius={4}
            shadow-normalBias={0.048}
            shadow-bias={-0.0008}
          />
          {st.loc === "wardrobe" && (
            <pointLight position={[0.92, 1.5, -1.2]} intensity={2.6} distance={7} decay={1.6} color="#FFB35C" />
          )}

          {!isEnclosedInterior && <SkyBackdropV3 />}

          <TerasV3Set visible={st.loc === "teras"} bundle={bundle} />
          <PieKenneySet visible={st.loc === "pie"} />
          <BathroomV4Set
            visible={st.loc === "bathroom"}
            bundle={bundle}
            waterPoolRef={waterPoolRef}
            waterDropRef={waterDropRef}
            waterRippleRef={waterRippleRef}
            waterRipple2Ref={waterRipple2Ref}
            restGayungRef={restGayungRef}
          />
          <BedroomV4Set
            visible={st.loc === "bedroom"}
            bundle={bundle}
            senjaTex={texs["bg/senja.jpeg"]}
            sunOrbRef={sunOrbRef}
            sunGlowRef={sunGlowRef}
            windowLightRef={windowLightRef}
          />
          <RoadV4Set
            visible={st.loc === "road"}
            bundle={bundle}
            motoRef={motoRef}
            frontWheelRef={frontWheelRef}
            rearWheelRef={rearWheelRef}
            steerRef={steerRef}
            leftWristRef={leftWristRef}
            rightWristRef={rightWristRef}
            windRef={windRef}
            showRiderHands
          />
          <PhoneBackdropV2 visible={st.loc === "phone9"} />
          <SofaV3Set visible={st.loc === "sofa"} bundle={bundle} />
          <WardrobeV4Set visible={st.loc === "wardrobe"} bundle={bundle} />

          <PhoneChat3D phoneRef={phone1Ref} sender="Temen Lo" msg="Gue OTW." time="08:15" />
          <PhoneChat3D phoneRef={phone9Ref} sender="Temen Lo" msg="OTW, 10 menit lagi nyampe!" time="08:35" />
          <PieChart3D
            pieRef={pieRef}
            slice80Ref={slice80Ref}
            slice15Ref={slice15Ref}
            slice5Ref={slice5Ref}
            labelBoardRef={pieLabelRef}
            activeSlice={activePieSlice}
          />
          <MuseumFrameV2 frameRef={museumRef} />

          <group ref={rakaGroupRef}>
            <ToyCharacter ref={rakaRef} shirtColor="#2563EB" pantsColor="#1F2937" capColor="#F3E5AB" />
          </group>
          <group ref={dimasGroupRef}>
            <ToyCharacter ref={dimasRef} shirtColor="#D94B0B" pantsColor="#334155" hairColor="#1C1917" helmetColor="#FACC15" glasses />
          </group>

          <PostChainV9 gradeRef={gradeRef} />

          <ToyV9Driver
            frameRef={frameRef}
            frame={frame}
            rakaGroupRef={rakaGroupRef}
            dimasGroupRef={dimasGroupRef}
            rakaRef={rakaRef}
            dimasRef={dimasRef}
            motoRef={motoRef}
            frontWheelRef={frontWheelRef}
            rearWheelRef={rearWheelRef}
            steerRef={steerRef}
            leftWristRef={leftWristRef}
            rightWristRef={rightWristRef}
            windRef={windRef}
            phone1Ref={phone1Ref}
            phone9Ref={phone9Ref}
            pieRef={pieRef}
            slice80Ref={slice80Ref}
            slice15Ref={slice15Ref}
            slice5Ref={slice5Ref}
            pieLabelRef={pieLabelRef}
            waterPoolRef={waterPoolRef}
            waterDropRef={waterDropRef}
            waterRippleRef={waterRippleRef}
            waterRipple2Ref={waterRipple2Ref}
            restGayungRef={restGayungRef}
            museumRef={museumRef}
            sunOrbRef={sunOrbRef}
            sunGlowRef={sunGlowRef}
            windowLightRef={windowLightRef}
            gradeRef={gradeRef}
          />
        </ThreeCanvas>
      )}

      {isOutro && <ClosingOutroCtaV9 frame={frame} />}

      <ToyV9WipeCurtain frame={frame} />

      {/* Ciko & Captions sit in DOM outside ThreeCanvas in >=450px bottom & right-column safe zone */}
      {!isOutro && (
        <>
          <CikoOverlay
            segments={CIKO_V9_SEGMENTS}
            currentTimeMs={currentTimeMs}
            audioLevels={_narasiLevels}
            topPx={965}
            words={_captionsV7}
            punchlines={CIKO_V9_PUNCHLINES}
            crossfadeFrames={3.5}
          />

          <OtwHud
            timeLabel={st.timeLabel}
            locationLabel={st.locationLabel}
            speakerName="CIKO"
            speakerColor="#2563EB"
            cikoActive={cikoActive}
            captions={_captionsV7}
            currentTimeMs={currentTimeMs}
            dialogTop={1245}
            rightMargin={188}
            exactAudioMode={true}
          />
        </>
      )}
    </AbsoluteFill>
  );
};
