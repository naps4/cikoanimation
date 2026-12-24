import React, { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useRemotionEnvironment } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { GradeEffect, GradeParams } from "./post/grade";
import { getSkyMat } from "./IndonesianScene";
import { BedroomV4Set } from "./OtwToyFullV4Sets";
import { SkyBackdropV3, TOY_FULL_V3_ASSETS, TOY_FULL_V3_TEXS } from "./OtwToyFullV3Sets";
import {
  CafeSet,
  EP2_CHAIR_SIT_WORLD_Y,
  EP2_STAND_WORLD_Y,
  Ep2Overlays,
  NongkrongSet,
} from "./Ep2Sets";
import { ToyCharacter, ToyCharacterHandle, ToyPose } from "./ToyCharacter";
import { OtwHud, WordTiming } from "./OtwHud";
import { CikoOverlay, CikoPunchline, CikoSegment } from "./CikoOverlay";
import { LoadedAssetRecord, useAssetBundle, useTextureBundle } from "./assetLoader";
import { LIGHTS } from "./post/lights";
import { TONE } from "./post/shade";

import ep2CaptionsData from "../../../../project/audio/ep2_captions.json";
import ep2AudioLevelsData from "../../../../project/audio/ep2_audio_levels.json";

export const EP2_FPS = 30;
// narasi2.mp3 = 54.126s -> 1624 frames @ 30fps, loops seamlessly Frame 1623 -> Frame 0
export const EP2_FRAMES = 1624;

// Surface-calculated Bedroom Y heights (consistent with general Ep1 polish)
const BED_MATTRESS_TOP_Y = 0.11 + 0.26 * 1.12; // 0.4012m
const BED_SIT_ROOT_Y = BED_MATTRESS_TOP_Y + 0.024 - 0.395; // +0.030m

// Backsound2: 281.42s (> 54.13s video -> continuous 1-pass), 12-15% volume, speech-ducked + pre-punchline dip
export const EP2_BGM_DURATION_SEC = 281.417;
const BGM_VOL_SPEECH = 0.125;
const BGM_VOL_PAUSE = 0.15;
const FADE_IN_FRAMES = 24;

const EP2_PRE_DIPS_MS: Array<[number, number, number]> = [
  [3700, 4000, 4220], // before "tapi mantra hilang ingatan"
  [13700, 13960, 14160], // before "mukanya melas banget"
  [20350, 20650, 20900], // before "meteran amnesia 100%"
  [26000, 26550, 26920], // before "centang satu"
  [33300, 33650, 33950], // before "minum kopi mahal di kafe!"
  [38200, 38450, 38700], // before "malah dia yang lebih galak"
  [45700, 46000, 46300], // before "ngemis duit sendiri"
];

const _captions = ep2CaptionsData as WordTiming[];
const _levels = ep2AudioLevelsData as number[];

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

function rawAtSec(t: number): number {
  if (t < 0) return 0;
  const idx = t * 60;
  const i0 = Math.floor(idx);
  if (i0 >= _levels.length) return 0;
  const i1 = Math.min(_levels.length - 1, i0 + 1);
  return lerp(_levels[i0], _levels[i1], idx - i0);
}

function preDipAtMs(ms: number): number {
  let mult = 1;
  for (let i = 0; i < EP2_PRE_DIPS_MS.length; i++) {
    const [s, mid, e] = EP2_PRE_DIPS_MS[i];
    if (ms >= s && ms <= e) {
      const d = ms <= mid ? smooth((ms - s) / (mid - s)) : 1 - smooth((ms - mid) / (e - mid));
      const m = 1 - 0.45 * d;
      if (m < mult) mult = m;
    }
  }
  return mult;
}

function buildEp2BgmCurve(): Float32Array {
  const curve = new Float32Array(EP2_FRAMES);
  const raw = new Float32Array(EP2_FRAMES);
  for (let f = 0; f < EP2_FRAMES; f++) {
    const tc = f / EP2_FPS;
    let pk = 0;
    for (let dt = -0.04; dt <= 0.081; dt += 0.02) {
      const v = rawAtSec(tc + dt);
      if (v > pk) pk = v;
    }
    raw[f] = clamp01((pk - 0.055) / 0.11);
  }
  let env = raw[0];
  for (let f = 0; f < EP2_FRAMES; f++) {
    const tgt = raw[f];
    env += (tgt - env) * (tgt > env ? 0.4 : 0.15);
    const ducked = lerp(BGM_VOL_PAUSE, BGM_VOL_SPEECH, env);
    const dip = preDipAtMs((f / EP2_FPS) * 1000);
    const fadeIn = f < FADE_IN_FRAMES ? smooth(f / FADE_IN_FRAMES) : 1;
    // Soft 6-frame loop edge blend so frame 1623 -> 0 clicks cleanly
    const loopTail = f >= EP2_FRAMES - 6 ? lerp(1, 0.85, (f - (EP2_FRAMES - 6)) / 6) : 1;
    curve[f] = ducked * dip * fadeIn * loopTail;
  }
  return curve;
}

