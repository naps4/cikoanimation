import React, { useId } from "react";
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

export type StageTheme =
  | "paper_dot"
  | "paper_grid"
  | "sage"
  | "dark"
  | "pastel_blue"
  | "pastel_peach"
  | "pastel_lavender"
  | "pastel_mint"
  | "pastel_sand"
  | "cyber_sky"
  | "cyber_mint"
  | "cyber_lavender"
  | "cyber_peach"
  | "cyber_aqua"
  | "thumb_business"
  | "thumb_engineering"
  | "thumb_future"
  | "thumb_history";

export interface CameraConfig {
  zoomStart?: number;
  zoomEnd?: number;
  panXStart?: number;
  panXEnd?: number;
  panYStart?: number;
  panYEnd?: number;
  shake?: number;
}

export type BackgroundEffect =
  | "none"
  | "growth_bars"
  | "circuit_pulse"
  | "line_area_chart"
  | "donut_chart"
  | "pie_radar_chart"
  | "robot_blueprint"
  | "robot_blueprint_front"
  | "robot_blueprint_side";

export interface ParallaxStageProps {
  theme?: StageTheme;
  bgEffect?: BackgroundEffect;
  backgroundColor?: string;
  camera?: CameraConfig;
  backgroundLayer?: React.ReactNode;
  midgroundLayer?: React.ReactNode;
  foregroundLayer?: React.ReactNode;
}

const THEME_DEFAULTS: Record<
  StageTheme,
  {
    bg: string;
    bgGradient?: string;
    patternColor: string;
    opacity: number;
    pattern: "dot" | "grid";
    cyber?: { glowA: string; glowB: string; traceA: string; traceB: string; hudInk: string };
  }
> = {
  paper_dot: { bg: "#F6F5F0", patternColor: "#9CA3AF", opacity: 0.35, pattern: "dot" },
  paper_grid: { bg: "#F7F5EE", patternColor: "#CBD5E1", opacity: 0.45, pattern: "grid" },
  sage: { bg: "#4E6351", patternColor: "#FFFFFF", opacity: 0.16, pattern: "dot" },
  dark: { bg: "#141414", patternColor: "#FFFFFF", opacity: 0.08, pattern: "grid" },
  pastel_blue: { bg: "#EEF4FA", patternColor: "#93B4D4", opacity: 0.42, pattern: "dot" },
  pastel_peach: { bg: "#FDF3EB", patternColor: "#D4A987", opacity: 0.4, pattern: "dot" },
  pastel_lavender: { bg: "#F3F0FA", patternColor: "#AEA1D1", opacity: 0.4, pattern: "dot" },
  pastel_mint: { bg: "#EDF7F2", patternColor: "#94C2AF", opacity: 0.45, pattern: "grid" },
  pastel_sand: { bg: "#F5EFE6", patternColor: "#C4B299", opacity: 0.45, pattern: "grid" },
  // Bright & calm Daylight Cyberpunk themes (Neo-Tokyo Pastel)
  cyber_sky: {
    bg: "#EAF6FC",
    patternColor: "#38BDF8",
    opacity: 0.24,
    pattern: "grid",
    cyber: { glowA: "#7DD3FC", glowB: "#C4B5FD", traceA: "#0EA5E9", traceB: "#8B5CF6", hudInk: "#0369A1" },
  },
  cyber_mint: {
    bg: "#E9FBF4",
    patternColor: "#2DD4BF",
    opacity: 0.24,
    pattern: "grid",
    cyber: { glowA: "#5EEAD4", glowB: "#93C5FD", traceA: "#0D9488", traceB: "#0284C7", hudInk: "#0F766E" },
  },
  cyber_lavender: {
    bg: "#F3EEFF",
    patternColor: "#A78BFA",
    opacity: 0.24,
    pattern: "grid",
    cyber: { glowA: "#C4B5FD", glowB: "#FDA4AF", traceA: "#7C3AED", traceB: "#EC4899", hudInk: "#6D28D9" },
  },
  cyber_peach: {
    bg: "#FFF3EC",
    patternColor: "#FB923C",
    opacity: 0.22,
    pattern: "grid",
    cyber: { glowA: "#FDBA74", glowB: "#67E8F9", traceA: "#EA580C", traceB: "#0891B2", hudInk: "#C2410C" },
  },
  cyber_aqua: {
    bg: "#E8F9FA",
    patternColor: "#22D3EE",
    opacity: 0.24,
    pattern: "grid",
    cyber: { glowA: "#67E8F9", glowB: "#A5B4FC", traceA: "#0891B2", traceB: "#6366F1", hudInk: "#0E7490" },
  },
  // Official @TheEngineer Thumbnail Design System Themes (A / B / C / D)
  thumb_business: {
    bg: "#FFF0E5",
    patternColor: "#F6C7A9",
    opacity: 0.24,
    pattern: "grid",
    cyber: { glowA: "#F6C7A9", glowB: "#FDBA74", traceA: "#D94B0B", traceB: "#F6C7A9", hudInk: "#101A30" },
  },
  thumb_engineering: {
    bg: "#D9F8EF",
    patternColor: "#9BE3D5",
    opacity: 0.25,
    pattern: "grid",
    cyber: { glowA: "#9BE3D5", glowB: "#A7F3D0", traceA: "#008568", traceB: "#9BE3D5", hudInk: "#101A30" },
  },
  thumb_future: {
    bg: "#E3F4FD",
    bgGradient: "linear-gradient(135deg, #E3F4FD 0%, #E8E9FB 100%)",
    patternColor: "#BDE4F8",
    opacity: 0.25,
    pattern: "grid",
    cyber: { glowA: "#BDE4F8", glowB: "#C7D2FE", traceA: "#0077B6", traceB: "#BDE4F8", hudInk: "#101A30" },
  },
  thumb_history: {
    bg: "#EDE6FB",
    bgGradient: "linear-gradient(135deg, #EDE6FB 0%, #F6E3F0 100%)",
    patternColor: "#D9CCF7",
    opacity: 0.25,
    pattern: "grid",
    cyber: { glowA: "#D9CCF7", glowB: "#F4B6D2", traceA: "#6D28D9", traceB: "#F4B6D2", hudInk: "#101A30" },
  },
};

