import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont as loadSans } from "@remotion/google-fonts/PlusJakartaSans";
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";

const { fontFamily: sansFont } = loadSans("normal", { weights: ["800"], subsets: ["latin"] });
const { fontFamily: monoFont } = loadMono("normal", { weights: ["700"], subsets: ["latin"] });

export interface AmnesiaMeterProps {
  topPx?: number;
}

/**
 * Neo-Brutalism speedometer card showing "AMNESIA MENDADAK" needle snapping to 100%
 * using deterministic spring physics plus subtle "*data ngarang" disclaimer.
 */
export const AmnesiaMeter: React.FC<AmnesiaMeterProps> = ({ topPx = 228 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const pop = spring({
    frame,
    fps,
    config: { damping: 12, stiffness: 190, mass: 0.75 },
  });

  // Fast snap needle to 100%
  const needleProgress = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 11, stiffness: 115, mass: 0.85 },
  });

  const clamped = Math.min(1.04, Math.max(0, needleProgress));
  const pct = Math.min(100, Math.round(clamped * 100));
  const angleDeg = -90 + Math.min(1, clamped) * 180;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          top: topPx,
          left: 72,
          right: 148,
          backgroundColor: "#FFFFFF",
          border: "6px solid #111111",
          borderRadius: 28,
          padding: "18px 24px 16px",
          boxShadow: "10px 12px 0px #111111",
          textAlign: "center",
          fontFamily: sansFont,
          transform: `scale(${(0.88 + 0.12 * pop).toFixed(3)})`,
        }}
      >
        <div
          style={{
            display: "inline-block",
            backgroundColor: "#FDE047",
            border: "4px solid #111111",
            borderRadius: 14,
            padding: "6px 20px",
            fontSize: 28,
            fontWeight: 800,
            color: "#111111",
            marginBottom: 8,
          }}
        >
          AMNESIA MENDADAK
        </div>

        <svg width="340" height="186" viewBox="0 0 340 190" style={{ display: "block", margin: "0 auto" }}>
          <path d="M 38 165 A 132 132 0 0 1 114 45" fill="none" stroke="#22C55E" strokeWidth="30" />
          <path d="M 114 45 A 132 132 0 0 1 226 45" fill="none" stroke="#FACC15" strokeWidth="30" />
          <path d="M 226 45 A 132 132 0 0 1 302 165" fill="none" stroke="#EF4444" strokeWidth="30" />
          <path d="M 38 165 A 132 132 0 0 1 302 165" fill="none" stroke="#111111" strokeWidth="5" />
          <g transform={`translate(170, 165) rotate(${angleDeg.toFixed(1)})`}>
            <polygon points="-9,0 9,0 0,-116" fill="#111111" />
            <circle cx="0" cy="0" r="15" fill="#EF4444" stroke="#111111" strokeWidth="5" />
          </g>
        </svg>

        <div
          style={{
            fontSize: 64,
            fontWeight: 800,
            lineHeight: 1,
            color: pct >= 90 ? "#EF4444" : "#111111",
          }}
        >
          {pct}%
        </div>

        <div
          style={{
            marginTop: 6,
            fontSize: 20,
            fontFamily: monoFont,
            color: "#334155",
            textAlign: "right",
          }}
        >
          *data ngarang
        </div>
      </div>
    </AbsoluteFill>
  );
};