export const EP2_BGM_CURVE = buildEp2BgmCurve();
const ep2BgmVolume = (f: number) => EP2_BGM_CURVE[Math.max(0, Math.min(EP2_FRAMES - 1, Math.round(f)))];

const _lookTarget = new THREE.Vector3();
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);

const GRADE_WARM_DAY: GradeParams = {
  ky: [0.0, 0.072, 0.228, 0.562, 0.818, 0.936, 1.0],
  sat: [1.26, 1.32, 1.24],
  tintS: [-0.012, 0.012],
  tintM: [-0.02, 0.02],
  tintH: [-0.024, 0.026],
  vig: [0.09, 0.54],
};

const GRADE_ROOM_COOL: GradeParams = {
  ky: [0.0, 0.072, 0.23, 0.556, 0.816, 0.936, 1.0],
  sat: [1.22, 1.28, 1.22],
  tintS: [0.024, -0.008],
  tintM: [0.006, 0.0],
  tintH: [0.008, -0.002],
  vig: [0.1, 0.54],
};

const GRADE_CAFE_COZY: GradeParams = {
  ky: [0.0, 0.07, 0.224, 0.552, 0.814, 0.934, 1.0],
  sat: [1.24, 1.3, 1.26],
  tintS: [-0.008, 0.014],
  tintM: [-0.024, 0.026],
  tintH: [-0.03, 0.034],
  vig: [0.11, 0.52],
};

// Strictly matched to user script POSE markers & Whisper timestamps
const CIKO_EP2_SEGMENTS: CikoSegment[] = [
  // Scene 1: 0..6.00s -> POSE: sombong
  { startMs: 0, endMs: 6000, cues: [{ startMs: 0, endMs: 6000, pose: "sombong" }] },
  // Scene 2: 6.00..11.93s -> POSE: tenang mulut buka (santai lip-synced to words!)
  { startMs: 6000, endMs: 11933, cues: [{ startMs: 6000, endMs: 11933, pose: "santai" }] },
  // Scene 3: 11.93..17.53s -> POSE: ketawa ngakak
  { startMs: 11933, endMs: 17533, cues: [{ startMs: 11933, endMs: 17533, pose: "ngakak" }] },
  // Scene 4: 17.53..24.17s -> POSE: nunjuk
  { startMs: 17533, endMs: 24167, cues: [{ startMs: 17533, endMs: 24167, pose: "menunjuk" }] },
  // Scene 5: 24.17..29.70s -> POSE: minum kopi (transparent ngopi.png!)
  { startMs: 24167, endMs: 29700, cues: [{ startMs: 24167, endMs: 29700, pose: "ngopi" }] },
  // Scene 6: 29.70..35.20s -> POSE: kaget (syok)
  { startMs: 29700, endMs: 35200, cues: [{ startMs: 29700, endMs: 35200, pose: "syok" }] },
  // Scene 7: 35.20..41.35s -> POSE: tenang mulut buka (santai lip-synced)
  { startMs: 35200, endMs: 41350, cues: [{ startMs: 35200, endMs: 41350, pose: "santai" }] },
  // Scene 8: 41.35..49.45s -> POSE: ketawa ngakak
  { startMs: 41350, endMs: 49450, cues: [{ startMs: 41350, endMs: 49450, pose: "ngakak" }] },
  // Scene 9: 49.45..54.13s -> POSE: nunjuk (continuous center zoom linking back into Frame 0!)
  { startMs: 49450, endMs: 54130, cues: [{ startMs: 49450, endMs: 54130, pose: "menunjuk" }] },
];

const CIKO_EP2_PUNCHLINES: CikoPunchline[] = [
  { startMs: 4120, endMs: 5760, effect: "bang", zoom: 1.12 },
  { startMs: 14060, endMs: 17120, effect: "star", zoom: 1.12 },
  { startMs: 22180, endMs: 24180, effect: "bang", zoom: 1.14 },
  { startMs: 32640, endMs: 34980, effect: "sweat", zoom: 1.14 },
  { startMs: 38500, endMs: 41140, effect: "bang", zoom: 1.14 },
  { startMs: 46100, endMs: 49160, effect: "sweat", zoom: 1.14 },
];

export const EP2_BOUNDARIES = [180, 358, 526, 725, 891, 1056, 1240, 1484] as const;

type Ep2Loc = "nongkrong" | "kamar" | "kafe" | "hero_ciko";

interface Ep2State {
  loc: Ep2Loc;
  pos: [number, number, number];
  look: [number, number, number];
  fov: number;
  chipLabel: string;
}

