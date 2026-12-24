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

const { fontFamily: sansFont } = loadSans("normal", {
  weights: ["800"],
  subsets: ["latin"],
});

export const TOY_V7_FPS = 30;
// New narasi.mp3 = 83.487s (2505 frames) + short beat -> 2512 + ajakan.mp3 (2.51s) + hold -> 2608 frames (86.93s)
export const TOY_V7_OUTRO_START = 2512;
export const TOY_V7_FRAMES = 2608;

const smooth = (x: number) => {
  const u = Math.max(0, Math.min(1, x));
  return u * u * (3 - 2 * u);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpV3 = (
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

const springEase = (f: number, startFrame: number, damping = 12, stiffness = 135, mass = 0.85) =>
  spring({
    frame: Math.max(0, f - startFrame),
    fps: TOY_V7_FPS,
    config: { damping, stiffness, mass },
  });

const _lookTarget = new THREE.Vector3();
const _ikLeftWristW = new THREE.Vector3();
const _ikRightWristW = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _camForward = new THREE.Vector3();
const _worldUp = new THREE.Vector3(0, 1, 0);
const _audioLevelsV7 = audioLevelsV7Data as number[];
const _captionsV7 = captionsV7Data as WordTiming[];

// Vibrant ACES Color Grading presets (+15-25% saturation, crisp contrast, low fog/grey, thin vignette)
const GRADE_PAGI_V7: GradeParams = {
  ky: [0.0, 0.072, 0.228, 0.562, 0.818, 0.936, 1.0],
  sat: [1.26, 1.32, 1.24],
  tintS: [-0.012, 0.012],
  tintM: [-0.022, 0.022],
  tintH: [-0.026, 0.028],
  vig: [0.09, 0.54],
};

const GRADE_MANDI_V7: GradeParams = {
  ky: [0.0, 0.074, 0.232, 0.558, 0.818, 0.938, 1.0],
  sat: [1.22, 1.28, 1.22],
  tintS: [0.036, -0.014],
  tintM: [0.012, -0.004],
  tintH: [0.016, -0.006],
  vig: [0.08, 0.55],
};

const GRADE_SENJA_V7: GradeParams = {
  ky: [0.0, 0.070, 0.222, 0.544, 0.810, 0.934, 1.0],
  sat: [1.22, 1.26, 1.28],
  tintS: [-0.008, 0.020],
  tintM: [-0.032, 0.040],
  tintH: [-0.042, 0.048],
  vig: [0.13, 0.49],
};

const GRADE_JALAN_V7: GradeParams = {
  ky: [0.0, 0.072, 0.232, 0.562, 0.820, 0.938, 1.0],
  sat: [1.26, 1.32, 1.26],
  tintS: [0.008, 0.002],
  tintM: [-0.010, 0.012],
  tintH: [-0.016, 0.016],
  vig: [0.09, 0.54],
};

const GRADE_MALAM_V7: GradeParams = {
  ky: [0.0, 0.068, 0.220, 0.535, 0.800, 0.932, 1.0],
  sat: [1.20, 1.26, 1.24],
  tintS: [0.042, -0.014],
  tintM: [-0.012, 0.016],
  tintH: [-0.028, 0.030],
  vig: [0.15, 0.48],
};

// Synced precisely with new 83.49s narasi.mp3 word timings, pauses & laugh tags
const CIKO_V7_SEGMENTS: CikoSegment[] = [
  // Act 1: Teras + [pause 5320..6020] + "Gue OTW."
  {
    startMs: 60,
    endMs: 8250,
    cues: [
      { startMs: 60, endMs: 2800, pose: "santai" },
      { startMs: 2800, endMs: 5320, pose: "menunjuk" },
      { startMs: 5320, endMs: 6020, pose: "santai", listen: true }, // [pause]
      { startMs: 6020, endMs: 7980, pose: "sombong" },
      { startMs: 7980, endMs: 8250, pose: "santai", listen: true },
    ],
  },
  // Act 2 + 3: 80% Pie + Kamar Mandi + [chuckles 26640..27760]
  {
    startMs: 8450,
    endMs: 27650,
    cues: [
      { startMs: 8450, endMs: 11800, pose: "santai" },
      { startMs: 11800, endMs: 16360, pose: "menunjuk" },
      { startMs: 16360, endMs: 16700, pose: "santai", listen: true },
      { startMs: 16700, endMs: 18380, pose: "syok" },
      { startMs: 18380, endMs: 20140, pose: "santai" },
      { startMs: 20140, endMs: 24200, pose: "santai" },
      { startMs: 24200, endMs: 26640, pose: "menunjuk" },
      { startMs: 26640, endMs: 27650, pose: "ngakak" }, // [chuckles] hehe...
    ],
  },
  // Act 4 + 5 + 6: 15% + Kamar Tidur Senja + Gravitasi Kasur + [laughs 52040..53380]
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
      { startMs: 52040, endMs: 53380, pose: "ngakak" }, // [laughs] hahaha...
    ],
  },
  // Act 7 + 8: 5% + Motor Jalan Raya + [pause 65560..65940] + [giggles 69680..70840]
  {
    startMs: 53500,
    endMs: 70650,
    cues: [
      { startMs: 53500, endMs: 57500, pose: "menunjuk" },
      { startMs: 57500, endMs: 60120, pose: "sombong" },
      { startMs: 60120, endMs: 65560, pose: "santai" },
      { startMs: 65560, endMs: 65940, pose: "santai", listen: true }, // [pause]
      { startMs: 65940, endMs: 69680, pose: "sombong" },
      { startMs: 69680, endMs: 70650, pose: "ngakak" }, // [giggles] hehe...
    ],
  },
  // Act 9: Chat 10 menit + Sofa Malam + [pause] + Wardrobe + [laughs harder 81760..83490]
  {
    startMs: 70840,
    endMs: 83600,
    cues: [
      { startMs: 70840, endMs: 75340, pose: "menunjuk" },
      { startMs: 75340, endMs: 77220, pose: "santai" },
      { startMs: 77220, endMs: 77660, pose: "santai", listen: true }, // [pause]
      { startMs: 77660, endMs: 79340, pose: "santai" },
      { startMs: 79340, endMs: 79720, pose: "santai", listen: true }, // [pause]
      { startMs: 79720, endMs: 81760, pose: "menunjuk" },
      { startMs: 81760, endMs: 83600, pose: "ngakak" }, // [laughs harder] hahaha...
    ],
  },
];

