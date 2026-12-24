import React from "react";
import { AbsoluteFill } from "remotion";
import { loadFont } from "@remotion/google-fonts/PlusJakartaSans";

const { fontFamily: jakartaFont } = loadFont("normal", {
  weights: ["600", "700", "800"],
  subsets: ["latin"],
});

export interface TopBarProps {
  title: string;
  handle?: string;
  dark?: boolean;
}

const MiniPixelCatIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 12 12" shapeRendering="crispEdges">
    <rect x="2" y="1" width="2" height="2" fill="#111111" />
    <rect x="8" y="1" width="2" height="2" fill="#111111" />
    <rect x="2" y="2" width="1" height="1" fill="#FB7185" />
    <rect x="9" y="2" width="1" height="1" fill="#FB7185" />
    <rect x="2" y="3" width="8" height="7" fill="#9CA3AF" />
    <rect x="3" y="6" width="6" height="4" fill="#FEFCE8" />
    <rect x="1" y="4" width="10" height="2" fill="#111111" />
    <rect x="2" y="4" width="1" height="1" fill="#FFFFFF" />
    <rect x="7" y="4" width="1" height="1" fill="#FFFFFF" />
    <rect x="5" y="7" width="2" height="1" fill="#FB7185" />
    <rect x="7" y="7" width="3" height="3" fill="#38BDF8" />
  </svg>
);

export const TopBar: React.FC<TopBarProps> = ({
  title,
  handle = "@TheEngineer",
  dark = false,
}) => {
  const bg = dark ? "#1A1A1A" : "#FFFFFF";
  const fg = dark ? "#F5F5F0" : "#111111";
  const border = dark ? "#3A3A3A" : "#111111";
  const shadow = dark ? "0px 4px 0px #000000" : "0px 4px 0px #111111";

  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-start",
        alignItems: "center",
        paddingTop: 165,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          width: 920,
          height: 76,
          backgroundColor: bg,
          border: `2.5px solid ${border}`,
          borderRadius: 20,
          boxShadow: shadow,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 24px",
          fontFamily: jakartaFont,
          color: fg,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ display: "flex", gap: 8 }}>
            <span style={{ width: 14, height: 14, borderRadius: "50%", backgroundColor: "#FF5F56" }} />
            <span style={{ width: 14, height: 14, borderRadius: "50%", backgroundColor: "#FFBD2E" }} />
            <span style={{ width: 14, height: 14, borderRadius: "50%", backgroundColor: "#27C93F" }} />
          </div>
          <span style={{ fontSize: 22, opacity: 0.45, fontWeight: 700, marginLeft: 4 }}>
            &lt; &gt;
          </span>
          <div
            style={{
              width: 24,
              height: 20,
              borderRadius: 4,
              backgroundColor: "#4E6351",
              marginLeft: 2,
            }}
          />
          <span style={{ fontSize: 25, fontWeight: 800, letterSpacing: "-0.3px" }}>{title}</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: "50%",
              backgroundColor: "#FEFCE8",
              border: `2px solid ${border}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
            }}
          >
            <MiniPixelCatIcon />
          </div>
          <span style={{ fontSize: 21, fontWeight: 700, opacity: 0.9 }}>{handle}</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