function stateAtFrameEp2(f: number): Ep2State {
  // SCENE 1 (0..180 = 0..6.0s): Hero Close-up Ciko di tengah, background hangat nongkrong buram lembut
  if (f < 180) {
    return {
      loc: "hero_ciko",
      pos: [0, 1.5, 5],
      look: [0, 1.0, 0],
      fov: 45,
      chipLabel: "KEBOHONGAN TERBESAR #2",
    };
  }

  // SCENE 2 (180..358 = 6.0..11.93s): Meja Nongkrong — Shot 1: B mengatup tangan memohon; Shot 2 (f=255): A buka dompet & serah uang
  if (f < 255) {
    const t = smooth((f - 180) / 75);
    return {
      loc: "nongkrong",
      pos: lerpV3([0.1, 1.56, 6.0], [0.04, 1.48, 5.75], t),
      look: [0.0, 0.56, 0.0],
      fov: 50,
      chipLabel: "SAAT BUTUH DUIT • SUPER RAMAH",
    };
  }
  if (f < 358) {
    const t = smooth((f - 255) / 103);
    return {
      loc: "nongkrong",
      pos: lerpV3([-0.02, 1.44, 5.7], [-0.06, 1.4, 5.45], t),
      look: [-0.02, 0.58, 0.04],
      fov: 50,
      chipLabel: "BUKA DOMPET • SERAHKAN UANG",
    };
  }

  // SCENE 3 (358..526 = 11.93..17.53s): Shot 1 (358..432) Chat cepat overlay; Shot 2 (432..526) Close-up B melas pegang HP
  if (f < 432) {
    const t = smooth((f - 358) / 74);
    return {
      loc: "nongkrong",
      pos: lerpV3([0.02, 1.64, 5.9], [0.0, 1.6, 5.7], t),
      look: [0.0, 0.92, 0.0],
      fov: 50,
      chipLabel: "CHAT DIBALES 0.1 DETIK",
    };
  }
  if (f < 526) {
    const t = smooth((f - 432) / 94);
    return {
      loc: "nongkrong",
      pos: lerpV3([0.74, 1.4, 3.25], [0.7, 1.36, 3.05], t),
      look: [0.72, 0.7, 0.02],
      fov: 47,
      chipLabel: "EKSPRESI MELAS MODE ON",
    };
  }

  // SCENE 4 (526..725 = 17.53..24.17s): Kamar — Shot 1 (526..585) A duduk kasur ketik HP; Shot 2 (585..725) Meteran Amnesia 100%
  if (f < 585) {
    const t = smooth((f - 526) / 59);
    return {
      loc: "kamar",
      pos: lerpV3([0.2, 1.52, 4.02], [0.04, 1.48, 3.85], t),
      look: [-0.66, 0.74, -0.15],
      fov: 51,
      chipLabel: "TANGGAL GAJIAN TIBA",
    };
  }
  if (f < 725) {
    const t = smooth((f - 585) / 140);
    return {
      loc: "kamar",
      pos: lerpV3([0.04, 1.56, 4.02], [-0.14, 1.56, 3.92], t),
      look: [-0.65, 1.06, -0.15],
      fov: 53,
      chipLabel: "METERAN AMNESIA: 100%",
    };
  }

  // SCENE 5 (725..891 = 24.17..29.70s): Shot 1 (725..815) Centang satu merah; Shot 2 (815..891) Kalender JAN -> DES
  if (f < 815) {
    const t = smooth((f - 725) / 90);
    return {
      loc: "kamar",
      pos: lerpV3([-0.14, 1.56, 3.92], [-0.22, 1.54, 3.82], t),
      look: [-0.65, 1.06, -0.12],
      fov: 53,
      chipLabel: "BUBBLE JADI CENTANG SATU",
    };
  }
  if (f < 891) {
    const t = smooth((f - 815) / 76);
    return {
      loc: "kamar",
      pos: lerpV3([-0.2, 1.54, 3.88], [0.0, 1.56, 4.02], t),
      look: [-0.65, 1.06, -0.15],
      fov: 53,
      chipLabel: "JANUARI SAMPAI DESEMBER",
    };
  }

  // SCENE 6 (891..1056 = 29.70..35.20s): Kafe — B bersandar kopi kanan + HP selfie kiri; f=972 overlay bingkai medsos
  if (f < 972) {
    const t = smooth((f - 891) / 81);
    return {
      loc: "kafe",
      pos: lerpV3([-0.1, 1.42, 4.3], [0.04, 1.36, 4.15], t),
      look: [0.08, 0.54, -0.05],
      fov: 50,
      chipLabel: "STATUS MEDSOS • LAGI DI KAFE",
    };
  }
  if (f < 1056) {
    const t = smooth((f - 972) / 84);
    return {
      loc: "kafe",
      pos: lerpV3([0.04, 1.36, 4.15], [0.08, 1.34, 4.0], t),
      look: [0.08, 0.52, -0.05],
      fov: 50,
      chipLabel: "NONGKRONG MINUM KOPI MAHAL!",
    };
  }

  // SCENE 7 (1056..1240 = 35.20..41.35s): Meja Nongkrong — Shot 1 A berdiri tunjuk HP (1056..1148); Shot 2 B berdiri marah tunjuk balik (1148..1240)
  if (f < 1148) {
    const t = smooth((f - 1056) / 92);
    return {
      loc: "nongkrong",
      pos: lerpV3([-0.05, 1.56, 5.25], [-0.1, 1.52, 5.05], t),
      look: [0.02, 0.8, 0.0],
      fov: 50,
      chipLabel: "COBA NAGIH BAIK-BAIK",
    };
  }
  if (f < 1240) {
    const t = smooth((f - 1148) / 92);
    return {
      loc: "nongkrong",
      pos: lerpV3([0.08, 1.52, 5.05], [0.12, 1.48, 4.85], t),
      look: [0.08, 0.8, 0.0],
      fov: 50,
      chipLabel: "EH DIA MALAH LEBIH GALAK!",
    };
  }

  // SCENE 8 (1240..1484 = 41.35..49.45s): Shot 1 (1240..1362) A duduk menunduk dompet kosong; Shot 2 (1362..1484) Zoom in + pink text
  if (f < 1362) {
    const t = smooth((f - 1240) / 122);
    return {
      loc: "nongkrong",
      pos: lerpV3([-0.45, 1.46, 4.15], [-0.58, 1.42, 3.85], t),
      look: [-0.72, 0.72, 0.0],
      fov: 48,
      chipLabel: "MERASA BERSALAH SENDIRI...",
    };
  }
  if (f < 1484) {
    const t = smooth((f - 1362) / 122);
    return {
      loc: "nongkrong",
      pos: lerpV3([-0.58, 1.42, 3.85], [-0.66, 1.4, 3.65], t),
      look: [-0.72, 0.86, 0.0],
      fov: 48,
      chipLabel: "PADAHAL ITU HAK LO!",
    };
  }

  // SCENE 9 (1484..1624 = 49.45..54.13s): Hero Ciko loop smoothly matching Frame 0!
  return {
    loc: "hero_ciko",
    pos: [0, 1.5, 5],
    look: [0, 1.0, 0],
    fov: 45,
    chipLabel: "MASIH ADA YANG NGUTANG?",
  };
}