export const ParallaxStage: React.FC<ParallaxStageProps> = ({
  theme = "paper_dot",
  bgEffect = "none",
  backgroundColor,
  camera = {},
  backgroundLayer,
  midgroundLayer,
  foregroundLayer,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const patternId = useId();

  const themeStyle = THEME_DEFAULTS[theme] ?? THEME_DEFAULTS.paper_dot;
  const resolvedBg = backgroundColor ?? themeStyle.bg;

  const {
    zoomStart = 1.0,
    zoomEnd = 1.06,
    panXStart = 0,
    panXEnd = -24,
    panYStart = 0,
    panYEnd = 0,
    shake = 0,
  } = camera;

  const easing = Easing.inOut(Easing.cubic);

  const baseZoom = interpolate(frame, [0, durationInFrames], [zoomStart, zoomEnd], {
    extrapolateRight: "clamp",
    easing,
  });
  const basePanX = interpolate(frame, [0, durationInFrames], [panXStart, panXEnd], {
    extrapolateRight: "clamp",
    easing,
  });
  const basePanY = interpolate(frame, [0, durationInFrames], [panYStart, panYEnd], {
    extrapolateRight: "clamp",
    easing,
  });

  const shakeDecay =
    shake > 0 ? interpolate(frame, [0, 24], [1, 0], { extrapolateRight: "clamp" }) : 0;
  const shakeX = shake > 0 ? Math.sin(frame * 1.9) * shake * shakeDecay : 0;
  const shakeY = shake > 0 ? Math.cos(frame * 2.3) * shake * shakeDecay : 0;

  const bgScale = 1 + (baseZoom - 1) * 0.35;
  const midScale = 1 + (baseZoom - 1) * 0.7;
  const fgScale = baseZoom;

  const exitProgress =
    durationInFrames > 24
      ? interpolate(frame, [durationInFrames - 12, durationInFrames], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 0;
  const midExitBlur = exitProgress * 3;
  const midExitScale = 1 - exitProgress * 0.04;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: resolvedBg,
        background: themeStyle.bgGradient ?? resolvedBg,
        overflow: "hidden",
      }}
    >
      <AbsoluteFill
        style={{
          transform: `translate(${basePanX * 0.35 + shakeX * 0.3}px, ${
            basePanY * 0.35 + shakeY * 0.3
          }px) scale(${bgScale})`,
          transformOrigin: "center center",
        }}
      >
        <svg width="100%" height="100%" opacity={themeStyle.opacity}>
          <defs>
            {themeStyle.pattern === "grid" ? (
              <pattern id={patternId} width="72" height="72" patternUnits="userSpaceOnUse">
                <path
                  d="M 72 0 L 0 0 0 72"
                  fill="none"
                  stroke={themeStyle.patternColor}
                  strokeWidth="1.5"
                />
              </pattern>
            ) : (
              <pattern id={patternId} width="44" height="44" patternUnits="userSpaceOnUse">
                <circle cx="22" cy="22" r="2.2" fill={themeStyle.patternColor} />
              </pattern>
            )}
          </defs>
          <rect width="100%" height="100%" fill={`url(#${patternId})`} />
        </svg>
        {themeStyle.cyber && (
          <svg
            width="100%"
            height="100%"
            viewBox="0 0 1080 1920"
            preserveAspectRatio="none"
            style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
          >
            <defs>
              <radialGradient id={`${patternId}-cybA`} cx="18%" cy="22%" r="48%">
                <stop offset="0%" stopColor={themeStyle.cyber.glowA} stopOpacity="0.32" />
                <stop offset="100%" stopColor={themeStyle.cyber.glowA} stopOpacity="0" />
              </radialGradient>
              <radialGradient id={`${patternId}-cybB`} cx="86%" cy="78%" r="52%">
                <stop offset="0%" stopColor={themeStyle.cyber.glowB} stopOpacity="0.30" />
                <stop offset="100%" stopColor={themeStyle.cyber.glowB} stopOpacity="0" />
              </radialGradient>
            </defs>
            {/* Soft airy dual-tone daylight cyber glow */}
            <rect width="1080" height="1920" fill={`url(#${patternId}-cybA)`} />
            <rect width="1080" height="1920" fill={`url(#${patternId}-cybB)`} />

            {/* Subtle perspective cyber horizon & floating circuit data lines */}
            {[
              { d: "M 0 260 L 140 260 L 210 330 L 210 720 L 90 840 L 90 1920", color: themeStyle.cyber.traceA },
              { d: "M 1080 340 L 940 340 L 860 420 L 860 1020 L 970 1130 L 970 1920", color: themeStyle.cyber.traceB },
              { d: "M 0 1480 L 190 1480 L 260 1410 L 820 1410 L 890 1480 L 1080 1480", color: themeStyle.cyber.traceA },
              { d: "M 160 0 L 160 180 L 240 260 L 840 260 L 920 180 L 920 0", color: themeStyle.cyber.traceB },
            ].map((trace, i) => {
              const dashOffset = ((frame * 3.5 + i * 310) % 2200) * -1;
              return (
                <g key={`cyb-trace-${i}`}>
                  <path
                    d={trace.d}
                    fill="none"
                    stroke={trace.color}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={0.14}
                  />
                  <path
                    d={trace.d}
                    fill="none"
                    stroke={trace.color}
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray="110 2090"
                    strokeDashoffset={dashOffset}
                    opacity={0.48}
                  />
                </g>
              );
            })}

            {/* Clean Cyber HUD corner brackets & micro telemetry */}
            <g stroke={themeStyle.cyber.hudInk} strokeWidth="3" fill="none" opacity={0.28}>
              <path d="M 36 110 L 36 62 L 84 62" />
              <path d="M 1044 110 L 1044 62 L 996 62" />
              <path d="M 36 1810 L 36 1858 L 84 1858" />
              <path d="M 1044 1810 L 1044 1858 L 996 1858" />
            </g>
            {/* Subtle cyber nodes */}
            {[
              [210, 330],
              [90, 840],
              [860, 420],
              [970, 1130],
              [260, 1410],
              [820, 1410],
            ].map(([cx, cy], idx) => (
              <g key={`cyb-node-${idx}`} opacity={0.34}>
                <circle cx={cx} cy={cy} r="7" fill="none" stroke={themeStyle.cyber!.traceA} strokeWidth="2.5" />
                <circle cx={cx} cy={cy} r="2.8" fill={themeStyle.cyber!.traceB} />
              </g>
            ))}
            {/* Soft horizontal scanline pulse */}
            <rect
              x="0"
              y={(frame * 4) % 1920}
              width="1080"
              height="3"
              fill={themeStyle.cyber.traceA}
              opacity={0.12}
            />
          </svg>
        )}
        {bgEffect === "growth_bars" && (
          <svg
            width="100%"
            height="100%"
            viewBox="0 0 1080 1920"
            preserveAspectRatio="none"
            style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
          >
            {[
              { x: 60, h: 240, delay: 0, color: "#CBD5E1" },
              { x: 205, h: 360, delay: 4, color: "#94A3B8" },
              { x: 350, h: 520, delay: 8, color: "#64748B" },
              { x: 495, h: 720, delay: 12, color: "#4E6351" },
              { x: 640, h: 980, delay: 16, color: "#10B981" },
              { x: 785, h: 1280, delay: 20, color: "#059669" },
              { x: 930, h: 1520, delay: 24, color: "#047857" },
            ].map((bar, idx) => {
              const grow = interpolate(frame, [bar.delay, bar.delay + 34], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: Easing.out(Easing.cubic),
              });
              const curH = bar.h * grow;
              return (
                <rect
                  key={idx}
                  x={bar.x}
                  y={1920 - curH}
                  width={108}
                  height={curH}
                  rx={16}
                  fill={bar.color}
                  opacity={0.26}
                />
              );
            })}
            <path
              d="M 110 1560 L 390 1320 L 680 940 L 960 360"
              fill="none"
              stroke="#10B981"
              strokeWidth="14"
              strokeLinecap="round"
              strokeDasharray="1600"
              strokeDashoffset={interpolate(frame, [8, 48], [1600, 0], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              })}
              opacity={0.45}
            />
          </svg>
        )}
        {bgEffect === "circuit_pulse" && (
          <svg
            width="100%"
            height="100%"
            viewBox="0 0 1080 1920"
            preserveAspectRatio="none"
            style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
          >
            <defs>
              <radialGradient id={`${patternId}-glow`} cx="50%" cy="55%" r="55%">
                <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.16" />
                <stop offset="55%" stopColor="#FACC15" stopOpacity="0.06" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect width="1080" height="1920" fill={`url(#${patternId}-glow)`} />
            {[
              { d: "M 0 320 L 220 320 L 320 420 L 320 760 L 180 900 L 180 1920", color: "#FDE047" },
              { d: "M 1080 280 L 860 280 L 760 380 L 760 820 L 900 960 L 900 1920", color: "#38BDF8" },
              { d: "M 0 1240 L 160 1240 L 280 1120 L 540 1120 L 660 1240 L 1080 1240", color: "#4ADE80" },
              { d: "M 540 0 L 540 240 L 420 360 L 420 1560 L 540 1680 L 540 1920", color: "#FDE047" },
              { d: "M 0 1680 L 260 1680 L 360 1580 L 720 1580 L 820 1680 L 1080 1680", color: "#38BDF8" },
            ].map((trace, i) => {
              const dashOffset = ((frame * 5 + i * 240) % 2400) * -1;
              return (
                <g key={i}>
                  <path
                    d={trace.d}
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={0.14}
                  />
                  <path
                    d={trace.d}
                    fill="none"
                    stroke={trace.color}
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray="140 2260"
                    strokeDashoffset={dashOffset}
                    opacity={0.62}
                  />
                </g>
              );
            })}
            {/* Subtle circuit via pads */}
            {[
              [220, 320],
              [320, 760],
              [860, 280],
              [760, 820],
              [280, 1120],
              [660, 1240],
              [360, 1580],
              [720, 1580],
            ].map(([cx, cy], idx) => (
              <g key={idx} opacity={0.32}>
                <circle cx={cx} cy={cy} r="10" fill="none" stroke="#FDE047" strokeWidth="3" />
                <circle cx={cx} cy={cy} r="4" fill="#FFFFFF" />
              </g>
            ))}
          </svg>
        )}
        {bgEffect === "line_area_chart" && (
          <svg
            width="100%"
            height="100%"
            viewBox="0 0 1080 1920"
            preserveAspectRatio="none"
            style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
          >
            <defs>
              <linearGradient id={`${patternId}-areaFill`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.30" />
                <stop offset="55%" stopColor="#10B981" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
              </linearGradient>
              <linearGradient id={`${patternId}-lineStroke`} x1="0" y1="1" x2="1" y2="0">
                <stop offset="0%" stopColor="#6366F1" />
                <stop offset="50%" stopColor="#0EA5E9" />
                <stop offset="100%" stopColor="#10B981" />
              </linearGradient>
            </defs>
            {/* Subtle horizontal dashed Y-axis guides */}
            {[420, 740, 1060, 1380, 1700].map((gy, idx) => (
              <line
                key={`guide-${idx}`}
                x1="40"
                y1={gy}
                x2="1040"
                y2={gy}
                stroke="#64748B"
                strokeWidth="2"
                strokeDasharray="10 14"
                opacity={0.16}
              />
            ))}
            {/* Area under smooth rising curve */}
            <path
              d="M 40 1660 C 210 1640, 290 1490, 420 1380 C 560 1260, 640 1020, 780 820 C 890 660, 960 440, 1040 310 L 1040 1920 L 40 1920 Z"
              fill={`url(#${patternId}-areaFill)`}
              opacity={interpolate(frame, [4, 42], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
            />
            {/* Animated smooth spline line */}
            <path
              d="M 40 1660 C 210 1640, 290 1490, 420 1380 C 560 1260, 640 1020, 780 820 C 890 660, 960 440, 1040 310"
              fill="none"
              stroke={`url(#${patternId}-lineStroke)`}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray="2200"
              strokeDashoffset={interpolate(frame, [2, 48], [2200, 0], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: Easing.out(Easing.cubic),
              })}
              opacity={0.52}
            />
            {/* Milestone dots along curve */}
            {[
              { x: 240, y: 1560, delay: 12, color: "#6366F1" },
              { x: 420, y: 1380, delay: 20, color: "#0EA5E9" },
              { x: 780, y: 820, delay: 32, color: "#14B8A6" },
              { x: 1000, y: 375, delay: 42, color: "#10B981" },
            ].map((pt, idx) => {
              const pop = interpolate(frame, [pt.delay, pt.delay + 12], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              });
              return (
                <g key={`pt-${idx}`} opacity={pop * 0.65}>
                  <circle cx={pt.x} cy={pt.y} r={26 * pop} fill={pt.color} opacity={0.18} />
                  <circle cx={pt.x} cy={pt.y} r={11 * pop} fill="#FFFFFF" stroke={pt.color} strokeWidth="5" />
                </g>
              );
            })}
          </svg>
        )}
        {bgEffect === "donut_chart" && (
          <svg
            width="100%"
            height="100%"
            viewBox="0 0 1080 1920"
            preserveAspectRatio="none"
            style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
          >
            {/* Large translucent artistic Donut Chart centered cleanly behind content */}
            <g transform="translate(540, 1040)">
              {/* Outer concentric calibration ring */}
              <circle r="445" fill="none" stroke="#64748B" strokeWidth="2.5" strokeDasharray="6 14" opacity={0.22} />
              <circle r="245" fill="none" stroke="#64748B" strokeWidth="2" strokeDasharray="4 10" opacity={0.18} />
              {[
                { color: "#10B981", pct: 0.36, offset: 0, delay: 4 },
                { color: "#0EA5E9", pct: 0.27, offset: 0.38, delay: 12 },
                { color: "#8B5CF6", pct: 0.21, offset: 0.67, delay: 20 },
                { color: "#F59E0B", pct: 0.10, offset: 0.90, delay: 28 },
              ].map((seg, idx) => {
                const R = 345;
                const C = 2 * Math.PI * R;
                const prog = interpolate(frame, [seg.delay, seg.delay + 30], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                  easing: Easing.out(Easing.cubic),
                });
                const arcLen = C * seg.pct * prog;
                const rot = seg.offset * 360 - 90 + frame * 0.08;
                return (
                  <circle
                    key={`donut-seg-${idx}`}
                    r={R}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="92"
                    strokeLinecap="round"
                    strokeDasharray={`${arcLen} ${C}`}
                    transform={`rotate(${rot})`}
                    opacity={0.22}
                  />
                );
              })}
            </g>
          </svg>
        )}
        {bgEffect === "pie_radar_chart" && (
          <svg
            width="100%"
            height="100%"
            viewBox="0 0 1080 1920"
            preserveAspectRatio="none"
            style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
          >
            <g transform="translate(540, 1020)">
              {/* Concentric radar rings */}
              {[150, 270, 390, 500].map((r, idx) => (
                <circle
                  key={`rr-${idx}`}
                  r={r}
                  fill="none"
                  stroke="#0EA5E9"
                  strokeWidth="2"
                  strokeDasharray={idx % 2 === 0 ? "none" : "8 10"}
                  opacity={0.16}
                />
              ))}
              {/* Crosshair axes */}
              <line x1="-510" y1="0" x2="510" y2="0" stroke="#64748B" strokeWidth="1.5" opacity={0.14} />
              <line x1="0" y1="-510" x2="0" y2="510" stroke="#64748B" strokeWidth="1.5" opacity={0.14} />
              {/* Polar Pie Wedges expanding smoothly */}
              {[
                { start: -90, end: -18, r: 430, color: "#0EA5E9", delay: 4 },
                { start: -14, end: 52, r: 360, color: "#10B981", delay: 10 },
                { start: 56, end: 132, r: 460, color: "#8B5CF6", delay: 16 },
                { start: 136, end: 205, r: 310, color: "#F59E0B", delay: 22 },
                { start: 209, end: 266, r: 390, color: "#EC4899", delay: 28 },
              ].map((w, idx) => {
                const grow = interpolate(frame, [w.delay, w.delay + 26], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                  easing: Easing.out(Easing.cubic),
                });
                const rr = w.r * grow;
                const a1 = (w.start * Math.PI) / 180;
                const a2 = (w.end * Math.PI) / 180;
                const x1 = Math.cos(a1) * rr;
                const y1 = Math.sin(a1) * rr;
                const x2 = Math.cos(a2) * rr;
                const y2 = Math.sin(a2) * rr;
                const d = `M 0 0 L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${rr.toFixed(1)} ${rr.toFixed(1)} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z`;
                return (
                  <path
                    key={`wedge-${idx}`}
                    d={d}
                    fill={w.color}
                    stroke={w.color}
                    strokeWidth="3"
                    fillOpacity={0.17}
                    strokeOpacity={0.34}
                  />
                );
              })}
              <circle r="22" fill="#FFFFFF" stroke="#0EA5E9" strokeWidth="5" opacity={0.55} />
            </g>
          </svg>
        )}
        {(bgEffect === "robot_blueprint" ||
          bgEffect === "robot_blueprint_front" ||
          bgEffect === "robot_blueprint_side") && (
          <AbsoluteFill
            style={{
              justifyContent: "center",
              alignItems: "center",
              pointerEvents: "none",
              opacity: 0.19,
              mixBlendMode: "multiply",
              transform: `translateY(${Math.sin(frame * 0.03) * 8}px) scale(1.04)`,
            }}
          >
            <Img
              src={staticFile(
                bgEffect === "robot_blueprint_side"
                  ? "images/blueprint_robot_side.jpg"
                  : "images/blueprint_robot_front.jpg"
              )}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                filter: "contrast(1.12)",
              }}
            />
          </AbsoluteFill>
        )}
        {backgroundLayer}
      </AbsoluteFill>

      <AbsoluteFill
        style={{
          transform: `translate(${basePanX * 0.7 + shakeX * 0.7}px, ${
            basePanY * 0.7 + shakeY * 0.7
          }px) scale(${midScale * midExitScale})`,
          transformOrigin: "center center",
          filter: midExitBlur > 0.1 ? `blur(${midExitBlur.toFixed(1)}px)` : undefined,
        }}
      >
        {midgroundLayer}
      </AbsoluteFill>

      <AbsoluteFill
        style={{
          transform: `translate(${basePanX + shakeX}px, ${basePanY + shakeY}px) scale(${fgScale})`,
          transformOrigin: "center center",
        }}
      >
        {foregroundLayer}
      </AbsoluteFill>

      <AbsoluteFill
        style={{
          background:
            theme === "dark" || theme === "sage"
              ? "radial-gradient(circle at center, transparent 60%, rgba(0, 0, 0, 0.35) 100%)"
              : "radial-gradient(circle at center, transparent 62%, rgba(0, 0, 0, 0.07) 100%)",
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};
