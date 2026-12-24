import React, { useState } from "react";
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont as loadSans } from "@remotion/google-fonts/PlusJakartaSans";
import { CIKO_POSE_FILES, CikoPoseKey } from "../data/episode2Timeline";

const { fontFamily: sansFont } = loadSans("normal", { weights: ["800"], subsets: ["latin"] });

export interface CikoOverlayProps {
  pose: CikoPoseKey;
  layout: "center" | "corner";
  /** Disable initial pop-in scale when rendering Frame 0 directly or looping cleanly. */
  instantAppear?: boolean;
  /** Optional smooth scale multiplier (e.g. zoom in Scene 1 & Scene 9 loop). */
  zoomScale?: number;
  /** Optional Neo-Brutalism callout card anchored cleanly next to Ciko (above bottom 360px safe zone). */
  cardText?: string;
  cardVariant?: "yellow" | "pink";
}

/**
 * Deterministic Si Ciko 2D mascot overlay using verified PNGs in `public/ciko/`,
 * with a clean Neo-Brutalism avatar badge fallback if any pose path is replaced or absent.
 */
export const CikoOverlay: React.FC<CikoOverlayProps> = ({
  pose,
  layout,
  instantAppear = false,
  zoomScale = 1,
  cardText,
  cardVariant = "yellow",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [imgFailed, setImgFailed] = useState(false);

  if (pose === "none") return null;

  const relPath = CIKO_POSE_FILES[pose];
  const src = staticFile(relPath);

  // Subtle deterministic breathing + talking bounce (never time-based)
  const breathScaleY = 1 + 0.025 * Math.sin(frame / 7);
  const tiltDeg = Math.sin(frame * 0.22) * 2.2;

  const popScale = instantAppear
    ? 1
    : spring({
        frame,
        fps,
        config: { damping: 11, stiffness: 210, mass: 0.7 },
      });

  const isCenter = layout === "center";
  const baseSize = isCenter ? 510 : 310;
  const size = Math.round(baseSize * zoomScale);

  // Center coordinates match seamlessly between Scene 1 Frame 0 and Scene 9 end frame;
  // Corner coordinates stay safely above the bottom 360px zone and clear of right 130px column.
  const leftPx = isCenter ? Math.round((1080 - size) * 0.45) : 56;
  const topPx = isCenter ? Math.round(520 - (size - 510) * 0.35) : 1085;

  const cardBg = cardVariant === "pink" ? "#F472B6" : "#FDE047";
  const cardSlide = interpolate(Math.min(frame, 10), [0, 10], [20, 0]);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: leftPx,
          top: topPx,
          width: size,
          height: size,
          transformOrigin: "bottom center",
          transform: `scale(${popScale.toFixed(3)}, ${(popScale * breathScaleY).toFixed(3)}) rotate(${tiltDeg.toFixed(2)}deg)`,
          filter: "drop-shadow(0px 10px 10px rgba(17,17,17,0.32))",
        }}
      >
        {!imgFailed ? (
          <Img
            src={src}
            onError={() => setImgFailed(true)}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "contain",
            }}
          />
        ) : (
          <div
            style={{
              width: "100%",
              height: "100%",
              borderRadius: "50%",
              backgroundColor: "#FDE047",
              border: "6px solid #111111",
              boxShadow: "8px 10px 0px #111111",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: sansFont,
              color: "#111111",
              textAlign: "center",
              padding: 16,
            }}
          >
            <div style={{ fontSize: isCenter ? 46 : 30, fontWeight: 800 }}>CIKO</div>
            <div style={{ fontSize: isCenter ? 24 : 16, fontWeight: 800 }}>({pose})</div>
          </div>
        )}
      </div>

      {cardText && !isCenter && (
        <div
          style={{
            position: "absolute",
            left: leftPx + size - 12,
            right: 148,
            top: topPx + 62,
            fontFamily: sansFont,
            transform: `translateY(${cardSlide.toFixed(1)}px) scale(${popScale.toFixed(3)})`,
          }}
        >
          <div
            style={{
              display: "inline-block",
              backgroundColor: cardBg,
              color: "#111111",
              border: "6px solid #111111",
              borderRadius: 22,
              padding: "16px 24px",
              boxShadow: "9px 11px 0px #111111",
              fontSize: 38,
              fontWeight: 800,
              lineHeight: 1.15,
            }}
          >
            {cardText}
          </div>
        </div>
      )}
    </div>
  );
};