function computeEp2Actors(
  f: number,
  st: Ep2State
): { aVis: boolean; bVis: boolean; aScale: number; bScale: number; aPose: ToyPose; bPose: ToyPose } {
  const blinkA = f % 92 >= 86;
  const blinkB = (f + 43) % 97 >= 91;
  const breath = f * 0.075;
  const sway = Math.sin(f * 0.055) * 0.025;

  const baseA: ToyPose = {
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
    rightArmPose: "idle",
    expression: "neutral",
    isSpeaking: false,
    mouthOpen: 0,
    blink: blinkA,
    showCap: true,
    barefoot: false,
    contactShadowOpacity: 0.72,
    contactShadowLocalY: 0.028,
  };
  const baseB: ToyPose = { ...baseA, blink: blinkB };

  switch (st.loc) {
    case "hero_ciko":
      return { aVis: false, bVis: false, aScale: 0.85, bScale: 0.85, aPose: baseA, bPose: baseB };

    case "nongkrong": {
      // Scene 2a (180..255): B sits hunched forward clapping hands praying to A
      if (f < 255) {
        const bow = Math.sin((f - 180) * 0.14) * 0.05;
        return {
          aVis: true,
          bVis: true,
          aScale: 0.85,
          bScale: 0.85,
          aPose: {
            ...baseA,
            position: [-0.78 / 0.85, EP2_CHAIR_SIT_WORLD_Y / 0.85, 0],
            yaw: Math.PI / 2 - 0.15,
            sitAmount: 1,
            hipPitch: -1.0,
            kneeBend: 1.05,
            legSpread: 0.14,
            torsoPitch: 0.06,
            headYaw: 0.12,
            headPitch: 0.05,
            leftArmPose: "idle",
            expression: "smirk",
            contactShadowOpacity: 0,
          },
          bPose: {
            ...baseB,
            position: [0.78 / 0.85, EP2_CHAIR_SIT_WORLD_Y / 0.85, 0],
            yaw: -Math.PI / 2 + 0.15,
            sitAmount: 1,
            hipPitch: -1.0,
            kneeBend: 1.05,
            legSpread: 0.14,
            torsoPitch: 0.24 + bow,
            headYaw: -0.1,
            headPitch: 0.14 - bow,
            leftArmPose: "pray",
            rightArmPose: "pray",
            expression: "sad",
            contactShadowOpacity: 0,
          },
        };
      }

      // Scene 2b (255..358): A opens wallet in left hand and hands cash note in right hand
      if (f < 358) {
        const giveSpr = spring({ frame: f - 258, fps: EP2_FPS, config: { damping: 12, stiffness: 135, mass: 0.9 } });
        return {
          aVis: true,
          bVis: true,
          aScale: 0.85,
          bScale: 0.85,
          aPose: {
            ...baseA,
            position: [-0.78 / 0.85, EP2_CHAIR_SIT_WORLD_Y / 0.85, 0],
            yaw: Math.PI / 2 - 0.12,
            sitAmount: 1,
            hipPitch: -1.0,
            kneeBend: 1.05,
            legSpread: 0.14,
            torsoPitch: 0.12 * giveSpr,
            headYaw: 0.1,
            headPitch: 0.08,
            leftArmPose: "wallet",
            rightArmPose: "cash",
            showWallet: true,
            showCash: true,
            expression: "happy",
            contactShadowOpacity: 0,
          },
          bPose: {
            ...baseB,
            position: [0.78 / 0.85, EP2_CHAIR_SIT_WORLD_Y / 0.85, 0],
            yaw: -Math.PI / 2 + 0.12,
            sitAmount: 1,
            hipPitch: -1.0,
            kneeBend: 1.05,
            legSpread: 0.14,
            torsoPitch: 0.18,
            headYaw: -0.1,
            leftArmPose: "pray",
            rightArmPose: "pray",
            expression: "happy",
            contactShadowOpacity: 0,
          },
        };
      }

      // Scene 3a & 3b (358..526): Chat UI then Close-up B turns sad puppy-eyes to camera holding phone
      if (f < 526) {
        const turnT = f >= 432 ? smooth(Math.min(1, (f - 432) / 18)) : 0;
        return {
          aVis: true,
          bVis: true,
          aScale: 0.85,
          bScale: 0.85,
          aPose: {
            ...baseA,
            position: [-0.78 / 0.85, EP2_CHAIR_SIT_WORLD_Y / 0.85, 0],
            yaw: Math.PI / 2 - 0.12,
            sitAmount: 1,
            hipPitch: -1.0,
            kneeBend: 1.05,
            legSpread: 0.14,
            leftArmPose: "phone",
            showPhone: true,
            expression: "neutral",
            contactShadowOpacity: 0,
          },
          bPose: {
            ...baseB,
            position: [0.78 / 0.85, EP2_CHAIR_SIT_WORLD_Y / 0.85, 0],
            yaw: lerp(-Math.PI / 2 + 0.15, -0.18, turnT),
            sitAmount: 1,
            hipPitch: -1.0,
            kneeBend: 1.05,
            legSpread: 0.14,
            torsoPitch: 0.12,
            headYaw: lerp(-0.15, 0.12, turnT),
            headPitch: 0.1 + Math.sin(f * 0.12) * 0.03,
            headRoll: 0.08 * turnT,
            leftArmPose: "phone",
            rightArmPose: "scroll",
            showPhone: true,
            walkPhase: f * 0.35,
            expression: "sad",
            contactShadowOpacity: 0,
          },
        };
      }

      // Scene 7a (1056..1148): A stands slowly beside chair pointing phone toward B
      if (f < 1148) {
        const standT = spring({ frame: f - 1056, fps: EP2_FPS, config: { damping: 14, stiffness: 120, mass: 0.95 } });
        return {
          aVis: true,
          bVis: true,
          aScale: 0.85,
          bScale: 0.85,
          aPose: {
            ...baseA,
            position: [lerp(-0.78, -0.62, standT) / 0.85, lerp(EP2_CHAIR_SIT_WORLD_Y, EP2_STAND_WORLD_Y, standT) / 0.85, lerp(0, 0.36, standT) / 0.85],
            yaw: lerp(Math.PI / 2 - 0.15, 1.18, standT),
            sitAmount: 1 - standT,
            hipPitch: lerp(-1.0, 0, standT),
            kneeBend: lerp(1.05, 0.08, standT),
            torsoPitch: 0.08,
            pointRight: 0.88 * standT,
            pointPitch: 0.06,
            pointYaw: 0.12,
            leftArmPose: "phone",
            showPhone: true,
            headYaw: -0.05,
            expression: "neutral",
          },
          bPose: {
            ...baseB,
            position: [0.78 / 0.85, EP2_CHAIR_SIT_WORLD_Y / 0.85, 0],
            yaw: -Math.PI / 2 + 0.15,
            sitAmount: 1,
            hipPitch: -1.0,
            kneeBend: 1.05,
            legSpread: 0.14,
            torsoPitch: -0.06,
            leftArmPose: "hip",
            expression: "smirk",
            contactShadowOpacity: 0,
          },
        };
      }

      // Scene 7b (1148..1240): B stands fast & points angrily back at A
      if (f < 1240) {
        const snapT = spring({ frame: f - 1148, fps: EP2_FPS, config: { damping: 10, stiffness: 210, mass: 0.8 } });
        const shake = Math.sin((f - 1160) * 0.6) * 0.04;
        return {
          aVis: true,
          bVis: true,
          aScale: 0.85,
          bScale: 0.85,
          aPose: {
            ...baseA,
            position: [-0.62 / 0.85, EP2_STAND_WORLD_Y / 0.85, 0.36 / 0.85],
            yaw: 1.18,
            torsoPitch: -0.08,
            leftArmPose: "phone",
            showPhone: true,
            expression: "shocked",
          },
          bPose: {
            ...baseB,
            position: [lerp(0.78, 0.62, snapT) / 0.85, lerp(EP2_CHAIR_SIT_WORLD_Y, EP2_STAND_WORLD_Y, snapT) / 0.85, lerp(0, 0.36, snapT) / 0.85],
            yaw: lerp(-Math.PI / 2 + 0.15, -1.18, snapT),
            sitAmount: 1 - snapT,
            hipPitch: lerp(-1.0, 0, snapT),
            kneeBend: lerp(1.05, 0.08, snapT),
            torsoPitch: 0.16 * snapT,
            torsoRoll: shake,
            headYaw: -0.08,
            headPitch: -0.06,
            leftArmPose: "hip",
            rightArmPose: "angry_point",
            expression: "angry",
          },
        };
      }

      // Scene 8 (1240..1484): A sits hunched looking down holding empty wallet
      return {
        aVis: true,
        bVis: false,
        aScale: 0.85,
        bScale: 0.85,
        aPose: {
          ...baseA,
          position: [-0.78 / 0.85, EP2_CHAIR_SIT_WORLD_Y / 0.85, 0],
          yaw: 0.35,
          sitAmount: 1,
          hipPitch: -1.0,
          kneeBend: 1.05,
          legSpread: 0.14,
          torsoPitch: 0.24,
          torsoRoll: sway * 0.5,
          headPitch: 0.28,
          headYaw: Math.sin((f - 1240) * 0.05) * 0.08,
          headRoll: 0.06,
          leftArmPose: "wallet",
          showWallet: true,
          expression: "sad",
          contactShadowOpacity: 0,
        },
        bPose: baseB,
      };
    }

    case "kamar":
      // Scene 4 & 5: Character A sits on bed edge barefoot, no cap, typing on HP
      return {
        aVis: true,
        bVis: false,
        aScale: 1.0,
        bScale: 0.85,
        aPose: {
          ...baseA,
          position: [-0.85, BED_SIT_ROOT_Y, 0.24],
          showCap: false,
          barefoot: true,
          yaw: 0.18,
          sitAmount: 1,
          hipPitch: -1.12,
          kneeBend: 1.18,
          legSpread: 0.14,
          torsoPitch: 0.14,
          torsoRoll: sway * 0.6,
          headPitch: 0.16,
          headYaw: Math.sin((f - 526) * 0.06) * 0.14,
          walkPhase: f * 0.38,
          leftArmPose: "phone",
          rightArmPose: "scroll",
          showPhone: true,
          expression: f >= 585 ? "shocked" : "neutral",
          contactShadowOpacity: 0.72,
          contactShadowLocalY: 0.095,
        },
        bPose: baseB,
      };

    case "kafe":
      // Scene 6: B leans back comfortably in cafe chair; anatomical right hand (-X / leftArmPose="coffee") holds coffee cup, anatomical left hand (+X / rightArmPose="selfie_phone") holds selfie HP!
      return {
        aVis: false,
        bVis: true,
        aScale: 0.85,
        bScale: 0.85,
        aPose: baseA,
        bPose: {
          ...baseB,
          position: [0.1 / 0.85, EP2_CHAIR_SIT_WORLD_Y / 0.85, -0.05 / 0.85],
          yaw: -0.22,
          sitAmount: 1,
          hipPitch: -1.04,
          kneeBend: 1.08,
          legSpread: 0.16,
          torsoPitch: -0.1, // leaning back casually
          torsoRoll: sway * 0.5,
          headPitch: -0.05,
          headYaw: Math.sin((f - 891) * 0.08) * 0.12,
          headRoll: 0.06,
          leftArmPose: "coffee",
          rightArmPose: "selfie_phone",
          showCoffee: true,
          showRightPhone: true,
          expression: "smirk",
          contactShadowOpacity: 0,
        },
      };
  }
}

