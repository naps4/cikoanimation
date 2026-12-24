import React from "react";
import {
  Audio,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { loadFont } from "@remotion/google-fonts/Montserrat";

const { fontFamily: montserratFont } = loadFont("normal", {
  weights: ["700", "900"],
  subsets: ["latin"],
});

export type PropType =
  | "lightbulb"
  | "airplane"
  | "chart_up"
  | "question_mark"
  | "warning_sign"
  | "target"
  | "clock"
  | "money"
  | "brain"
  | "rocket"
  | "shield"
  | "heart"
  | "stars_moon"
  | "space_shuttle"
  | "satellite"
  | "computer"
  | "cyberpunk_robot"
  | "gadgets"
  | "radio_wave"
  | "radar_dish"
  | "before_after_chart"
  | "radial_gauge"
  | "sparkline_card"
  | "donut_metric_card"
  | "lottie_fx"
  | "stat_card"
  | "custom_image";

export type PropEntrance = "pop" | "slide_up" | "slide_left" | "drop";
export type ImageFrameStyle =
  | "polaroid"
  | "tape"
  | "sticker"
  | "circle"
  | "cutout"
  | "browser_window"
  | "filmstrip"
  | "ticket_stub"
  | "stacked_photo"
  | "news_clipping";

export interface AnimatedPropProps {
  type: PropType;
  x?: number;
  y?: number;
  scale?: number;
  rotation?: number;
  zIndex?: number;
  frameStyle?: ImageFrameStyle;
  delayFrames?: number;
  entrance?: PropEntrance;
  color?: string;
  accentColor?: string;
  playSfx?: boolean;
  sfxFile?: string;
  floatAnimation?: boolean;
  label?: string;
  value?: number;
  suffix?: string;
  imageSrc?: string;
  beforeLabel?: string;
  afterLabel?: string;
  beforeValue?: number;
  afterValue?: number;
}

export const AnimatedProp: React.FC<AnimatedPropProps> = ({
  type,
  x = 540,
  y = 650,
  scale = 1,
  rotation = 0,
  zIndex,
  frameStyle = "polaroid",
  delayFrames = 0,
  entrance = "pop",
  color = "#38BDF8",
  accentColor = "#F59E0B",
  playSfx = true,
  sfxFile = "sfx/pop.mp3",
  floatAnimation = true,
  label = "STAT",
  value = 100,
  suffix = "%",
  imageSrc,
  beforeLabel = "Before",
  afterLabel = "After",
  beforeValue = 28,
  afterValue = 98,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const localFrame = frame - delayFrames;
  if (localFrame < 0) {
    return null;
  }

  const entranceSpring = spring({
    frame: localFrame,
    fps,
    config: { damping: 11, stiffness: 210, mass: 0.7 },
  });

  let translateX = 0;
  let translateY = 0;
  let currentScale = scale;

  if (entrance === "pop") {
    currentScale = interpolate(entranceSpring, [0, 1], [0, scale]);
  } else if (entrance === "slide_up") {
    translateY = interpolate(entranceSpring, [0, 1], [90, 0]);
    currentScale = interpolate(entranceSpring, [0, 1], [0.85, scale]);
  } else if (entrance === "slide_left") {
    translateX = interpolate(entranceSpring, [0, 1], [140, 0]);
  } else if (entrance === "drop") {
    translateY = interpolate(entranceSpring, [0, 1], [-140, 0]);
  }

  const phase = ((x * 0.017 + y * 0.013) % (Math.PI * 2));
  const floatOffsetY = floatAnimation ? Math.sin(localFrame * 0.10 + phase) * 7 : 0;
  const floatRotate = floatAnimation ? Math.sin(localFrame * 0.065 + phase) * 2.5 : 0;
  const totalRotate = rotation + floatRotate;
  const opacity = interpolate(localFrame, [0, 6], [0, 1], { extrapolateRight: "clamp" });

  // Internal animation helpers
  const pulse = (Math.sin(localFrame * 0.22) + 1) / 2;
  const wave1 = (localFrame % 45) / 45;
  const wave2 = ((localFrame + 15) % 45) / 45;
  const wave3 = ((localFrame + 30) % 45) / 45;

  const renderContent = () => {
    if (type === "lottie_fx") {
      // Crisp 100% deterministic Remotion SVG micro-animations (never renders broken blue boxes)
      const t = (localFrame % 60) / 60;
      if (label === "pulse_radar") {
        const r1 = 18 + t * 62;
        const o1 = Math.max(0, 1 - t);
        const t2 = ((localFrame + 30) % 60) / 60;
        const r2 = 18 + t2 * 62;
        const o2 = Math.max(0, 1 - t2);
        return (
          <svg width="170" height="170" viewBox="0 0 170 170" style={{ pointerEvents: "none" }}>
            <circle cx="85" cy="85" r={r1} fill="none" stroke="#0EA5E9" strokeWidth="4.5" opacity={o1 * 0.85} />
            <circle cx="85" cy="85" r={r2} fill="none" stroke="#8B5CF6" strokeWidth="4" opacity={o2 * 0.8} />
            <circle cx="85" cy="85" r="11" fill="#0EA5E9" stroke="#101A30" strokeWidth="3" />
          </svg>
        );
      }
      const rot = localFrame * 2.5;
      const sc = 0.85 + 0.2 * Math.sin(localFrame * 0.14);
      return (
        <svg width="160" height="160" viewBox="0 0 160 160" style={{ pointerEvents: "none" }}>
          <g transform={`translate(80 80) rotate(${rot}) scale(${sc})`}>
            <path
              d="M 0 -42 L 11 -11 L 42 0 L 11 11 L 0 42 L -11 11 L -42 0 L -11 -11 Z"
              fill="#F59E0B"
              stroke="#101A30"
              strokeWidth="4"
              strokeLinejoin="round"
            />
          </g>
          <g transform={`translate(128 38) rotate(${-rot * 1.2}) scale(0.55)`}>
            <path
              d="M 0 -30 L 8 -8 L 30 0 L 8 8 L 0 30 L -8 8 L -30 0 L -8 -8 Z"
              fill="#10B981"
              stroke="#101A30"
              strokeWidth="4"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      );
    }

    if (type === "radial_gauge") {
      // Speedometer / Semi-circular Arc Gauge Performance Card
      const sweep = interpolate(localFrame, [6, 36], [0, Math.min(1, afterValue / 100)], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      const r = 74;
      const semiLen = Math.PI * r;
      const mult = beforeValue > 0 ? (afterValue / beforeValue).toFixed(1) : "3.5";
      return (
        <div
          style={{
            width: 340,
            backgroundColor: "#FFFFFF",
            border: "3px solid #111111",
            borderRadius: 22,
            padding: "16px 20px 14px",
            boxShadow: "0px 7px 0px #111111",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 6,
          }}
        >
          <div
            style={{
              width: "100%",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span style={{ fontFamily: montserratFont, fontSize: 16, fontWeight: 900, color: "#111111" }}>
              {label || "SPEED GAUGE"}
            </span>
            <span
              style={{
                fontFamily: montserratFont,
                fontSize: 13,
                fontWeight: 900,
                backgroundColor: "#DCFCE7",
                color: "#047857",
                padding: "3px 9px",
                borderRadius: 999,
              }}
            >
              PEAK ⚡
            </span>
          </div>
          <svg width="210" height="122" viewBox="0 0 210 122">
            <defs>
              <linearGradient id="rg-grad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#F59E0B" />
                <stop offset="50%" stopColor="#10B981" />
                <stop offset="100%" stopColor="#0EA5E9" />
              </linearGradient>
            </defs>
            {/* Background semi-circle track */}
            <path
              d="M 31 106 A 74 74 0 0 1 179 106"
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="18"
              strokeLinecap="round"
            />
            {/* Animated colored arc */}
            <path
              d="M 31 106 A 74 74 0 0 1 179 106"
              fill="none"
              stroke="url(#rg-grad)"
              strokeWidth="18"
              strokeLinecap="round"
              strokeDasharray={`${semiLen * sweep} ${semiLen}`}
            />
            <text
              x="105"
              y="92"
              textAnchor="middle"
              fontFamily={montserratFont}
              fontSize="30"
              fontWeight="900"
              fill="#0F172A"
            >
              {mult}x⚡
            </text>
            <text
              x="105"
              y="114"
              textAnchor="middle"
              fontFamily={montserratFont}
              fontSize="13"
              fontWeight="700"
              fill="#64748B"
            >
              {afterLabel}
            </text>
          </svg>
          <div style={{ width: "100%", display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 700, color: "#475569", fontFamily: montserratFont }}>
            <span>{beforeLabel}: {beforeValue}%</span>
            <span style={{ color: "#059669" }}>{afterLabel}: {afterValue}%</span>
          </div>
        </div>
      );
    }

    if (type === "sparkline_card") {
      // Mini Rising Area/Spline Trend Performance Card
      const drawProg = interpolate(localFrame, [4, 34], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      const deltaPct = beforeValue > 0 ? Math.round(((afterValue - beforeValue) / beforeValue) * 100) : 250;
      return (
        <div
          style={{
            width: 350,
            backgroundColor: "#FFFFFF",
            border: "3px solid #111111",
            borderRadius: 22,
            padding: "16px 20px",
            boxShadow: "0px 7px 0px #111111",
            display: "flex",
            flexDirection: "column",
            gap: 8,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontFamily: montserratFont, fontSize: 16, fontWeight: 900, color: "#111111" }}>
              {label || "GROWTH TREND"}
            </span>
            <span
              style={{
                fontFamily: montserratFont,
                fontSize: 14,
                fontWeight: 900,
                backgroundColor: "#DBEAFE",
                color: "#0369A1",
                padding: "3px 10px",
                borderRadius: 999,
              }}
            >
              +{deltaPct}% ▲
            </span>
          </div>
          <svg width="306" height="96" viewBox="0 0 306 96">
            <defs>
              <linearGradient id="sp-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            <line x1="0" y1="24" x2="306" y2="24" stroke="#E2E8F0" strokeWidth="1.5" strokeDasharray="4 5" />
            <line x1="0" y1="60" x2="306" y2="60" stroke="#E2E8F0" strokeWidth="1.5" strokeDasharray="4 5" />
            <path
              d="M 8 82 C 62 78, 92 66, 140 54 C 188 42, 224 30, 294 12 L 294 92 L 8 92 Z"
              fill="url(#sp-area)"
              opacity={drawProg}
            />
            <path
              d="M 8 82 C 62 78, 92 66, 140 54 C 188 42, 224 30, 294 12"
              fill="none"
              stroke="#0284C7"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray="360"
              strokeDashoffset={360 * (1 - drawProg)}
            />
            <circle cx="294" cy="12" r={10 * drawProg} fill="#0EA5E9" opacity={0.28} />
            <circle cx="294" cy="12" r={5.5 * drawProg} fill="#FFFFFF" stroke="#0284C7" strokeWidth="3" />
          </svg>
          <div style={{ display: "flex", justifyContent: "space-between", fontFamily: montserratFont, fontSize: 13, fontWeight: 700, color: "#64748B" }}>
            <span>{beforeLabel}</span>
            <span style={{ color: "#0284C7", fontWeight: 900 }}>{afterLabel}</span>
          </div>
        </div>
      );
    }

    if (type === "donut_metric_card") {
      // Compact Donut Ring Progress + Stacked Metric Breakdown Card
      const prog = interpolate(localFrame, [4, 34], [0, Math.min(1, afterValue / 100)], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      const r = 42;
      const C = 2 * Math.PI * r;
      const shownPct = Math.round(afterValue * interpolate(localFrame, [4, 34], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
      return (
        <div
          style={{
            width: 360,
            backgroundColor: "#FFFFFF",
            border: "3px solid #111111",
            borderRadius: 22,
            padding: "16px 20px",
            boxShadow: "0px 7px 0px #111111",
            display: "flex",
            alignItems: "center",
            gap: 18,
          }}
        >
          <svg width="108" height="108" viewBox="0 0 108 108" style={{ flexShrink: 0 }}>
            <circle cx="54" cy="54" r={r} fill="none" stroke="#E2E8F0" strokeWidth="14" />
            <circle
              cx="54"
              cy="54"
              r={r}
              fill="none"
              stroke="#8B5CF6"
              strokeWidth="14"
              strokeLinecap="round"
              strokeDasharray={`${C * prog} ${C}`}
              transform="rotate(-90 54 54)"
            />
            <text
              x="54"
              y="60"
              textAnchor="middle"
              fontFamily={montserratFont}
              fontSize="22"
              fontWeight="900"
              fill="#0F172A"
            >
              {shownPct}%
            </text>
          </svg>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, flex: 1 }}>
            <div style={{ fontFamily: montserratFont, fontSize: 16, fontWeight: 900, color: "#111111" }}>
              {label || "EFISIENSI CHIP"}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: montserratFont, fontSize: 14, fontWeight: 700, color: "#64748B" }}>
              <span style={{ width: 10, height: 10, borderRadius: "50%", backgroundColor: "#CBD5E1" }} />
              <span>{beforeLabel}: {beforeValue}%</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: montserratFont, fontSize: 15, fontWeight: 900, color: "#6D28D9" }}>
              <span style={{ width: 10, height: 10, borderRadius: "50%", backgroundColor: "#8B5CF6" }} />
              <span>{afterLabel}: {afterValue}%</span>
            </div>
          </div>
        </div>
      );
    }

    if (type === "before_after_chart") {
      const barGrow = interpolate(localFrame, [6, 36], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      const bPct = Math.max(10, Math.min(100, beforeValue)) * barGrow;
      const aPct = Math.max(10, Math.min(100, afterValue)) * barGrow;
      return (
        <div
          style={{
            width: 310,
            backgroundColor: "#FFFFFF",
            border: "3px solid #111111",
            borderRadius: 20,
            padding: "16px 20px",
            boxShadow: "0px 6px 0px #111111",
            fontFamily: montserratFont,
            color: "#111111",
          }}
        >
          <div style={{ fontSize: 16, fontWeight: 900, marginBottom: 12, letterSpacing: "0.3px" }}>
            {label !== "STAT" ? label : "PERFORMA"}
          </div>
          <div style={{ marginBottom: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14, fontWeight: 700, marginBottom: 4 }}>
              <span>{beforeLabel}</span>
              <span style={{ color: "#64748B" }}>{Math.round(beforeValue)}%</span>
            </div>
            <div style={{ height: 18, backgroundColor: "#E2E8F0", borderRadius: 8, overflow: "hidden" }}>
              <div style={{ width: `${bPct}%`, height: "100%", backgroundColor: "#94A3B8", borderRadius: 8 }} />
            </div>
          </div>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14, fontWeight: 900, marginBottom: 4 }}>
              <span>{afterLabel}</span>
              <span style={{ color: "#059669" }}>3.5× ⚡</span>
            </div>
            <div style={{ height: 18, backgroundColor: "#E2E8F0", borderRadius: 8, overflow: "hidden" }}>
              <div style={{ width: `${aPct}%`, height: "100%", backgroundColor: "#10B981", borderRadius: 8 }} />
            </div>
          </div>
        </div>
      );
    }

    if (type === "custom_image" && imageSrc) {
      const resolvedSrc = imageSrc.startsWith("http") ? imageSrc : staticFile(imageSrc);

      if (frameStyle === "sticker") {
        return (
          <div
            style={{
              backgroundColor: "#FFFFFF",
              border: "5px solid #FFFFFF",
              borderRadius: 34,
              padding: 12,
              boxShadow: "0px 8px 22px rgba(0,0,0,0.28), 0px 0px 0px 3px #111111",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Img
              src={resolvedSrc}
              style={{
                width: 155,
                height: 155,
                objectFit: "contain",
                borderRadius: 22,
              }}
            />
            {label && label !== "STAT" && (
              <div
                style={{
                  backgroundColor: "#111111",
                  color: "#FFFFFF",
                  fontFamily: montserratFont,
                  fontSize: 16,
                  fontWeight: 900,
                  padding: "3px 12px",
                  borderRadius: 999,
                  letterSpacing: "0.3px",
                  whiteSpace: "nowrap",
                }}
              >
                {label}
              </div>
            )}
          </div>
        );
      }

      if (frameStyle === "cutout") {
        // Die-cut rembg transparent PNG sticker with zero box frame & soft drop shadow
        return (
          <div
            style={{
              position: "relative",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            <Img
              src={resolvedSrc}
              style={{
                width: 245,
                height: 245,
                objectFit: "contain",
                filter: "drop-shadow(0px 10px 16px rgba(15, 23, 42, 0.28))",
              }}
            />
            {label && label !== "STAT" && (
              <div
                style={{
                  marginTop: -12,
                  backgroundColor: "#FFFFFF",
                  color: "#111111",
                  border: "3px solid #111111",
                  boxShadow: "0px 4px 0px #111111",
                  fontFamily: montserratFont,
                  fontSize: 18,
                  fontWeight: 900,
                  padding: "4px 14px",
                  borderRadius: 999,
                  whiteSpace: "nowrap",
                }}
              >
                {label}
              </div>
            )}
          </div>
        );
      }

      if (frameStyle === "browser_window") {
        return (
          <div
            style={{
              backgroundColor: "#FFFFFF",
              border: "3.5px solid #101A30",
              borderRadius: 18,
              overflow: "hidden",
              boxShadow: "6px 7px 0px #101A30",
              width: 285,
            }}
          >
            <div
              style={{
                backgroundColor: "#101A30",
                padding: "8px 12px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div style={{ display: "flex", gap: 6 }}>
                <span style={{ width: 10, height: 10, borderRadius: "50%", backgroundColor: "#F87171" }} />
                <span style={{ width: 10, height: 10, borderRadius: "50%", backgroundColor: "#FBBF24" }} />
                <span style={{ width: 10, height: 10, borderRadius: "50%", backgroundColor: "#34D399" }} />
              </div>
              <span
                style={{
                  color: "#E2E8F0",
                  fontFamily: montserratFont,
                  fontSize: 13,
                  fontWeight: 700,
                  maxWidth: 180,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {label && label !== "STAT" ? label : "preview.png"}
              </span>
            </div>
            <div style={{ padding: 8, backgroundColor: "#F8FAFC" }}>
              <Img
                src={resolvedSrc}
                style={{
                  width: 263,
                  height: 192,
                  objectFit: "cover",
                  objectPosition: "center 25%",
                  borderRadius: 10,
                  display: "block",
                }}
              />
            </div>
          </div>
        );
      }

      if (frameStyle === "filmstrip") {
        return (
          <div
            style={{
              backgroundColor: "#18181B",
              border: "3.5px solid #09090B",
              borderRadius: 14,
              padding: "10px 12px",
              boxShadow: "6px 8px 0px rgba(16,26,48,0.85)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 8,
            }}
          >
            <div style={{ width: 265, display: "flex", justifyContent: "space-between", padding: "0 4px" }}>
              {[0, 1, 2, 3, 4, 5, 6].map((h) => (
                <span key={`ft-${h}`} style={{ width: 18, height: 11, borderRadius: 3, backgroundColor: "#F8FAFC" }} />
              ))}
            </div>
            <Img
              src={resolvedSrc}
              style={{
                width: 265,
                height: 185,
                objectFit: "cover",
                objectPosition: "center 25%",
                borderRadius: 6,
                border: "2px solid #3F3F46",
              }}
            />
            <div style={{ width: 265, display: "flex", justifyContent: "space-between", padding: "0 4px" }}>
              {[0, 1, 2, 3, 4, 5, 6].map((h) => (
                <span key={`fb-${h}`} style={{ width: 18, height: 11, borderRadius: 3, backgroundColor: "#F8FAFC" }} />
              ))}
            </div>
            {label && label !== "STAT" && (
              <div
                style={{
                  color: "#F5DC5A",
                  fontFamily: montserratFont,
                  fontSize: 16,
                  fontWeight: 900,
                  letterSpacing: "0.04em",
                  whiteSpace: "nowrap",
                }}
              >
                {label}
              </div>
            )}
          </div>
        );
      }

      if (frameStyle === "ticket_stub") {
        return (
          <div
            style={{
              position: "relative",
              backgroundColor: "#FFFDF5",
              border: "3.5px solid #101A30",
              borderRadius: 18,
              padding: "10px 12px 12px",
              boxShadow: "6px 7px 0px #101A30",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              width: 290,
            }}
          >
            <Img
              src={resolvedSrc}
              style={{
                width: 262,
                height: 188,
                objectFit: "cover",
                objectPosition: "center 25%",
                borderRadius: 10,
                border: "2px solid rgba(16,26,48,0.15)",
              }}
            />
            <div
              style={{
                width: "100%",
                borderTop: "2.5px dashed #101A30",
                margin: "10px 0 8px",
              }}
            />
            <div
              style={{
                width: "100%",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "0 4px",
              }}
            >
              <span
                style={{
                  fontFamily: montserratFont,
                  fontSize: 16,
                  fontWeight: 900,
                  color: "#101A30",
                  whiteSpace: "nowrap",
                }}
              >
                {label && label !== "STAT" ? label : "ARSIP"}
              </span>
              <span
                style={{
                  backgroundColor: "#F5DC5A",
                  color: "#101A30",
                  border: "2px solid #101A30",
                  borderRadius: 6,
                  padding: "2px 7px",
                  fontFamily: montserratFont,
                  fontSize: 12,
                  fontWeight: 900,
                }}
              >
                NO.01
              </span>
            </div>
          </div>
        );
      }

      if (frameStyle === "stacked_photo") {
        return (
          <div style={{ position: "relative", width: 292, height: 266 }}>
            <div
              style={{
                position: "absolute",
                inset: 0,
                backgroundColor: "#F5DC5A",
                border: "3.5px solid #101A30",
                borderRadius: 20,
                transform: "translate(10px, -8px) rotate(4.5deg)",
              }}
            />
            <div
              style={{
                position: "absolute",
                inset: 0,
                backgroundColor: "#CBD5E1",
                border: "3.5px solid #101A30",
                borderRadius: 20,
                transform: "translate(-7px, 6px) rotate(-3.5deg)",
              }}
            />
            <div
              style={{
                position: "relative",
                width: "100%",
                height: "100%",
                backgroundColor: "#FFFFFF",
                border: "3.5px solid #101A30",
                borderRadius: 20,
                padding: "10px 10px 12px",
                boxShadow: "0px 10px 24px rgba(16,26,48,0.18)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Img
                src={resolvedSrc}
                style={{
                  width: 264,
                  height: 196,
                  objectFit: "cover",
                  objectPosition: "center 25%",
                  borderRadius: 12,
                }}
              />
              {label && label !== "STAT" && (
                <div
                  style={{
                    fontFamily: montserratFont,
                    fontSize: 17,
                    fontWeight: 900,
                    color: "#101A30",
                    whiteSpace: "nowrap",
                  }}
                >
                  {label}
                </div>
              )}
            </div>
          </div>
        );
      }

      if (frameStyle === "news_clipping") {
        return (
          <div
            style={{
              backgroundColor: "#FAF7EE",
              border: "3px solid #101A30",
              borderRadius: 8,
              padding: "10px 12px 12px",
              boxShadow: "5px 6px 0px #101A30",
              width: 288,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            <div
              style={{
                width: "100%",
                display: "flex",
                justifyContent: "space-between",
                borderBottom: "2.5px double #101A30",
                paddingBottom: 4,
                marginBottom: 8,
                fontFamily: montserratFont,
                fontSize: 11,
                fontWeight: 900,
                color: "#101A30",
                letterSpacing: "0.08em",
              }}
            >
              <span>ARSIP HARIAN</span>
              <span>@THEENGINEER</span>
            </div>
            <Img
              src={resolvedSrc}
              style={{
                width: 260,
                height: 185,
                objectFit: "cover",
                objectPosition: "center 25%",
                borderRadius: 4,
                border: "1.5px solid #101A30",
              }}
            />
            {label && label !== "STAT" && (
              <div
                style={{
                  marginTop: 8,
                  fontFamily: "Georgia, serif",
                  fontStyle: "italic",
                  fontSize: 18,
                  fontWeight: 700,
                  color: "#101A30",
                  textAlign: "center",
                  whiteSpace: "nowrap",
                }}
              >
                {label}
              </div>
            )}
          </div>
        );
      }

      if (frameStyle === "circle") {
        return (
          <div
            style={{
              position: "relative",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            <div
              style={{
                width: 196,
                height: 196,
                borderRadius: "50%",
                backgroundColor: "#FFFFFF",
                border: "4px solid #111111",
                padding: 6,
                boxShadow: "0px 7px 0px #111111",
                overflow: "hidden",
              }}
            >
              <Img
                src={resolvedSrc}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  borderRadius: "50%",
                }}
              />
            </div>
            {label && label !== "STAT" && (
              <div
                style={{
                  marginTop: -18,
                  backgroundColor: "#FFFFFF",
                  color: "#111111",
                  border: "3px solid #111111",
                  boxShadow: "0px 4px 0px #111111",
                  fontFamily: montserratFont,
                  fontSize: 18,
                  fontWeight: 900,
                  padding: "4px 14px",
                  borderRadius: 999,
                  whiteSpace: "nowrap",
                }}
              >
                {label}
              </div>
            )}
          </div>
        );
      }

      return (
        <div
          style={{
            position: "relative",
            backgroundColor: "#FFFFFF",
            border: "3px solid #111111",
            borderRadius: 20,
            padding: 10,
            boxShadow: "0px 6px 0px #111111",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 8,
          }}
        >
          {frameStyle === "tape" && (
            <div
              style={{
                position: "absolute",
                top: -15,
                left: "50%",
                width: 78,
                height: 26,
                transform: "translateX(-50%) rotate(-3deg)",
                backgroundColor: "rgba(253, 224, 71, 0.82)",
                border: "2px solid rgba(17, 17, 17, 0.25)",
                borderRadius: 4,
                boxShadow: "0px 2px 4px rgba(0,0,0,0.12)",
              }}
            />
          )}
          <Img
            src={resolvedSrc}
            style={{
              width: 265,
              height: 205,
              objectFit: "cover",
              objectPosition: "center 25%",
              borderRadius: 12,
              border: "2px solid #E5E7EB",
            }}
          />
          {label && label !== "STAT" && (
            <div
              style={{
                fontFamily: montserratFont,
                fontSize: 20,
                fontWeight: 900,
                color: "#111111",
                paddingBottom: 2,
              }}
            >
              {label}
            </div>
          )}
        </div>
      );
    }

    if (type === "stat_card") {
      const countProgress = interpolate(localFrame, [4, 38], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      const displayValue = Math.round(value * countProgress);
      return (
        <div
          style={{
            minWidth: 260,
            padding: "22px 32px",
            borderRadius: 24,
            backgroundColor: "#1E293B",
            border: `5px solid ${color}`,
            textAlign: "center",
            fontFamily: montserratFont,
            color: "#FFFFFF",
          }}
        >
          <div style={{ fontSize: 64, fontWeight: 900, color: accentColor, lineHeight: 1.05 }}>
            {displayValue}
            {suffix}
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, opacity: 0.9, marginTop: 6 }}>{label}</div>
        </div>
      );
    }

    return (
      <svg width="200" height="200" viewBox="0 0 200 200" overflow="visible">
        {renderIcon()}
      </svg>
    );
  };

  const renderIcon = () => {
    switch (type) {
      case "stars_moon":
        return (
          <g>
            {/* Crescent Moon */}
            <path
              d="M112 42 A52 52 0 1 0 158 128 A40 40 0 1 1 112 42 Z"
              fill="#FDE047"
              stroke="#111111"
              strokeWidth="5"
              strokeLinejoin="round"
            />
            {/* Twinkling Stars */}
            <g opacity={0.4 + pulse * 0.6} transform={`translate(148, 52) scale(${0.8 + pulse * 0.35})`}>
              <path d="M0 -16 L4 -4 L16 0 L4 4 L0 16 L-4 4 L-16 0 L-4 -4 Z" fill="#F59E0B" stroke="#111111" strokeWidth="2.5" />
            </g>
            <g opacity={1 - pulse * 0.55} transform={`translate(46, 56) scale(${1.1 - pulse * 0.3})`}>
              <path d="M0 -11 L3 -3 L11 0 L3 3 L0 11 L-3 3 L-11 0 L-3 -3 Z" fill="#38BDF8" stroke="#111111" strokeWidth="2" />
            </g>
            <circle cx="158" cy="100" r={4 + pulse * 2} fill="#FFFFFF" stroke="#111111" strokeWidth="2" />
          </g>
        );

      case "space_shuttle":
        return (
          <g transform="rotate(-22 100 100)">
            {/* External Tank & Boosters */}
            <rect x="86" y="34" width="28" height="114" rx="14" fill="#F97316" stroke="#111111" strokeWidth="4.5" />
            <rect x="68" y="54" width="14" height="96" rx="7" fill="#E2E8F0" stroke="#111111" strokeWidth="4" />
            <rect x="118" y="54" width="14" height="96" rx="7" fill="#E2E8F0" stroke="#111111" strokeWidth="4" />
            {/* Orbiter Wings & Body */}
            <polygon points="100,48 156,144 44,144" fill="#FFFFFF" stroke="#111111" strokeWidth="5" strokeLinejoin="round" />
            <path d="M88 64 C88 46, 112 46, 112 64 L112 142 L88 142 Z" fill="#F8FAFC" stroke="#111111" strokeWidth="4.5" />
            <rect x="93" y="64" width="14" height="10" rx="3" fill="#0F172A" />
            {/* Animated Exhaust Flame */}
            <polygon
              points={`84,148 116,148 100,${172 + pulse * 18}`}
              fill="#FACC15"
              stroke="#EF4444"
              strokeWidth="3"
            />
          </g>
        );

      case "satellite":
        return (
          <g transform={`rotate(${-14 + Math.sin(localFrame * 0.08) * 6} 100 100)`}>
            {/* Solar Panels */}
            <rect x="16" y="76" width="54" height="44" rx="4" fill="#2563EB" stroke="#111111" strokeWidth="4.5" />
            <line x1="34" y1="76" x2="34" y2="120" stroke="#93C5FD" strokeWidth="2.5" />
            <line x1="52" y1="76" x2="52" y2="120" stroke="#93C5FD" strokeWidth="2.5" />
            <line x1="16" y1="98" x2="70" y2="98" stroke="#93C5FD" strokeWidth="2.5" />

            <rect x="130" y="76" width="54" height="44" rx="4" fill="#2563EB" stroke="#111111" strokeWidth="4.5" />
            <line x1="148" y1="76" x2="148" y2="120" stroke="#93C5FD" strokeWidth="2.5" />
            <line x1="166" y1="76" x2="166" y2="120" stroke="#93C5FD" strokeWidth="2.5" />
            <line x1="130" y1="98" x2="184" y2="98" stroke="#93C5FD" strokeWidth="2.5" />

            {/* Core Body & Dish */}
            <rect x="78" y="68" width="44" height="60" rx="8" fill="#E2E8F0" stroke="#111111" strokeWidth="5" />
            <circle cx="100" cy="90" r="8" fill={pulse > 0.5 ? "#22C55E" : "#15803D"} stroke="#111111" strokeWidth="3" />
            <path d="M84 134 Q100 156 116 134" fill="none" stroke="#111111" strokeWidth="5" strokeLinecap="round" />
            <line x1="100" y1="128" x2="100" y2="148" stroke="#111111" strokeWidth="4" />
          </g>
        );

      case "computer":
        return (
          <g>
            {/* Monitor */}
            <rect x="26" y="34" width="148" height="102" rx="12" fill="#1E293B" stroke="#111111" strokeWidth="5" />
            <rect x="38" y="46" width="124" height="74" rx="6" fill="#0F172A" />
            {/* Animated Code Bars */}
            <rect x="48" y="58" width={40 + pulse * 30} height="8" rx="4" fill="#38BDF8" />
            <rect x="48" y="74" width={72 - pulse * 20} height="8" rx="4" fill="#A3E635" />
            <rect x="48" y="90" width={54 + pulse * 25} height="8" rx="4" fill="#F59E0B" />
            {/* Stand & Keyboard */}
            <rect x="86" y="136" width="28" height="18" fill="#94A3B8" stroke="#111111" strokeWidth="4" />
            <rect x="64" y="152" width="72" height="10" rx="5" fill="#CBD5E1" stroke="#111111" strokeWidth="4" />
          </g>
        );

      case "cyberpunk_robot":
        return (
          <g>
            {/* Antenna */}
            <line x1="100" y1="24" x2="100" y2="48" stroke="#111111" strokeWidth="5" />
            <circle cx="100" cy="22" r="7" fill={pulse > 0.5 ? "#EC4899" : "#22D3EE"} stroke="#111111" strokeWidth="3.5" />
            {/* Head Shell */}
            <rect x="46" y="48" width="108" height="84" rx="18" fill="#1E1B4B" stroke="#111111" strokeWidth="5" />
            {/* Side Ears */}
            <rect x="32" y="72" width="14" height="36" rx="5" fill="#EC4899" stroke="#111111" strokeWidth="4" />
            <rect x="154" y="72" width="14" height="36" rx="5" fill="#22D3EE" stroke="#111111" strokeWidth="4" />
            {/* Neon Visor + Scanning Bar */}
            <rect x="60" y="68" width="80" height="28" rx="8" fill="#090D16" stroke="#22D3EE" strokeWidth="3.5" />
            <rect
              x={68 + pulse * 46}
              y="74"
              width="18"
              height="16"
              rx="4"
              fill="#EC4899"
            />
            {/* Mouth Grill */}
            <rect x="74" y="108" width="52" height="10" rx="4" fill="#334155" />
            {/* Shoulders */}
            <path d="M56 138 L144 138 L156 174 L44 174 Z" fill="#312E81" stroke="#111111" strokeWidth="5" strokeLinejoin="round" />
            <circle cx="100" cy="156" r="8" fill="#22D3EE" />
          </g>
        );

      case "gadgets":
        return (
          <g>
            {/* MacBook (Back Center) */}
            <g transform={`translate(0, ${Math.sin(localFrame * 0.1) * 3})`}>
              <rect x="42" y="34" width="116" height="76" rx="8" fill="#E2E8F0" stroke="#111111" strokeWidth="4.5" />
              <rect x="50" y="42" width="100" height="58" rx="4" fill="#1E293B" />
              <rect x="28" y="110" width="144" height="10" rx="5" fill="#CBD5E1" stroke="#111111" strokeWidth="4" />
            </g>
            {/* Tablet (Left Front) */}
            <g transform={`translate(0, ${Math.sin(localFrame * 0.13 + 1) * 4})`}>
              <rect x="20" y="92" width="66" height="84" rx="10" fill="#FFFFFF" stroke="#111111" strokeWidth="4.5" />
              <rect x="28" y="102" width="50" height="62" rx="4" fill="#38BDF8" />
            </g>
            {/* Smartphone (Right Front) */}
            <g transform={`translate(0, ${Math.sin(localFrame * 0.15 + 2) * 4})`}>
              <rect x="130" y="102" width="46" height="76" rx="10" fill="#111111" stroke="#111111" strokeWidth="4" />
              <rect x="136" y="110" width="34" height="58" rx="5" fill="#F59E0B" />
            </g>
          </g>
        );

      case "radio_wave":
        return (
          <g>
            {/* Expanding Concentric Radio / Wi-Fi Waves */}
            {[wave1, wave2, wave3].map((w, i) => (
              <circle
                key={i}
                cx="100"
                cy="115"
                r={22 + w * 68}
                fill="none"
                stroke="#38BDF8"
                strokeWidth="6"
                opacity={1 - w}
              />
            ))}
            {/* Center Signal Core */}
            <circle cx="100" cy="115" r="18" fill="#111111" />
            <circle cx="100" cy="115" r="9" fill="#38BDF8" />
          </g>
        );

      case "radar_dish":
        return (
          <g>
            {/* Base Pedestal */}
            <polygon points="84,174 116,174 108,128 92,128" fill="#64748B" stroke="#111111" strokeWidth="4.5" strokeLinejoin="round" />
            <rect x="66" y="170" width="68" height="12" rx="5" fill="#334155" stroke="#111111" strokeWidth="4" />
            {/* Tilting Parabolic Dish */}
            <g transform={`rotate(${-18 + Math.sin(localFrame * 0.08) * 14} 100 124)`}>
              <path
                d="M44 82 C54 134, 146 134, 156 82 Z"
                fill="#F8FAFC"
                stroke="#111111"
                strokeWidth="5"
                strokeLinejoin="round"
              />
              <line x1="100" y1="108" x2="100" y2="56" stroke="#111111" strokeWidth="5" />
              <circle cx="100" cy="54" r="9" fill="#EF4444" stroke="#111111" strokeWidth="3.5" />
              {/* Signal Arcs */}
              <path d="M80 38 Q100 22 120 38" fill="none" stroke="#38BDF8" strokeWidth="5" strokeLinecap="round" opacity={1 - wave1} />
              <path d="M66 26 Q100 4 134 26" fill="none" stroke="#38BDF8" strokeWidth="5" strokeLinecap="round" opacity={1 - wave2} />
            </g>
          </g>
        );

      case "lightbulb":
        return (
          <g>
            <g stroke={color} strokeWidth="6" strokeLinecap="round">
              <line x1="100" y1="15" x2="100" y2="32" />
              <line x1="42" y1="38" x2="54" y2="50" />
              <line x1="158" y1="38" x2="146" y2="50" />
              <line x1="22" y1="92" x2="38" y2="92" />
              <line x1="178" y1="92" x2="162" y2="92" />
            </g>
            <path d="M65 95 C65 65, 135 65, 135 95 C135 115, 118 125, 118 142 L82 142 C82 125, 65 115, 65 95 Z" fill={color} stroke="#111111" strokeWidth="5" />
            <path d="M90 142 L90 112 L100 102 L110 112 L110 142" fill="none" stroke="#111111" strokeWidth="4" strokeLinejoin="round" />
            <rect x="80" y="142" width="40" height="24" rx="6" fill="#94A3B8" stroke="#111111" strokeWidth="5" />
          </g>
        );

      case "airplane":
        return (
          <g transform="rotate(-12 100 100)">
            <path d="M35 105 L165 105 L145 122 L55 122 Z" fill={accentColor} stroke="#111111" strokeWidth="5" strokeLinejoin="round" />
            <ellipse cx="100" cy="100" rx="22" ry="65" fill="#E2E8F0" stroke="#111111" strokeWidth="5" />
            <ellipse cx="100" cy="72" rx="10" ry="18" fill="#38BDF8" />
            <path d="M70 155 L130 155 L118 168 L82 168 Z" fill={color} stroke="#111111" strokeWidth="5" strokeLinejoin="round" />
          </g>
        );

      case "chart_up":
        return (
          <g>
            <rect x="25" y="30" width="150" height="140" rx="18" fill="#1E293B" stroke="#111111" strokeWidth="5" />
            <rect x="48" y="115" width="22" height="35" rx="4" fill="#64748B" />
            <rect x="88" y="92" width="22" height="58" rx="4" fill={color} />
            <rect x="128" y="60" width="22" height="90" rx="4" fill={accentColor} />
            <path d="M48 102 L98 76 L142 46" fill="none" stroke="#10B981" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
            <polygon points="148,42 132,43 142,56" fill="#10B981" />
          </g>
        );

      case "question_mark":
        return (
          <g>
            <circle cx="100" cy="100" r="68" fill={accentColor} stroke="#111111" strokeWidth="6" />
            <text x="100" y="128" textAnchor="middle" fontFamily={montserratFont} fontWeight="900" fontSize="88" fill="#FFFFFF">?</text>
          </g>
        );

      case "warning_sign":
        return (
          <g>
            <polygon points="100,28 175,162 25,162" fill={color} stroke="#111111" strokeWidth="6" strokeLinejoin="round" />
            <rect x="93" y="72" width="14" height="50" rx="7" fill="#111111" />
            <circle cx="100" cy="140" r="8" fill="#111111" />
          </g>
        );

      case "target":
        return (
          <g>
            <circle cx="100" cy="100" r="70" fill="#FFFFFF" stroke="#111111" strokeWidth="5" />
            <circle cx="100" cy="100" r="48" fill={accentColor} />
            <circle cx="100" cy="100" r="24" fill="#FFFFFF" />
            <circle cx="100" cy="100" r="10" fill={accentColor} />
          </g>
        );

      case "clock":
        return (
          <g>
            <circle cx="100" cy="100" r="68" fill="#F8FAFC" stroke="#111111" strokeWidth="6" />
            <circle cx="100" cy="100" r="54" fill="none" stroke={color} strokeWidth="4" />
            <line x1="100" y1="100" x2="100" y2="58" stroke="#111111" strokeWidth="7" strokeLinecap="round" />
            <line x1="100" y1="100" x2="132" y2="112" stroke={accentColor} strokeWidth="6" strokeLinecap="round" />
            <circle cx="100" cy="100" r="7" fill="#111111" />
          </g>
        );

      case "money":
        return (
          <g>
            <rect x="26" y="54" width="148" height="92" rx="16" fill="#10B981" stroke="#111111" strokeWidth="6" />
            <circle cx="100" cy="100" r="28" fill="#059669" stroke="#ECFDF5" strokeWidth="4" />
            <text x="100" y="112" textAnchor="middle" fontFamily={montserratFont} fontWeight="900" fontSize="36" fill="#FFFFFF">$</text>
          </g>
        );

      case "brain":
        return (
          <g>
            <circle cx="78" cy="95" r="36" fill="#F472B6" stroke="#111111" strokeWidth="5" />
            <circle cx="122" cy="95" r="36" fill="#F472B6" stroke="#111111" strokeWidth="5" />
            <circle cx="88" cy="68" r="26" fill="#F472B6" stroke="#111111" strokeWidth="5" />
            <circle cx="112" cy="68" r="26" fill="#F472B6" stroke="#111111" strokeWidth="5" />
            <line x1="100" y1="54" x2="100" y2="132" stroke="#111111" strokeWidth="4" />
          </g>
        );

      case "rocket":
        return (
          <g transform="rotate(25 100 100)">
            <polygon points="100,25 128,85 72,85" fill={accentColor} stroke="#111111" strokeWidth="5" />
            <rect x="76" y="80" width="48" height="65" rx="12" fill="#E2E8F0" stroke="#111111" strokeWidth="5" />
            <circle cx="100" cy="104" r="12" fill="#38BDF8" stroke="#111111" strokeWidth="4" />
            <polygon points="76,120 52,150 76,144" fill={color} stroke="#111111" strokeWidth="4" />
            <polygon points="124,120 148,150 124,144" fill={color} stroke="#111111" strokeWidth="4" />
            <polygon points={`88,146 112,146 100,${172 + pulse * 16}`} fill="#F59E0B" />
          </g>
        );

      case "shield":
        return (
          <g>
            <path d="M100 28 L162 52 L162 104 C162 142 132 164 100 176 C68 164 38 142 38 104 L38 52 Z" fill={color} stroke="#111111" strokeWidth="6" strokeLinejoin="round" />
            <polyline points="76,104 94,122 128,82" fill="none" stroke="#FFFFFF" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );

      case "heart":
        return (
          <path d="M100 164 C100 164 34 122 34 74 C34 50 52 36 72 36 C86 36 96 44 100 54 C104 44 114 36 128 36 C148 36 166 50 166 74 C166 122 100 164 100 164 Z" fill={accentColor} stroke="#111111" strokeWidth="6" strokeLinejoin="round" />
        );

      default:
        return null;
    }
  };

  return (
    <>
      {playSfx && (
        <Sequence from={delayFrames} durationInFrames={30}>
          <Audio src={staticFile(sfxFile)} volume={0.55} />
        </Sequence>
      )}
      <div
        style={{
          position: "absolute",
          left: x,
          top: y,
          zIndex,
          opacity,
          transform: `translate(-50%, -50%) translate(${translateX}px, ${
            translateY + floatOffsetY
          }px) scale(${currentScale}) rotate(${totalRotate}deg)`,
          pointerEvents: "none",
          filter: "drop-shadow(0px 10px 16px rgba(0, 0, 0, 0.18))",
        }}
      >
        {renderContent()}
      </div>
    </>
  );
};
