import React from "react";
import { AbsoluteFill } from "remotion";
import { loadFont as loadSans } from "@remotion/google-fonts/PlusJakartaSans";
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";

const { fontFamily: sansFont } = loadSans("normal", {
  weights: ["700", "800"],
  subsets: ["latin"],
});

const { fontFamily: monoFont } = loadMono("normal", {
  weights: ["600", "700"],
  subsets: ["latin"],
});

export interface WordTiming {
  word: string;
  startMs: number;
  endMs: number;
}

export interface OtwHudProps {
  timeLabel: string;
  locationLabel: string;
  speakerName: string;
  speakerColor: string;
  cikoActive?: boolean;
  captions: WordTiming[];
  currentTimeMs: number;
  maxTimeMs?: number;
  /** Override wrapper top (px). Safe-zone default 1248 keeps >=450px clear from bottom (1920px). */
  dialogTop?: number;
  /** Safe margin from right edge (px) to clear Shorts/TikTok action column (default 188). */
  rightMargin?: number;
  /** When true, splits cleanly on silence gaps, hides bubble during silences, and reveals words at startMs. */
  exactAudioMode?: boolean;
}

/**
 * Top time/location pill and lower character-name + live word-highlighted dialog box.
 */
export const OtwHud: React.FC<OtwHudProps> = ({
  timeLabel,
  locationLabel,
  speakerName,
  speakerColor,
  cikoActive = false,
  captions,
  currentTimeMs,
  maxTimeMs = Infinity,
  dialogTop = 1248,
  rightMargin = 188,
  exactAudioMode = false,
}) => {
  // Group words into compact 5-6 word chunks (breaking also on long silence gaps in exactAudioMode)
  const visibleWords = captions.filter((w) => w.startMs <= maxTimeMs);
  const chunks: WordTiming[][] = [];
  let cur: WordTiming[] = [];
  for (let i = 0; i < visibleWords.length; i++) {
    const w = visibleWords[i];
    if (exactAudioMode && cur.length > 0 && w.startMs - cur[cur.length - 1].endMs >= 320) {
      chunks.push(cur);
      cur = [];
    }
    cur.push(w);
    const t = w.word.trim();
    if (/[.?!]["'”’]*$/.test(t) || (cur.length >= 5 && /[,;:]$/.test(t)) || cur.length >= 6) {
      chunks.push(cur);
      cur = [];
    }
  }
  if (cur.length > 0) chunks.push(cur);

  let activeIdx = chunks.findIndex((c, i) => {
    const start = c[0]?.startMs ?? 0;
    const end = c[c.length - 1]?.endMs ?? 0;
    if (exactAudioMode) {
      return currentTimeMs >= start && currentTimeMs <= end + 90;
    }
    const nextStart = chunks[i + 1]?.[0]?.startMs ?? 999999;
    return currentTimeMs >= start && currentTimeMs < nextStart;
  });
  if (!exactAudioMode && activeIdx === -1) activeIdx = 0;
  const activeChunk = activeIdx >= 0 ? chunks[activeIdx] : null;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* TOP BAR: Time label & location only (positioned safely below Shorts/TikTok top UI & clear of right column) */}
      <div
        style={{
          position: "absolute",
          top: 96,
          left: 64,
          right: rightMargin,
          display: "flex",
          justifyContent: "flex-start",
          alignItems: "center",
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 12,
            backgroundColor: "rgba(255, 251, 242, 0.94)",
            border: "3.5px solid #18181B",
            borderRadius: 999,
            padding: "10px 22px",
            boxShadow: "0px 6px 0px #18181B",
            fontFamily: monoFont,
            fontSize: 24,
            fontWeight: 700,
            color: "#18181B",
          }}
        >
          <span
            style={{
              width: 14,
              height: 14,
              borderRadius: "50%",
              backgroundColor: "#EF4444",
              border: "2.5px solid #18181B",
              display: "inline-block",
            }}
          />
          <span>{timeLabel}</span>
          <span style={{ opacity: 0.45 }}>•</span>
          <span style={{ fontFamily: sansFont, fontSize: 23 }}>{locationLabel}</span>
        </div>
      </div>

      {activeChunk && activeChunk.length > 0 && (
        <div
          style={{
            position: "absolute",
            top: dialogTop,
            left: 56,
            right: rightMargin,
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            gap: 8,
          }}
        >
          {/* Speaker name tag (shifted right of Ciko when Ciko perches on left of card) */}
          <div
            style={{
              marginLeft: cikoActive ? 320 : 0,
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              backgroundColor: speakerColor,
              color: "#FFFFFF",
              border: "3.5px solid #18181B",
              borderRadius: 16,
              padding: "6px 20px",
              boxShadow: "4px 5px 0px #18181B",
              fontFamily: sansFont,
              fontSize: 24,
              fontWeight: 800,
              letterSpacing: "0.04em",
            }}
          >
            <span
              style={{
                width: 12,
                height: 12,
                borderRadius: "50%",
                backgroundColor: "#FDE047",
                border: "2px solid #18181B",
              }}
            />
            <span>{speakerName}</span>
          </div>

          {/* Dialog card (auto-fits spoken words cleanly while maintaining minWidth 420 for Ciko perch) */}
          <div
            style={{
              width: exactAudioMode ? "fit-content" : "100%",
              minWidth: exactAudioMode ? 420 : undefined,
              maxWidth: "100%",
              backgroundColor: "rgba(255, 253, 247, 0.96)",
              border: "4px solid #18181B",
              borderRadius: 26,
              padding: "20px 26px",
              boxShadow: "6px 8px 0px #18181B",
              fontFamily: sansFont,
              fontSize: 33,
              fontWeight: 800,
              lineHeight: 1.28,
              color: "#18181B",
              display: "flex",
              flexWrap: "wrap",
              gap: "8px 12px",
            }}
          >
            {activeChunk
              .filter((item) => !exactAudioMode || currentTimeMs >= item.startMs)
              .map((item, idx) => {
                const isCurrent =
                  currentTimeMs >= item.startMs &&
                  currentTimeMs <= item.endMs + (exactAudioMode ? 60 : 140);
                const isSpoken = currentTimeMs >= item.startMs;
                return (
                  <span
                    key={`${idx}-${item.startMs}`}
                    style={{
                      padding: isCurrent ? "2px 10px" : "2px 2px",
                      borderRadius: 10,
                      backgroundColor: isCurrent ? "#FDE047" : "transparent",
                      color: isSpoken ? "#18181B" : "#64748B",
                      border: isCurrent ? "2.5px solid #18181B" : "2.5px solid transparent",
                      transition: "none",
                    }}
                  >
                    {item.word}
                  </span>
                );
              })}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