const PostChainEp2: React.FC<{ gradeRef: React.MutableRefObject<GradeEffect | null> }> = React.memo(({ gradeRef }) => {
  const fx = useMemo(() => {
    const grade = new GradeEffect(GRADE_WARM_DAY, 1);
    gradeRef.current = grade;
    return {
      tone: new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }),
      grade,
    };
  }, [gradeRef]);

  useEffect(() => () => {
    if (gradeRef.current === fx.grade) gradeRef.current = null;
  }, [fx, gradeRef]);

  return (
    <EffectComposer multisampling={0}>
      <primitive object={fx.tone} dispose={null} />
      <primitive object={fx.grade} dispose={null} />
    </EffectComposer>
  );
});
PostChainEp2.displayName = "PostChainEp2";

const Ep2Driver: React.FC<{
  frameRef: React.MutableRefObject<number>;
  frame: number;
  aGroupRef: React.RefObject<THREE.Group | null>;
  bGroupRef: React.RefObject<THREE.Group | null>;
  aRef: React.RefObject<ToyCharacterHandle | null>;
  bRef: React.RefObject<ToyCharacterHandle | null>;
  sunOrbRef: React.RefObject<THREE.Mesh | null>;
  sunGlowRef: React.RefObject<THREE.Mesh | null>;
  windowLightRef: React.RefObject<THREE.DirectionalLight | null>;
  gradeRef: React.MutableRefObject<GradeEffect | null>;
}> = ({ frameRef, frame, aGroupRef, bGroupRef, aRef, bRef, sunOrbRef, sunGlowRef, windowLightRef, gradeRef }) => {
  const { camera } = useThree();

  const applyFrame = (f: number) => {
    const st = stateAtFrameEp2(f);
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.set(st.pos[0], st.pos[1], st.pos[2]);

    let whipLateral = 0;
    for (const b of EP2_BOUNDARIES) {
      const df = f - b;
      if (df >= -5 && df < 0) whipLateral += (smooth((df + 5) / 5) ** 2) * 0.55;
      else if (df >= 0 && df < 6) whipLateral -= ((1 - smooth(df / 6)) ** 2) * 0.55;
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
    getSkyMat().uniforms.uGolden.value = 0;

    if (gradeRef.current) {
      if (st.loc === "kamar") gradeRef.current.set(GRADE_ROOM_COOL);
      else if (st.loc === "kafe") gradeRef.current.set(GRADE_CAFE_COZY);
      else gradeRef.current.set(GRADE_WARM_DAY);
      gradeRef.current.amount = 1;
    }

    if (sunOrbRef.current && sunGlowRef.current) {
      sunOrbRef.current.position.set(0.3, 2.15, -2.75);
      sunGlowRef.current.position.set(0.3, 2.15, -2.75);
    }
    if (windowLightRef.current) {
      windowLightRef.current.position.set(0.35, 2.0, -5.8);
      windowLightRef.current.intensity = 1.1;
    }

    const res = computeEp2Actors(f, st);
    if (aGroupRef.current) {
      aGroupRef.current.visible = res.aVis;
      aGroupRef.current.scale.setScalar(res.aScale);
    }
    if (bGroupRef.current) {
      bGroupRef.current.visible = res.bVis;
      bGroupRef.current.scale.setScalar(res.bScale);
    }
    if (res.aVis) aRef.current?.applyPose(res.aPose);
    if (res.bVis) bRef.current?.applyPose(res.bPose);
  };

  useLayoutEffect(() => {
    applyFrame(frame);
  });
  useFrame(() => {
    applyFrame(frameRef.current);
  });
  return null;
};

const Ep2WipeCurtain: React.FC<{ frame: number }> = ({ frame }) => {
  for (const b of EP2_BOUNDARIES) {
    const df = frame - b;
    if (df >= -5 && df <= 6) {
      const p = (df + 5) / 11;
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
            background: "linear-gradient(90deg, #FDE047 0%, #FFFBEB 25%, #38BDF8 55%, #F472B6 100%)",
            borderLeft: "14px solid #18181B",
            borderRight: "14px solid #18181B",
          }}
        />
      );
    }
  }
  return null;
};

