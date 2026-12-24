import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont as loadSans } from "@remotion/google-fonts/PlusJakartaSans";
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";

const { fontFamily: sansFont } = loadSans("normal", { weights: ["800"], subsets: ["latin"] });
const { fontFamily: monoFont } = loadMono("normal", { weights: ["700"], subsets: ["latin"] });

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MEI", "JUN", "JUL", "AGU", "SEP", "OKT", "NOV", "DES"] as const;

export interface CalendarFlipProps {
  topPx?: number;
}

/**
 * Bouncing yellow Neo-Brutalism calendar flipping rapidly from JAN to DES,
 * with a tilted white sticker "Kirim ke temen yang gini." anchored directly
 * to the corner of the calendar box in the center safe zone.
 */
export const CalendarFlip: React.FC<CalendarFlipProps> = ({ topPx = 240 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const pop = spring({
    frame,
    fps,
    config: { damping: 12, stiffness: 210, mass: 0.72 },
  });

  const idxFloat = interpolate(frame, [4, 62], [0, 11], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const monthIdx = Math.min(11, Math.floor(idxFloat));
  const jumpY = Math.abs(Math.sin(frame * 0.65)) * 16;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          top: topPx,
          left: 72,
          right: 148,
          display: "flex",
          justifyContent: "center",
          fontFamily: sansFont,
        }}
      >
        {/* Outer wrapper holds calendar + corner-pinned sticker safely in center */}
        <div
          style={{
            position: "relative",
            width: 410,
            transform: `translateY(${(-jumpY).toFixed(1)}px) scale(${(0.88 + 0.12 * pop).toFixed(3)})`,
          }}
        >
          <div
            style={{
              backgroundColor: "#FDE047",
              border: "6px solid #111111",
              borderRadius: 30,
              boxShadow: "10px 12px 0px #111111",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                backgroundColor: "#EF4444",
                borderBottom: "5px solid #111111",
                padding: "14px 20px",
                color: "#FFFFFF",
                fontSize: 28,
                fontWeight: 800,
                textAlign: "center",
                letterSpacing: "0.06em",
              }}
            >
              KALENDER NGUTANG
            </div>

            <div style={{ padding: "26px 20px 30px", textAlign: "center" }}>
              <div style={{ fontSize: 112, fontWeight: 800, lineHeight: 1, color: "#111111" }}>
                {MONTHS[monthIdx]}
              </div>
              <div style={{ marginTop: 8, fontSize: 24, fontFamily: monoFont, color: "#111111" }}>
                {monthIdx === 11 ? "TETEP CENTANG SATU" : "MASIH BELUM DIBALES"}
              </div>
            </div>
          </div>

          {/* Corner-pinned sticker (safe middle area, never near bottom UI zone) */}
          <div
            style={{
              position: "absolute",
              right: -28,
              bottom: -24,
              backgroundColor: "#FFFFFF",
              border: "4px solid #111111",
              borderRadius: 14,
              padding: "8px 14px",
              boxShadow: "5px 6px 0px #111111",
              fontSize: 21,
              fontFamily: monoFont,
              color: "#111111",
              transform: "rotate(-3deg)",
            }}
          >
            Kirim ke temen yang gini.
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
