import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile } from "remotion";
import { OtwToyFullV7, TOY_V7_FPS, TOY_V7_FRAMES } from "./OtwToyFullV7";

import audioLevelsV7Data from "../../../../project/audio/audio_levels_v7.json";
import ajakanLevelsData from "../../../../project/audio/ajakan_levels.json";

export const TOY_V8_FPS = TOY_V7_FPS;
export const TOY_V8_FRAMES = TOY_V7_FRAMES; // 2608 frames = 86.933s @ 30fps

// Verified via ffprobe: public/backsound.mp3 duration = 210.077s (6302 frames @ 30fps > 2608 video frames)
export const BACKSOUND_DURATION_SEC = 210.077;
const BACKSOUND_TOTAL_FRAMES = Math.floor(BACKSOUND_DURATION_SEC * TOY_V8_FPS); // 6302 frames
const BACKSOUND_NEEDS_LOOP = BACKSOUND_TOTAL_FRAMES < TOY_V8_FRAMES;
const BACKSOUND_XFADE_FRAMES = 60; // 2.0s smooth crossfade overlap if shorter track loops
const BACKSOUND_LOOP2_START = BACKSOUND_TOTAL_FRAMES - BACKSOUND_XFADE_FRAMES;
const AJAKAN_START_FRAME = 2516; // Matches OtwToyFullV7 <Sequence from={2516}>

const FADE_IN_FRAMES = 30; // 1.0s fade-in at video start
const FADE_OUT_FRAMES = 60; // 2.0s fade-out at video end

// Volume target: ~9% when narasi/ajakan speaks, gently rising up to ~12% during pauses
const BGM_VOL_SPEECH = 0.09;
const BGM_VOL_PAUSE = 0.12;

const _narasiLevels = audioLevelsV7Data as number[];
const _ajakanLevels = ajakanLevelsData as number[];

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smoothstep = (u: number) => {
  const c = clamp01(u);
  return c * c * (3 - 2 * c);
};

function rawSpeechAtTime(levels: number[], timeSec: number): number {
  if (timeSec < 0) return 0;
  const idx = timeSec * 60; // extracted at 60Hz
  const i0 = Math.floor(idx);
  if (i0 >= levels.length) return 0;
  const i1 = Math.min(levels.length - 1, i0 + 1);
  const f = idx - i0;
  return levels[i0] * (1 - f) + levels[i1] * f;
}

function buildBacksoundVolumeCurve(): Float32Array {
  const curve = new Float32Array(TOY_V8_FRAMES);
  const ajakanStartSec = AJAKAN_START_FRAME / TOY_V8_FPS;

  // Step 1: compact peak-hold window [-0.04s .. +0.08s] so real pauses open cleanly while fast words stay smooth
  const rawPresence = new Float32Array(TOY_V8_FRAMES);
  for (let f = 0; f < TOY_V8_FRAMES; f++) {
    const tCenter = f / TOY_V8_FPS;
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

  // Step 2: asymmetric envelope — fast duck (~0.09s attack), gentle swell in pauses (~0.24s release)
  let env = rawPresence[0];
  const attackAlpha = 0.40;
  const releaseAlpha = 0.15;

  for (let f = 0; f < TOY_V8_FRAMES; f++) {
    const target = rawPresence[f];
    const alpha = target > env ? attackAlpha : releaseAlpha;
    env += (target - env) * alpha;

    const duckedVol = BGM_VOL_PAUSE + (BGM_VOL_SPEECH - BGM_VOL_PAUSE) * env;
    const fadeIn = f < FADE_IN_FRAMES ? smoothstep(f / FADE_IN_FRAMES) : 1;
    const fadeOutStart = TOY_V8_FRAMES - FADE_OUT_FRAMES;
    const fadeOut = f >= fadeOutStart ? 1 - smoothstep((f - fadeOutStart) / FADE_OUT_FRAMES) : 1;

    curve[f] = duckedVol * fadeIn * fadeOut;
  }

  return curve;
}

export const BACKSOUND_VOL_CURVE = buildBacksoundVolumeCurve();

const loop1Volume = (localFrame: number): number => {
  const f = Math.max(0, Math.min(TOY_V8_FRAMES - 1, Math.round(localFrame)));
  const xfade =
    !BACKSOUND_NEEDS_LOOP || f < BACKSOUND_LOOP2_START
      ? 1
      : Math.cos(clamp01((f - BACKSOUND_LOOP2_START) / BACKSOUND_XFADE_FRAMES) * (Math.PI / 2));
  return BACKSOUND_VOL_CURVE[f] * xfade;
};

const loop2Volume = (localFrame: number): number => {
  const lf = Math.max(0, Math.round(localFrame));
  const globalF = Math.min(TOY_V8_FRAMES - 1, BACKSOUND_LOOP2_START + lf);
  const xfade =
    lf < BACKSOUND_XFADE_FRAMES
      ? Math.sin(clamp01(lf / BACKSOUND_XFADE_FRAMES) * (Math.PI / 2))
      : 1;
  return BACKSOUND_VOL_CURVE[globalF] * xfade;
};

/**
 * OtwToyFullV8: Preserves OtwToyFullV7 visuals, narration, ajakan & SFX identically,
 * adding public/backsound.mp3 (210.08s > 86.93s: continuous single pass without loop cut,
 * 9-12% speech-ducked bed, 1s fade-in, 2s fade-out).
 */
export const OtwToyFullV8: React.FC<{ previewMode?: boolean }> = ({ previewMode = false }) => {
  return (
    <AbsoluteFill>
      <OtwToyFullV7 previewMode={previewMode} />

      <Sequence from={0} durationInFrames={Math.min(TOY_V8_FRAMES, BACKSOUND_TOTAL_FRAMES)}>
        <Audio src={staticFile("backsound.mp3")} volume={loop1Volume} />
      </Sequence>

      {BACKSOUND_NEEDS_LOOP && (
        <Sequence from={BACKSOUND_LOOP2_START} durationInFrames={TOY_V8_FRAMES - BACKSOUND_LOOP2_START}>
          <Audio src={staticFile("backsound.mp3")} volume={loop2Volume} />
        </Sequence>
      )}
    </AbsoluteFill>
  );
};