// ONLY uses verified existing royalty-free SFX files inside remotion-studio/public/sfx/
const SFX_EVENTS_EP2: Array<{ from: number; dur: number; file: string; vol: number }> = [
  { from: 0, dur: 20, file: "sfx/whoosh.mp3", vol: 0.24 }, // Scene 1 intro
  { from: 180, dur: 18, file: "sfx/pop.mp3", vol: 0.28 }, // Scene 2 pop
  { from: 358, dur: 14, file: "sfx/ting_notif.wav", vol: 0.26 }, // Scene 3 chat ting
  { from: 372, dur: 14, file: "sfx/ting_notif.wav", vol: 0.24 },
  { from: 585, dur: 28, file: "sfx/chime.mp3", vol: 0.26 }, // Scene 4 100% ding
  { from: 815, dur: 20, file: "sfx/paper_rip.mp3", vol: 0.25 }, // Scene 5 calendar flip
  { from: 891, dur: 18, file: "sfx/record_scratch.wav", vol: 0.28 }, // Scene 6 cafe reveal
  { from: 972, dur: 16, file: "sfx/click.mp3", vol: 0.3 }, // Scene 6 camera snap
  { from: 1484, dur: 20, file: "sfx/whoosh.mp3", vol: 0.24 }, // Scene 9 smooth loop whoosh
];

