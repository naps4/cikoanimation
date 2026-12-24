import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont as loadSans } from "@remotion/google-fonts/PlusJakartaSans";
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";

const { fontFamily: sansFont } = loadSans("normal", { weights: ["800"], subsets: ["latin"] });
const { fontFamily: monoFont } = loadMono("normal", { weights: ["700"], subsets: ["latin"] });

export interface SocialFrameProps {
  topPx?: number;
}

/**
 * Generic Neo-Brutalism social status frame with transparent photo cutout
 * framing the 3D cafe character underneath + high-contrast "KATANYA LAGI SUSAH?" bar.
 */
export const SocialFrame: React.FC<SocialFrameProps> = ({ topPx = 228 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const pop = spring({
    frame,
    fps,
    config: { damping: 12, stiffness: 195, mass: 0.72 },
  });

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          top: topPx,
          left: 72,
          right: 148,
          border: "6px solid #111111",
          borderRadius: 28,
          boxShadow: "10px 12px 0px #111111",
          overflow: "hidden",
          fontFamily: sansFont,
          transform: `scale(${(0.9 + 0.1 * pop).toFixed(3)})`,
        }}
      >
        {/* Generic Header (zero real brand logo) */}
        <div
          style={{
            backgroundColor: "#FFFFFF",
            borderBottom: "5px solid #111111",
            padding: "12px 18px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 30,
                height: 30,
                borderRadius: "50%",
                backgroundColor: "#F97316",
                border: "3.5px solid #111111",
              }}
            />
            <span style={{ fontSize: 24, fontWeight: 800, color: "#111111" }}>@temen_nongkrong</span>
          </div>
          <span style={{ fontSize: 18, fontFamily: monoFont, color: "#334155" }}>UPDATE 1M LALU</span>
        </div>

        {/* Transparent Cutout framing 3D Cafe Character B */}
        <div style={{ height: 640, backgroundColor: "transparent" }} />

        {/* Contrasting Neo-Brutalism Status Banner */}
        <div
          style={{
            backgroundColor: "#FDE047",
            borderTop: "5px solid #111111",
            padding: "16px 20px",
            textAlign: "center",
            fontSize: 38,
            fontWeight: 800,
            color: "#111111",
          }}
        >
          KATANYA LAGI SUSAH? ☕
        </div>
      </div>
    </AbsoluteFill>
  );
};
