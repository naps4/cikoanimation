import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont as loadSans } from "@remotion/google-fonts/PlusJakartaSans";
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";

const { fontFamily: sansFont } = loadSans("normal", { weights: ["700", "800"], subsets: ["latin"] });
const { fontFamily: monoFont } = loadMono("normal", { weights: ["700"], subsets: ["latin"] });

export interface ChatOverlayProps {
  mode: "ramah" | "centangSatu";
  topPx?: number;
}

/**
 * Generic Neo-Brutalism messaging UI overlay (zero real app logos).
 * `ramah`: rapid back-to-back eager replies.
 * `centangSatu`: large red single-check icon ("CENTANG SATU").
 */
export const ChatOverlay: React.FC<ChatOverlayProps> = ({ mode, topPx = 232 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cardIn = spring({
    frame,
    fps,
    config: { damping: 13, stiffness: 200, mass: 0.72 },
  });
  const reply1 = spring({
    frame: Math.max(0, frame - 6),
    fps,
    config: { damping: 12, stiffness: 220, mass: 0.65 },
  });
  const reply2 = spring({
    frame: Math.max(0, frame - 18),
    fps,
    config: { damping: 12, stiffness: 220, mass: 0.65 },
  });
  const tickPop = spring({
    frame: Math.max(0, frame - 10),
    fps,
    config: { damping: 10, stiffness: 230, mass: 0.65 },
  });

  const isCentang = mode === "centangSatu";

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          top: topPx,
          left: 72,
          right: 148,
          backgroundColor: "#FFFDF5",
          border: "6px solid #111111",
          borderRadius: 28,
          boxShadow: "10px 12px 0px #111111",
          overflow: "hidden",
          fontFamily: sansFont,
          transform: `scale(${(0.88 + 0.12 * cardIn).toFixed(3)})`,
        }}
      >
        {/* Generic Header */}
        <div
          style={{
            backgroundColor: isCentang ? "#E2E8F0" : "#FDE047",
            borderBottom: "5px solid #111111",
            padding: "14px 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: "50%",
                backgroundColor: "#EF4444",
                border: "4px solid #111111",
                color: "#FFFFFF",
                fontSize: 22,
                fontWeight: 800,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              B
            </div>
            <div>
              <div style={{ fontSize: 28, fontWeight: 800, color: "#111111" }}>TEMEN NGUTANG</div>
              <div style={{ fontSize: 18, fontFamily: monoFont, color: "#334155" }}>
                {isCentang ? "last seen kapan tau" : "● mengetik cepet banget..."}
              </div>
            </div>
          </div>

          <div
            style={{
              backgroundColor: "#FFFFFF",
              border: "3.5px solid #111111",
              borderRadius: 12,
              padding: "5px 12px",
              fontSize: 18,
              fontFamily: monoFont,
              color: "#111111",
            }}
          >
            {isCentang ? "OFFLINE" : "0.1 DTK"}
          </div>
        </div>

        {/* Message Stack */}
        <div style={{ padding: "18px 20px", display: "flex", flexDirection: "column", gap: 12 }}>
          <div
            style={{
              alignSelf: "flex-end",
              backgroundColor: "#DBEAFE",
              border: "4px solid #111111",
              borderRadius: 18,
              padding: "10px 16px",
              fontSize: 24,
              fontWeight: 800,
              color: "#111111",
            }}
          >
            {isCentang ? "Bro, katanya gajian hari ini?" : "Lagi butuh berapa bro?"}
          </div>

          {!isCentang ? (
            <>
              <div
                style={{
                  alignSelf: "flex-start",
                  backgroundColor: "#FDE047",
                  border: "4px solid #111111",
                  borderRadius: 18,
                  padding: "10px 16px",
                  fontSize: 25,
                  fontWeight: 800,
                  color: "#111111",
                  opacity: reply1,
                  transform: `translateX(${((1 - reply1) * -30).toFixed(1)}px)`,
                }}
              >
                SIAP BOSKU! Gajian langsung gue transfer! 🙏
              </div>
              <div
                style={{
                  alignSelf: "flex-start",
                  backgroundColor: "#F9A8D4",
                  border: "4px solid #111111",
                  borderRadius: 18,
                  padding: "10px 16px",
                  fontSize: 25,
                  fontWeight: 800,
                  color: "#111111",
                  opacity: reply2,
                  transform: `translateX(${((1 - reply2) * -30).toFixed(1)}px)`,
                }}
              >
                Makasih orang baik, semoga sehat selalu!! ❤️
              </div>
            </>
          ) : (
            <div
              style={{
                marginTop: 6,
                backgroundColor: "#FEF2F2",
                border: "5px dashed #EF4444",
                borderRadius: 22,
                padding: "14px 16px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                transform: `scale(${tickPop.toFixed(3)})`,
              }}
            >
              <svg width="112" height="112" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r="52" fill="#EF4444" stroke="#111111" strokeWidth="7" />
                <path
                  d="M35 63 L53 80 L86 42"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <div style={{ marginTop: 8, fontSize: 32, fontWeight: 800, color: "#DC2626" }}>
                CENTANG SATU MERAH!
              </div>
            </div>
          )}
        </div>
      </div>
    </AbsoluteFill>
  );
};