export const Ep2: React.FC<{ previewMode?: boolean }> = ({ previewMode }) => {
  const frame = useCurrentFrame();
  const env = useRemotionEnvironment();
  const lightweight = previewMode ?? env.isStudio;
  const bundle = useAssetBundle(TOY_FULL_V3_ASSETS) as Record<string, LoadedAssetRecord> | null;
  const texs = useTextureBundle(TOY_FULL_V3_TEXS);

  const frameRef = useRef(frame);
  frameRef.current = frame;

  const gradeRef = useRef<GradeEffect | null>(null);
  const aGroupRef = useRef<THREE.Group>(null);
  const bGroupRef = useRef<THREE.Group>(null);
  const aRef = useRef<ToyCharacterHandle>(null);
  const bRef = useRef<ToyCharacterHandle>(null);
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
    return <AbsoluteFill style={{ backgroundColor: "#FEF3C7" }} />;
  }

  const currentTimeMs = (frame / EP2_FPS) * 1000;
  const st = stateAtFrameEp2(frame);
  const isHeroCiko = st.loc === "hero_ciko";

  // Seamless loop centering: Scene 9 smoothly zooms Ciko to match Frame 0 exact center box!
  let customHeroBox: { left: number; top: number; size: number; hideShadow?: boolean; skipPopIn?: boolean } | undefined;
  if (frame < 180) {
    const z = interpolate(frame, [0, 56, 179], [1.0, 1.05, 1.12], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    const size = Math.round(520 * z);
    customHeroBox = { left: Math.round((1080 - size) * 0.46), top: Math.round(455 - (size - 520) * 0.4), size, skipPopIn: true };
  } else if (frame >= 1484) {
    const t = smooth((frame - 1484) / 139);
    const size = Math.round(lerp(485, 520, t));
    customHeroBox = { left: Math.round((1080 - size) * 0.46), top: Math.round(lerp(472, 455, t)), size, skipPopIn: true };
  }

  return (
    <AbsoluteFill
      style={{
        background: isHeroCiko
          ? "radial-gradient(circle at 46% 42%, #FFFDF5 0%, #FEF08A 55%, #DBEAFE 100%)"
          : st.loc === "kafe"
          ? "#FDE68A"
          : "#B8D0EC",
      }}
    >
      <Sequence from={0} durationInFrames={EP2_FRAMES}>
        <Audio src={staticFile("ep2/narasi2.mp3")} />
      </Sequence>

      <Sequence from={0} durationInFrames={EP2_FRAMES}>
        <Audio src={staticFile("backsound2.mp3")} volume={ep2BgmVolume} />
      </Sequence>

      {SFX_EVENTS_EP2.map((ev, i) => (
        <Sequence key={i} from={ev.from} durationInFrames={ev.dur}>
          <Audio src={staticFile(ev.file)} volume={ev.vol} />
        </Sequence>
      ))}

      {!isHeroCiko && (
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
          camera={{ fov: 46, near: 0.15, far: 500 }}
        >
          <ambientLight intensity={st.loc === "kafe" ? 0.42 : 0.36} color={st.loc === "kafe" ? "#FFF7ED" : "#F4F9FF"} />
          <hemisphereLight intensity={0.36} color="#FFFBEB" groundColor="#64748B" />
          <directionalLight
            position={[3, 7, 5]}
            intensity={st.loc === "kamar" ? 0.85 : 1.25}
            color="#FFF4DE"
            castShadow={!lightweight}
            shadow-mapSize={[1024, 1024]}
            shadow-radius={4}
            shadow-normalBias={0.048}
            shadow-bias={-0.0008}
          />
          {st.loc === "kafe" && <pointLight position={[0.1, 2.1, 0.2]} intensity={1.8} distance={7} decay={1.6} color="#FCD34D" />}

          {st.loc === "nongkrong" && <SkyBackdropV3 />}

          <NongkrongSet visible={st.loc === "nongkrong"} bundle={bundle} />
          <BedroomV4Set
            visible={st.loc === "kamar"}
            bundle={bundle}
            senjaTex={texs["bg/senja.jpeg"]}
            sunOrbRef={sunOrbRef}
            sunGlowRef={sunGlowRef}
            windowLightRef={windowLightRef}
          />
          <CafeSet visible={st.loc === "kafe"} bundle={bundle} />

          {/* Karakter A: Baju Biru | Karakter B: Baju Merah */}
          <group ref={aGroupRef}>
            <ToyCharacter ref={aRef} shirtColor="#2563EB" pantsColor="#1F2937" capColor="#F3E5AB" />
          </group>
          <group ref={bGroupRef}>
            <ToyCharacter ref={bRef} shirtColor="#DC2626" pantsColor="#334155" hairColor="#1C1917" />
          </group>

          <PostChainEp2 gradeRef={gradeRef} />

          <Ep2Driver
            frameRef={frameRef}
            frame={frame}
            aGroupRef={aGroupRef}
            bGroupRef={bGroupRef}
            aRef={aRef}
            bRef={bRef}
            sunOrbRef={sunOrbRef}
            sunGlowRef={sunGlowRef}
            windowLightRef={windowLightRef}
            gradeRef={gradeRef}
          />
        </ThreeCanvas>
      )}

      <Ep2Overlays frame={frame} fps={EP2_FPS} />

      <Ep2WipeCurtain frame={frame} />

      <CikoOverlay
        segments={CIKO_EP2_SEGMENTS}
        currentTimeMs={currentTimeMs}
        audioLevels={_levels}
        topPx={965}
        words={_captions}
        punchlines={CIKO_EP2_PUNCHLINES}
        crossfadeFrames={3.5}
        customBox={customHeroBox}
      />

      <OtwHud
        timeLabel={frame < 180 ? "EPISODE 2" : "OTW BAYAR"}
        locationLabel={st.chipLabel}
        speakerName="CIKO"
        speakerColor="#2563EB"
        cikoActive={!isHeroCiko}
        captions={_captions}
        currentTimeMs={currentTimeMs}
        dialogTop={1245}
        rightMargin={188}
        exactAudioMode={true}
      />
    </AbsoluteFill>
  );
};