const CIKO_V7_PUNCHLINES: CikoPunchline[] = [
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

export const TOY_V7_BOUNDARIES = [254, 498, 833, 975, 1602, 1722, 2125, 2265, 2388, TOY_V7_OUTRO_START] as const;

type MoodKind = "pagi" | "mandi" | "senja" | "jalan" | "malam";

interface V7State {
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
  if (f > 2125) return 15;
  const u = (f - 1722) / (2125 - 1722);
  const eased = u < 0.08 ? 0.5 * (u / 0.08) * u : u - 0.04 + 0.04 * (u / 0.92);
  return lerp(0, 14.8, Math.min(1, eased));
}

function stateAtFrameV7(f: number): V7State {
  // SCENE 1 (0..254 = 8.47s, 4 shots <= 3.67s): Hook "Gue OTW." di Teras + HP
  if (f < 110) {
    const t = smooth(f / 110);
    return {
      loc: "teras",
      pos: lerpV3([2.4, 2.25, 11.4], [0.85, 2.0, 10.1], t),
      look: lerpV3([-0.05, 1.9, -1.2], [-0.08, 1.82, -1.1], t),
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
      pos: lerpV3([-0.55, 1.72, 6.2], [-0.1, 1.65, 5.4], t),
      look: [0.15, 1.48, 0.45],
      fov: 46,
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
      pos: lerpV3([0, 1.46, 6.1], [0, 1.42, 5.85], t),
      look: [0, 1.18, 3.0],
      fov: 41,
      timeLabel: "08:15 WIB",
      locationLabel: "Chat WhatsApp • \"Gue OTW.\"",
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
      pos: [1.0, 1.85, 7.2],
      look: [0.3, 1.65, -0.5],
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

  // SCENE 2 (254..498 = 8.13s, 3 shots <= 3.70s): Grafik Pai 80% Kamar Mandi
  if (f < 365) {
    const t = smooth((f - 254) / 111);
    return {
      loc: "pie",
      pos: lerpV3([0.85, 1.76, 7.2], [0.15, 1.66, 6.5], t),
      look: [0.22, 1.22, 0.45],
      fov: 43,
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
      pos: lerpV3([-0.25, 1.62, 5.75], [-0.15, 1.58, 5.55], t),
      look: [-0.08, 1.32, 0.35],
      fov: 42,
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
      pos: lerpV3([0.65, 1.64, 6.1], [0.25, 1.66, 6.4], t),
      look: [0.22, 1.22, 0.45],
      fov: 43,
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

  // SCENE 3 (498..833 = 11.17s, 4 shots <= 3.50s): Kamar Mandi
  // 498..602: Pegang & scroll HP ("Boro-boro naik motor...")
  // 602..674: Push-in ngetik OTW ("Biasanya mereka ngetik OTW")
  // 674..728: Dolly halus ke ember penuh, keran tetes & riak ("sambil nunggu air ember penuh,")
  // 728..833: Dolly kembali ke Raka konser solo + [chuckles] hehe (799..833)
  if (f < 602) {
    const t = smooth((f - 498) / 104);
    return {
      loc: "bathroom",
      pos: lerpV3([0.28, 1.54, 3.85], [0.02, 1.52, 3.74], t),
      look: [0.0, 0.98, -0.55],
      fov: 49,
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
      pos: lerpV3([0.02, 1.52, 3.74], [-0.14, 1.48, 3.4], t),
      look: [0.0, 0.98, -0.55],
      fov: lerp(49, 45, t),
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
    const tToBucket = smooth((f - 674) / 18); // 0.60s dolly
    return {
      loc: "bathroom",
      pos: lerpV3([-0.14, 1.48, 3.4], [-0.32, 1.24, 0.04], tToBucket),
      look: lerpV3([0.0, 0.98, -0.55], [-0.68, 0.62, -1.63], tToBucket),
      fov: lerp(45, 42, tToBucket),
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
      pos: lerpV3([-0.32, 1.24, 0.04], [-0.34, 1.22, -0.06], tZoom),
      look: lerpV3([-0.68, 0.62, -1.63], [-0.68, 0.6, -1.63], tZoom),
      fov: lerp(42, 40, tZoom),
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
    const tBack = smooth((f - 728) / 20); // 0.67s dolly back
    return {
      loc: "bathroom",
      pos: lerpV3([-0.34, 1.22, -0.06], [-0.06, 1.54, 3.84], tBack),
      look: lerpV3([-0.68, 0.6, -1.63], [0.0, 0.96, -0.65], smooth(Math.min(1, tBack * 1.2))),
      fov: lerp(40, 49, tBack),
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
    const chuckleHop = f >= 799 ? Math.abs(Math.sin((f - 799) * 0.55)) * 0.04 : 0;
    return {
      loc: "bathroom",
      pos: lerpV3([-0.06, 1.54, 3.84], [-0.22, 1.52 + chuckleHop, 3.74], t),
      look: [0.0, 0.96, -0.65],
      fov: 49,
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

  // SCENE 4 (833..975 = 4.73s, 2 shots): 15% Bangun Tidur
  if (f < 905) {
    const t = smooth((f - 833) / 72);
    return {
      loc: "pie",
      pos: lerpV3([0.45, 1.68, 6.7], [0.05, 1.62, 6.2], t),
      look: [0.22, 1.22, 0.45],
      fov: 43,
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
      pos: lerpV3([-0.3, 1.58, 5.9], [0.1, 1.64, 6.35], t),
      look: [0.22, 1.22, 0.45],
      fov: 43,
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

  // SCENE 5 (975..1342 = 12.23s, 4 shots <= 3.47s): Kamar Tidur -> Senja -> Refleks OTW
  const senjaMix = smooth((f - 1030) / 100);
  if (f < 1076) {
    const t = smooth((f - 975) / 101);
    return {
      loc: "bedroom",
      pos: lerpV3([1.35, 1.98, 2.08], [0.95, 1.86, 2.48], t),
      look: [-0.65, 0.88, -0.88],
      fov: 47,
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
      pos: lerpV3([0.95, 1.86, 2.48], [0.6, 1.56, 3.72], t),
      look: lerpV3([-0.65, 0.88, -0.88], [-0.46, 1.06, -0.85], t),
      fov: 49,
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
      pos: lerpV3([0.6, 1.56, 3.72], [-0.05, 1.52, 3.92], smooth(Math.min(1, t * 1.25))),
      look: lerpV3([-0.46, 1.06, -0.85], [-0.54, 0.9, -0.45], smooth(Math.min(1, t * 1.25))),
      fov: 49,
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
      pos: lerpV3([-0.05, 1.52, 3.92], [0.12, 1.56, 3.96], t),
      look: [-0.54, 0.92, -0.25],
      fov: 49,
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

  // SCENE 6 (1342..1602 = 8.67s, 3 shots <= 3.53s): Gravitasi Kasur + [laughs] hahaha
  if (f < 1448) {
    const t = smooth((f - 1342) / 106);
    return {
      loc: "bedroom",
      pos: lerpV3([0.15, 1.56, 3.96], [-0.1, 1.5, 3.85], t),
      look: [-0.52, 0.9, -0.15],
      fov: 49,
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
      pos: lerpV3([0.05, 1.52, 3.35], [-0.08, 1.48, 3.55], t),
      look: [-0.55, 0.94, 0.15],
      fov: 47,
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
      pos: lerpV3([-0.08, 1.48, 3.85], [0.95, 1.88 + laughCam, 2.55], t),
      look: [-0.52, 0.86, -0.8],
      fov: 48,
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

  // SCENE 7a (1602..1722 = 4.00s, 2 shots): 5% di Jalan
  if (f < 1662) {
    const t = smooth((f - 1602) / 60);
    return {
      loc: "pie",
      pos: lerpV3([0.4, 1.68, 6.8], [0.1, 1.62, 6.2], t),
      look: [0.22, 1.22, 0.45],
      fov: 43,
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
      pos: lerpV3([-0.25, 1.52, 5.8], [0.05, 1.62, 6.1], t),
      look: [0.22, 1.25, 0.45],
      fov: 43,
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

  // SCENE 7b + 8 (1722..2125 = 13.43s, 4 shots <= 3.90s): Naik Motor di Jalan Raya + Museum + [pause] + [giggles]
  const rideX = getRideX(f);
  if (f < 1828) {
    const t = smooth((f - 1722) / 106);
    return {
      loc: "road",
      pos: [rideX + lerp(2.5, 1.9, t), lerp(2.2, 2.1, t), lerp(7.2, 7.0, t)],
      look: [rideX - 0.1, 1.55, -1.6],
      fov: 49,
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
      pos: [rideX + lerp(-1.2, 1.4, t), 1.68, lerp(6.1, 6.5, t)],
      look: [rideX + 0.1, 1.38, -1.2],
      fov: 48,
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
      pos: [rideX + lerp(1.1, 0.2, t), lerp(2.2, 2.38, t), lerp(7.7, 8.5, t)],
      look: [rideX - 0.05, 1.75, -1.5],
      fov: lerp(49, 50, t),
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
    const giggleBounce = f >= 2090 ? Math.abs(Math.sin((f - 2090) * 0.65)) * 0.05 : 0;
    return {
      loc: "road",
      pos: [rideX + lerp(0.2, -0.45, t), 2.38 + giggleBounce, lerp(8.5, 8.85, t)],
      look: [rideX - 0.05, 1.75, -1.5],
      fov: 50,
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

  // SCENE 9a (2125..2265 = 4.67s, 2 shots): Close-up HP "OTW 10 Menit"
  if (f < 2195) {
    const t = smooth((f - 2125) / 70);
    return {
      loc: "phone9",
      pos: lerpV3([0, 1.44, 3.05], [0, 1.4, 2.85], t),
      look: [0, 1.18, 0],
      fov: 41,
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
      pos: lerpV3([0.24, 1.42, 2.75], [-0.15, 1.38, 2.82], t),
      look: [0, 1.18, 0],
      fov: 41,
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

  // SCENE 9b (2265..2388 = 4.10s, 2 shots): Malam Tidur di Sofa + [pause]
  if (f < 2325) {
    const t = smooth((f - 2265) / 60);
    return {
      loc: "sofa",
      pos: lerpV3([-0.3, 1.68, 4.15], [0.05, 1.62, 3.9], t),
      look: [-0.05, 0.65, -0.8],
      fov: 43,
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
      pos: lerpV3([0.14, 1.56, 3.3], [0.22, 1.54, 3.15], t),
      look: [-0.05, 0.62, -0.85],
      fov: 42,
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

  // SCENE 9c (2388..2512 = 4.13s, 2 shots): Malam Lemari + [laughs harder] hahaha
  if (f < 2452) {
    const t = smooth((f - 2388) / 64);
    return {
      loc: "wardrobe",
      pos: lerpV3([0.32, 1.48, 3.9], [0.0, 1.46, 3.65], t),
      look: [-0.25, 0.85, -0.4],
      fov: 43,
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
  if (f < TOY_V7_OUTRO_START) {
    const t = smooth((f - 2452) / 60);
    const hardLaughShake = f >= 2453 ? Math.sin((f - 2453) * 0.9) * 0.05 : 0;
    return {
      loc: "wardrobe",
      pos: lerpV3([-0.12, 1.44 + hardLaughShake, 3.25], [-0.22, 1.42 + hardLaughShake, 3.15], t),
      look: [-0.25, 0.88, -0.4],
      fov: 42,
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

  // SCENE 10 (2512..2608 = 3.20s, 1 shot): Penutup public/ajakan.mp3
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

function computeV7CharacterPoses(
  f: number,
  st: V7State
): { rakaVisible: boolean; dimasVisible: boolean; rakaScale: number; dimasScale: number; raka: ToyPose; dimas: ToyPose } {
  const blinkR = f % 68 >= 64;
  const blinkD = (f + 29) % 74 >= 70;
  const breath = f * 0.14;
  const idleSway = Math.sin(f * 0.08) * 0.03;

  const baseR: ToyPose = {
    position: [0, 0, 0],
    yaw: 0,
    headYaw: 0,
    headPitch: 0,
    headRoll: 0,
    torsoRoll: 0,
    walkPhase: 0,
    walkAmount: 0,
    pointRight: 0,
    pointPitch: 0.16,
    pointYaw: -0.55,
    leftArmPose: "idle",
    expression: "happy",
    isSpeaking: false,
    mouthOpen: 0,
    blink: blinkR,
    breathPhase: breath,
    contactShadowOpacity: 0.72,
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
      // Pause anticipation beat right around 160..176 before phone pop-in!
      const inPause = f >= 160 && f < 176;
      const showChars = f < 176 || f >= 238;
      return {
        rakaVisible: showChars,
        dimasVisible: showChars,
        rakaScale: 0.85,
        dimasScale: 0.85,
        raka: {
          ...baseR,
          position: [lerp(-0.2, -0.55, walkT) / 0.85, (0.135 - walkAntic * 0.018) / 0.85, lerp(-0.35, 0.55, walkT) / 0.85],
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
          position: [0.92 / 0.85, 0.135 / 0.85, 0.95 / 0.85],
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
      const startF = isScene2 ? 254 : f < 975 ? 833 : 1602;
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
            position: [1.02 / 0.85, 0.11 / 0.85, 0.75 / 0.85],
            yaw: -0.45,
            torsoPitch: spr * 0.08,
            torsoRoll: Math.sin(f * 0.09) * 0.03,
            headYaw: Math.sin(f * 0.07) * 0.22 * headSpr,
            headRoll: -Math.sin(f * 0.07) * 0.04,
            pointRight: 0.85 * spr,
            pointYaw: 0.42,
            leftArmPose: "hip",
            expression: "smirk",
          },
        };
      }
      return {
        rakaVisible: true,
        dimasVisible: false,
        rakaScale: 0.85,
        dimasScale: 0.85,
        raka: {
          ...baseR,
          position: [1.0 / 0.85, 0.11 / 0.85, 0.75 / 0.85],
          yaw: -0.45,
          torsoPitch: spr * 0.08,
          torsoRoll: Math.sin(f * 0.09) * 0.03,
          headYaw: Math.sin(f * 0.07) * 0.22 * headSpr,
          headRoll: -Math.sin(f * 0.07) * 0.04,
          pointRight: 0.85 * spr,
          pointYaw: 0.42,
          leftArmPose: "hip",
          expression: f < 975 ? "shocked" : "happy",
        },
        dimas: baseD,
      };
    }

    case "bathroom": {
      if (f < 726) {
        return {
          rakaVisible: true,
          dimasVisible: false,
          rakaScale: 0.85,
          dimasScale: 0.85,
          raka: {
            ...baseR,
            position: [0.04 / 0.85, 0.082 / 0.85, -0.3 / 0.85],
            yaw: 0.08,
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
      const isChuckle = f >= 799; // [chuckles] hehe (26.64..27.76s)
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
          position: [lerp(0.04, 0.02, stepT) / 0.85, (0.082 - kneeBounce * 0.025) / 0.85, -0.3 / 0.85],
          yaw: 0.08 + sing * 0.16 * stepT,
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
      if (f < 1072) {
        const wakeEyes = smooth((f - 1020) / 38);
        return {
          rakaVisible: true,
          dimasVisible: false,
          rakaScale: 1.0,
          dimasScale: 0.85,
          raka: {
            ...baseR,
            position: [-0.85, 0.65, -0.06],
            bodyPitch: -1.46,
            headPitch: lerp(0.18, 0.3, wakeEyes),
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
            position: [-0.85, lerp(0.65, 0.08, tSit), lerp(-0.06, -0.68, tSit)],
            bodyPitch: lerp(-1.46, 0, tSit),
            torsoPitch: antic * 0.12 + Math.sin(Math.min(1, tSit) * Math.PI) * 0.22,
            torsoRoll: Math.sin(tSit * Math.PI) * 0.05,
            hipPitch: lerp(0, -1.48, tSit),
            kneeBend: lerp(0.04, 0.08, tSit),
            yaw: lerp(0, 0.28, tSit),
            headPitch: lerp(0.28, -0.06, headLagSit),
            headYaw: lerp(0.12, -0.4, smooth(Math.max(0, (f - 1105) / 40))),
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
            position: [-0.85, lerp(0.08, -0.042, tDrop), lerp(-0.68, 0.28, tDrop)],
            yaw: lerp(0.28, 0.12, tDrop),
            sitAmount: 1,
            legSpread: 0.14,
            hipPitch: lerp(-1.48, -1.15, tDrop),
            kneeBend: lerp(0.08, 1.15, tDrop),
            torsoPitch: 0.09,
            torsoRoll: idleSway * 0.6,
            headPitch: 0.1,
            headYaw: headLag,
            headRoll: -headLag * 0.1,
            leftArmPose: f >= 1180 ? "phone" : "idle",
            showPhone: f >= 1180,
            expression: f >= 1190 ? "neutral" : "shocked",
            eyeOpenFactor: f >= 1190 ? (f % 48 >= 40 ? 0.15 : 0.84) : 1.0,
            contactShadowOpacity: Math.min(1, tDrop) * 0.78,
            contactShadowLocalY: 0.172,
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
            position: [-0.85, lerp(-0.042, 0.107, tStand), lerp(0.28, 0.65, tStand)],
            yaw: lerp(0.12, 0.06, tStand),
            sitAmount: Math.max(0, 1 - tStand),
            hipPitch: lerp(-1.15, 0, tStand),
            kneeBend: lerp(1.15, 0.08, tStand),
            torsoPitch: antic * 0.28 + Math.sin(Math.min(1, tStand) * Math.PI) * 0.22,
            torsoRoll: idleSway * 0.6,
            headPitch: 0.08 + Math.sin(Math.min(1, tStand) * Math.PI) * 0.08,
            headYaw: headLagStand,
            headRoll: -headLagStand * 0.1,
            leftArmPose: "idle",
            expression: "neutral",
            eyeOpenFactor: f % 45 >= 35 ? 0.15 : 0.82,
            contactShadowOpacity: 0.78,
            contactShadowLocalY: lerp(0.172, 0.024, Math.min(1, tStand)),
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
            position: [-0.85, 0.107 - antic * 0.018, lerp(0.65, 1.05, walkT)],
            yaw: 0.08,
            torsoPitch: antic * 0.1 + walkAmt * 0.12,
            torsoRoll: Math.sin(f * 0.25) * 0.04 * walkAmt + idleSway,
            kneeBend: antic * 0.22,
            headYaw: headLook,
            headRoll: -headLook * 0.12,
            walkPhase: f * 0.25,
            walkAmount: walkAmt,
            leftArmPose: "hip",
            expression: "neutral",
            contactShadowOpacity: 0.78,
            contactShadowLocalY: 0.024,
          },
          dimas: baseD,
        };
      }
      // Pulled back onto bed + [laughs] hahaha shake at 1561..1601!
      const pT = smooth(Math.min(1, (f - pullStart) / 28));
      const bounce =
        f > pullStart + 28
          ? Math.sin((f - pullStart - 28) * 0.36) * Math.exp(-(f - pullStart - 28) * 0.1) * 0.08
          : 0;
      const bedLaugh = f >= 1561 ? Math.sin((f - 1561) * 0.85) * 0.06 : 0;
      const headLagPull = Math.min(1, Math.max(0, (f - (pullStart + 4)) / 28));
      return {
        rakaVisible: true,
        dimasVisible: false,
        rakaScale: 1.0,
        dimasScale: 0.85,
        raka: {
          ...baseR,
          position: [-0.85, lerp(0.107, 0.65, pT) + Math.abs(bedLaugh) * 0.25, lerp(1.05, -0.06, pT)],
          bodyPitch: lerp(0, -1.46, pT) + bounce + bedLaugh * 0.4,
          yaw: lerp(0.08, 0, pT),
          headPitch: lerp(0.08, 0.22, headLagPull) + bounce * 1.4,
          leftArmPose: "wave",
          expression: f >= 1561 ? "happy" : "shocked",
          contactShadowOpacity: (1 - pT) * 0.78,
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
      return {
        rakaVisible: true,
        dimasVisible: false,
        rakaScale: 0.85,
        dimasScale: 0.85,
        raka: {
          ...baseR,
          position: [0.68 / 0.85, 0.58 / 0.85, -0.9 / 0.85],
          yaw: 0,
          bodyPitch: -0.22,
          bodyRoll: Math.PI / 2,
          expression: "sleeping",
          blink: true,
          contactShadowOpacity: 0,
        },
        dimas: baseD,
      };

    case "wardrobe": {
      const shirtSpr = Math.sin((f - 2388) * 0.12);
      const shirtHeadLag = Math.sin(Math.max(0, f - 2393) * 0.12);
      const hardLaugh = f >= 2453; // [laughs harder] hahaha... (81.76..83.49s)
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
          torsoPitch: 0.06 + laughVib * 0.06,
          torsoRoll: shirtSpr * 0.04 + laughTilt * 0.08,
          kneeBend: 0.08 + laughVib * 0.14,
          headYaw: shirtHeadLag * 0.42,
          headRoll: -shirtHeadLag * 0.05 + laughTilt * 0.07,
          leftArmPose: "hold",
          showShirt: true,
          pointRight: hardLaugh ? 0.15 : 0.55,
          pointYaw: -0.35,
          pointPitch: 0.3,
          expression: hardLaugh ? "happy" : "neutral",
          contactShadowOpacity: 0.72,
          contactShadowLocalY: 0.024,
        },
      };
    }
  }
}

const PostChainV7: React.FC<{
  gradeRef: React.MutableRefObject<GradeEffect | null>;
}> = React.memo(({ gradeRef }) => {
  const fx = useMemo(() => {
    const grade = new GradeEffect(GRADE_PAGI_V7, 1);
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
PostChainV7.displayName = "PostChainV7";

const ToyV7Driver: React.FC<{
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
    const st = stateAtFrameV7(f);
    const cam = camera as THREE.PerspectiveCamera;

    let whipLateral = 0;
    for (const T of TOY_V7_BOUNDARIES) {
      if (f >= T - 6 && f < T) {
        whipLateral = smooth((f - (T - 6)) / 6) * 3.8;
        break;
      }
      if (f >= T && f <= T + 5) {
        whipLateral = (1 - smooth((f - T) / 5)) * -3.8;
        break;
      }
    }

    cam.position.set(st.pos[0], st.pos[1], st.pos[2]);
    _lookTarget.set(st.look[0], st.look[1], st.look[2]);
    if (whipLateral !== 0) {
      _camForward.copy(_lookTarget).sub(cam.position).normalize();
      _camRight.crossVectors(_camForward, _worldUp).normalize();
      cam.position.addScaledVector(_camRight, whipLateral);
      _lookTarget.addScaledVector(_camRight, whipLateral);
    }
    if (cam.fov !== st.fov) {
      cam.fov = st.fov;
      cam.updateProjectionMatrix();
    }
    cam.lookAt(_lookTarget);

    // Rich clean tone uniforms (reduced grey fog/shade washout, lifted albedo saturation 1.24!)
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

    // Distinct mood-calibrated ACES Color Grading presets (Pagi, Kamar Mandi, Senja, Jalan Raya, Malam)
    if (gradeRef.current) {
      if (st.mood === "malam") {
        gradeRef.current.set(GRADE_MALAM_V7);
      } else if (st.mood === "mandi") {
        gradeRef.current.set(GRADE_MANDI_V7);
      } else if (st.mood === "jalan") {
        gradeRef.current.set(GRADE_JALAN_V7);
      } else if (st.senjaBlend > 0) {
        gradeRef.current.set(GRADE_PAGI_V7, GRADE_SENJA_V7, st.senjaBlend);
      } else {
        gradeRef.current.set(GRADE_PAGI_V7);
      }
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

    const res = computeV7CharacterPoses(f, st);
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
        phone1Ref.current.position.set(0, 1.44, 3.0);
        phone1Ref.current.rotation.set(-0.04, 0, 0);
      }
    }
    if (phone9Ref.current) {
      phone9Ref.current.visible = st.loc === "phone9";
      if (st.loc === "phone9") {
        phone9Ref.current.position.set(0, 1.4, 0);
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
        pieRef.current.position.set(-0.22, 1.52, 0.35);
        pieRef.current.scale.setScalar(0.62 * popScale);
        pieRef.current.rotation.y = Math.sin(f * 0.04) * 0.14;
        if (slice80Ref.current) slice80Ref.current.position.y = s2 ? 0.18 : 0;
        if (slice15Ref.current) slice15Ref.current.position.y = s4 ? 0.22 : 0;
        if (slice5Ref.current) slice5Ref.current.position.y = !s2 && !s4 ? 0.26 : 0;
        if (pieLabelRef.current) {
          pieLabelRef.current.material = s2 ? pieMats.m80 : s4 ? pieMats.m15 : pieMats.m5;
        }
      }
    }

    if (st.loc === "bathroom") {
      const fillT = smooth((f - 498) / 230);
      const poolCenterY = lerp(0.36, 0.4, fillT);
      const poolTopY = poolCenterY + 0.03;
      if (waterPoolRef.current) {
        waterPoolRef.current.position.y = poolCenterY;
      }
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
      if (restGayungRef.current) {
        restGayungRef.current.visible = f < 730;
      }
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
        museumRef.current.scale.setScalar(1.06 * springEase(f, 1980, 12, 160, 0.85));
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

const ToyV7WipeCurtain: React.FC<{ frame: number }> = ({ frame }) => {
  for (const T of TOY_V7_BOUNDARIES) {
    if (frame >= T - 6 && frame <= T + 5) {
      const u = (frame - (T - 6)) / 11;
      const translateX = lerp(1420, -1820, smooth(u));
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

const ClosingOutroCtaV7: React.FC<{ frame: number }> = ({ frame }) => {
  const localF = frame - TOY_V7_OUTRO_START;
  const pop = spring({ frame: localF, fps: TOY_V7_FPS, config: { damping: 12, stiffness: 200, mass: 0.75 } });
  const bob = Math.sin(localF * 0.14) * 8;
  const cardOp = interpolate(localF, [4, 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill
      style={{
        background: "radial-gradient(circle at 50% 42%, #FFFDF5 0%, #FEF3C7 48%, #DBEAFE 100%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 340,
          left: 220,
          width: 640,
          height: 640,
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
          top: 1030,
          left: 68,
          right: 155,
          opacity: cardOp,
          transform: `scale(${(0.92 + 0.08 * pop).toFixed(3)})`,
          backgroundColor: "#FFFBEB",
          border: "5px solid #18181B",
          borderRadius: 34,
          padding: "28px 34px",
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
        <div style={{ fontSize: 48, fontWeight: 800, lineHeight: 1.24, color: "#18181B" }}>
          Tag temen kamu yang suka gini juga!
        </div>
      </div>
    </AbsoluteFill>
  );
};

const SFX_EVENTS_V7: Array<{ from: number; dur: number; file: string; vol: number }> = [
  { from: 178, dur: 22, file: "sfx/ting_notif.wav", vol: 0.28 },
  { from: 250, dur: 20, file: "sfx/whoosh.mp3", vol: 0.2 },
  { from: 365, dur: 18, file: "sfx/pop.mp3", vol: 0.28 },
  { from: 494, dur: 20, file: "sfx/whoosh.mp3", vol: 0.2 },
  { from: 540, dur: 48, file: "sfx/water_drip.wav", vol: 0.26 },
  { from: 680, dur: 48, file: "sfx/water_drip.wav", vol: 0.24 },
  { from: 829, dur: 20, file: "sfx/whoosh.mp3", vol: 0.2 },
  { from: 855, dur: 18, file: "sfx/pop.mp3", vol: 0.26 },
  { from: 1072, dur: 34, file: "sfx/alarm_beep.wav", vol: 0.26 },
  { from: 1205, dur: 16, file: "sfx/click.mp3", vol: 0.28 },
  { from: 1525, dur: 24, file: "sfx/boing.wav", vol: 0.28 },
  { from: 1625, dur: 30, file: "sfx/chime.mp3", vol: 0.26 },
  { from: 1718, dur: 20, file: "sfx/whoosh.mp3", vol: 0.2 },
  { from: 1982, dur: 30, file: "sfx/chime.mp3", vol: 0.26 },
  { from: 2261, dur: 18, file: "sfx/record_scratch.wav", vol: 0.25 },
  { from: 2392, dur: 18, file: "sfx/pop.mp3", vol: 0.24 },
  { from: 2512, dur: 24, file: "sfx/pop.mp3", vol: 0.26 },
];

export const OtwToyFullV7: React.FC<{ previewMode?: boolean }> = ({ previewMode }) => {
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

  const currentTimeMs = (frame / TOY_V7_FPS) * 1000;
  const st = stateAtFrameV7(frame);
  const isOutro = st.loc === "outro";
  const isEnclosedInterior = st.loc === "bedroom" || st.loc === "bathroom" || st.loc === "sofa" || st.loc === "wardrobe";
  const isNight = st.mood === "malam";
  const cikoActive = !isOutro && CIKO_V7_SEGMENTS.some((s) => currentTimeMs >= s.startMs && currentTimeMs < s.endMs);

  return (
    <AbsoluteFill style={{ backgroundColor: isNight ? "#0f172a" : isEnclosedInterior ? "#1e293b" : "#b8d0ec" }}>
      <Sequence from={0} durationInFrames={2508}>
        <Audio src={staticFile("narasi.mp3")} />
      </Sequence>

      <Sequence from={2516} durationInFrames={85}>
        <Audio src={staticFile("ajakan.mp3")} />
      </Sequence>

      {SFX_EVENTS_V7.map((ev, i) => (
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
                ? lerp(0.36, 0.30, st.senjaBlend)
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
          />
          <MuseumFrameV2 frameRef={museumRef} />

          <group ref={rakaGroupRef}>
            <ToyCharacter ref={rakaRef} shirtColor="#2563EB" pantsColor="#1F2937" capColor="#F3E5AB" />
          </group>
          <group ref={dimasGroupRef}>
            <ToyCharacter ref={dimasRef} shirtColor="#D94B0B" pantsColor="#334155" hairColor="#1C1917" helmetColor="#FACC15" glasses />
          </group>

          <PostChainV7 gradeRef={gradeRef} />

          <ToyV7Driver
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

      {isOutro && <ClosingOutroCtaV7 frame={frame} />}

      <ToyV7WipeCurtain frame={frame} />

      {/* Ciko & Captions sit in DOM outside ThreeCanvas so ACES & color grading NEVER affect them */}
      {!isOutro && (
        <>
          <CikoOverlay
            segments={CIKO_V7_SEGMENTS}
            currentTimeMs={currentTimeMs}
            audioLevels={_audioLevelsV7}
            topPx={1200}
            words={_captionsV7}
            punchlines={CIKO_V7_PUNCHLINES}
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
            dialogTop={1482}
            exactAudioMode={true}
          />
        </>
      )}
    </AbsoluteFill>
  );
};
