import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont } from "@remotion/google-fonts/Montserrat";

const { fontFamily: montserratFont } = loadFont("normal", {
  weights: ["700", "900"],
  subsets: ["latin"],
});

export interface WordTiming {
  word: string;
  startMs: number;
  endMs: number;
}

export interface DynamicCaptionsProps {
  captions: WordTiming[];
  wordsPerPage?: number;
  highlightColor?: string;
  textColor?: string;
  bottomOffset?: number;
  fontSize?: number;
}

export const DynamicCaptions: React.FC<DynamicCaptionsProps> = ({
  captions,
  wordsPerPage = 3,
  highlightColor = "#E76F51",
  textColor = "#FFFFFF",
  bottomOffset = 320,
  fontSize = 58,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const currentTimeMs = (frame / fps) * 1000;

  const pages = useMemo(() => {
    const result: WordTiming[][] = [];
    for (let i = 0; i < captions.length; i += wordsPerPage) {
      result.push(captions.slice(i, i + wordsPerPage));
    }
    return result;
  }, [captions, wordsPerPage]);

  const activePage = pages.find((page, idx) => {
    const firstWordStart = page[0]?.startMs ?? 0;
    const nextPageStart =
      pages[idx + 1]?.[0]?.startMs ?? (page[page.length - 1]?.endMs ?? 0) + 500;
    return currentTimeMs >= firstWordStart && currentTimeMs < nextPageStart;
  });

  if (!activePage || activePage.length === 0) {
    return null;
  }

  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: bottomOffset,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: "14px",
          maxWidth: "860px",
          padding: "16px 28px",
        }}
      >
        {activePage.map((item, idx) => {
          const isCurrentWord =
            currentTimeMs >= item.startMs && currentTimeMs <= item.endMs + 80;

          const wordStartFrame = Math.floor((item.startMs / 1000) * fps);
          const localWordFrame = Math.max(0, frame - wordStartFrame);

          const popSpring = isCurrentWord
            ? spring({
                frame: localWordFrame,
                fps,
                config: { damping: 14, stiffness: 260, mass: 0.5 },
              })
            : 0;

          const bgOpacity = isCurrentWord
            ? interpolate(localWordFrame, [0, 3], [0, 1], { extrapolateRight: "clamp" })
            : 0;

          const scaleValue = isCurrentWord ? 1 + popSpring * 0.14 : 1;

          return (
            <span
              key={`${item.startMs}-${idx}`}
              style={{
                position: "relative",
                fontFamily: montserratFont,
                fontWeight: 900,
                fontSize: `${fontSize}px`,
                lineHeight: 1.15,
                textTransform: "uppercase",
                color: textColor,
                padding: "6px 16px",
                borderRadius: "14px",
                transform: `scale(${scaleValue})`,
                textShadow: isCurrentWord
                  ? "0px 2px 6px rgba(0, 0, 0, 0.35)"
                  : "0px 4px 12px rgba(0, 0, 0, 0.85), 0px 0px 4px rgba(0, 0, 0, 0.9)",
              }}
            >
              {bgOpacity > 0 && (
                <span
                  style={{
                    position: "absolute",
                    inset: 0,
                    backgroundColor: highlightColor,
                    opacity: bgOpacity,
                    borderRadius: "14px",
                    zIndex: -1,
                  }}
                />
              )}
              {item.word}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
