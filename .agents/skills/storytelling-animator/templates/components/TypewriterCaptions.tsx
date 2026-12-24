import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont as loadSans } from "@remotion/google-fonts/PlusJakartaSans";
import { loadFont as loadGrotesk } from "@remotion/google-fonts/SpaceGrotesk";
import { loadFont as loadMontserrat } from "@remotion/google-fonts/Montserrat";
import { loadFont as loadOutfit } from "@remotion/google-fonts/Outfit";
import { loadFont as loadSerif } from "@remotion/google-fonts/PlayfairDisplay";
import { loadFont as loadAnton } from "@remotion/google-fonts/Anton";

const { fontFamily: jakartaFont } = loadSans("normal", {
  weights: ["600", "700", "800"],
  subsets: ["latin"],
});
const { fontFamily: groteskFont } = loadGrotesk("normal", {
  weights: ["700"],
  subsets: ["latin"],
});
const { fontFamily: montserratFont } = loadMontserrat("normal", {
  weights: ["700", "800"],
  subsets: ["latin"],
});
const { fontFamily: outfitFont } = loadOutfit("normal", {
  weights: ["700", "800"],
  subsets: ["latin"],
});
const { fontFamily: serifItalicFont } = loadSerif("italic", {
  weights: ["700", "800"],
  subsets: ["latin"],
});
const { fontFamily: antonFont } = loadAnton("normal", {
  weights: ["400"],
  subsets: ["latin"],
});

const BODY_FONTS = [jakartaFont, groteskFont, montserratFont, outfitFont];

export type WordStyleTreatment =
  | "plain_bold"
  | "muted"
  | "serif_italic_underline"
  | "condensed_coral"
  | "hollow_shadow"
  | "coral_pill"
  | "dark_coral_pill"
  | "cyan_marker"
  | "selection_box"
  | "marker_highlight"
  | "outlined_sticker";

const STOPWORDS = new Set([
  "yang", "dan", "di", "ke", "dari", "untuk", "dengan", "atau", "pada",
  "dalam", "karena", "sebab", "adalah", "bahwa", "ini", "itu", "tuh",
  "nih", "juga", "saja", "aja", "dia", "terus", "buat", "kalau",
]);

export interface WordTiming {
  word: string;
  startMs: number;
  endMs: number;
}

export interface SceneThemeWindow {
  startMs: number;
  endMs: number;
  dark: boolean;
  captionPosition?: "top" | "middle" | "bottom";
}

export interface TypewriterCaptionsProps {
  captions: WordTiming[];
  wordsPerChunk?: number;
  accentColor?: string;
  darkBackground?: boolean;
  sceneThemes?: SceneThemeWindow[];
  topOffset?: number;
}

export const TypewriterCaptions: React.FC<TypewriterCaptionsProps> = ({
  captions,
  wordsPerChunk = 8,
  darkBackground = false,
  sceneThemes = [],
  topOffset = 280,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentTimeMs = (frame / fps) * 1000;

  const activeSceneTheme = sceneThemes.find(
    (s) => currentTimeMs >= s.startMs && currentTimeMs < s.endMs
  );
  const isDark = activeSceneTheme ? activeSceneTheme.dark : darkBackground;
  const activePosition = activeSceneTheme?.captionPosition ?? "top";

  const chunks = useMemo(() => {
    const result: WordTiming[][] = [];
    let current: WordTiming[] = [];

    for (let i = 0; i < captions.length; i++) {
      const wordItem = captions[i];
      current.push(wordItem);

      const trimmed = wordItem.word.trim();
      const endsSentence = /[.?!]["'”’)]*$/.test(trimmed);
      const endsClause = current.length >= 5 && /[,;]$/.test(trimmed);
      const hardCap = current.length >= wordsPerChunk;

      if (endsSentence || endsClause || hardCap) {
        result.push(current);
        current = [];
      }
    }
    if (current.length > 0) {
      result.push(current);
    }
    return result;
  }, [captions, wordsPerChunk]);

  const activeChunkIndex = chunks.findIndex((chunk, idx) => {
    const start = chunk[0]?.startMs ?? 0;
    const nextStart =
      chunks[idx + 1]?.[0]?.startMs ?? (chunk[chunk.length - 1]?.endMs ?? 0) + 600;
    return currentTimeMs >= start && currentTimeMs < nextStart;
  });

  if (activeChunkIndex === -1) return null;
  const activeChunk = chunks[activeChunkIndex];
  if (!activeChunk || activeChunk.length === 0) return null;

  const visibleWords = activeChunk.filter((w) => currentTimeMs >= w.startMs);
  if (visibleWords.length === 0) return null;

  const baseFont = BODY_FONTS[activeChunkIndex % BODY_FONTS.length];
  const fontSize = activeChunk.length >= 8 ? 44 : activeChunk.length >= 6 ? 48 : 52;
  const isMiddle = activePosition === "middle";
  const isBottom = activePosition === "bottom";

  // Pick editorial treatment per word based on position, length, and chunk index
  const getWordTreatment = (word: string, idx: number, total: number): WordStyleTreatment => {
    const clean = word.toLowerCase().replace(/[^a-z0-9]/g, "");
    const hasDigit = /\d/.test(word);
    const isLast = idx === total - 1;
    const isFirst = idx === 0;

    if (hasDigit) return "selection_box";

    if (isFirst && clean.length >= 3 && activeChunkIndex % 2 === 1) {
      return "serif_italic_underline";
    }
    if (isFirst && clean.length >= 4 && activeChunkIndex % 3 === 0) {
      return "hollow_shadow";
    }

    if (isLast && clean.length >= 3) {
      const lastPool: WordStyleTreatment[] = [
        "coral_pill",
        "cyan_marker",
        "dark_coral_pill",
        "marker_highlight",
        "outlined_sticker",
        "condensed_coral",
      ];
      return lastPool[activeChunkIndex % lastPool.length];
    }

    if (!STOPWORDS.has(clean) && clean.length >= 6 && idx === Math.floor(total / 2)) {
      const midPool: WordStyleTreatment[] = [
        "condensed_coral",
        "hollow_shadow",
        "coral_pill",
        "dark_coral_pill",
      ];
      return midPool[(activeChunkIndex + idx) % midPool.length];
    }

    if (STOPWORDS.has(clean) && clean.length <= 4) {
      return "muted";
    }

    return "plain_bold";
  };

  const renderWord = (w: WordTiming, idx: number) => {
    const treatment = getWordTreatment(w.word, idx, activeChunk.length);
    const wordStartFrame = Math.floor((w.startMs / 1000) * fps);
    const s = spring({
      frame: Math.max(0, frame - wordStartFrame),
      fps,
      config: { damping: 16, stiffness: 280, mass: 0.5 },
    });
    const animStyle: React.CSSProperties = {
      display: "inline-block",
      transform: `translateY(${interpolate(s, [0, 1], [8, 0])}px) scale(${interpolate(s, [0, 1], [0.9, 1])})`,
      opacity: interpolate(s, [0, 1], [0, 1]),
    };

    const mainText = isDark ? "#F5F5F0" : "#22201E";
    const mutedText = isDark ? "#A8A59E" : "#5C5852";

    switch (treatment) {
      case "serif_italic_underline":
        return (
          <span
            key={`${w.startMs}-${idx}`}
            style={{
              ...animStyle,
              fontFamily: serifItalicFont,
              fontStyle: "italic",
              fontWeight: 800,
              fontSize: fontSize + 2,
              color: mainText,
              textDecoration: "underline",
              textUnderlineOffset: "8px",
              textDecorationThickness: "3px",
            }}
          >
            {w.word}
          </span>
        );

      case "condensed_coral":
        return (
          <span
            key={`${w.startMs}-${idx}`}
            style={{
              ...animStyle,
              fontFamily: antonFont,
              fontSize: fontSize + 10,
              letterSpacing: "0.02em",
              color: "#DC4C46",
              WebkitTextStroke: isDark ? "1.5px #111111" : "1.5px #1A1817",
              textShadow: isDark ? "3px 3px 0px #000000" : "3px 3px 0px #1A1817",
              lineHeight: 1,
            }}
          >
            {w.word}
          </span>
        );

      case "hollow_shadow":
        return (
          <span
            key={`${w.startMs}-${idx}`}
            style={{
              ...animStyle,
              fontFamily: baseFont,
              fontWeight: 800,
              fontSize: fontSize + 2,
              color: "#FFFFFF",
              WebkitTextStroke: "2.5px #1A1817",
              textShadow: "3px 3px 0px #DC4C46",
              transform: `${animStyle.transform} rotate(-1.2deg)`,
            }}
          >
            {w.word}
          </span>
        );

      case "coral_pill":
        return (
          <span
            key={`${w.startMs}-${idx}`}
            style={{
              ...animStyle,
              fontFamily: baseFont,
              fontWeight: 800,
              fontSize: fontSize - 2,
              backgroundColor: "#DC4C46",
              color: "#FFFFFF",
              padding: "4px 18px 6px",
              borderRadius: 12,
              border: "2.5px solid #1A1817",
              boxShadow: "0px 4px 0px #1A1817",
              transform: `${animStyle.transform} rotate(-1.4deg)`,
            }}
          >
            {w.word}
          </span>
        );

      case "dark_coral_pill":
        return (
          <span
            key={`${w.startMs}-${idx}`}
            style={{
              ...animStyle,
              fontFamily: baseFont,
              fontWeight: 800,
              fontSize: fontSize - 2,
              backgroundColor: "#22252A",
              color: "#FFFFFF",
              padding: "4px 18px 6px",
              borderRadius: 12,
              boxShadow: "0px 5px 0px #DC4C46",
              transform: `${animStyle.transform} rotate(-1.6deg)`,
            }}
          >
            {w.word}
          </span>
        );

      case "cyan_marker":
        return (
          <span
            key={`${w.startMs}-${idx}`}
            style={{
              ...animStyle,
              position: "relative",
              fontFamily: baseFont,
              fontWeight: 800,
              fontSize,
              color: mainText,
              padding: "0 8px",
            }}
          >
            <span
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 2,
                height: "42%",
                backgroundColor: isDark ? "#2563EB" : "#A5D0DE",
                borderRadius: 4,
                zIndex: -1,
              }}
            />
            {w.word}
          </span>
        );

      case "selection_box":
        return (
          <span
            key={`${w.startMs}-${idx}`}
            style={{
              ...animStyle,
              position: "relative",
              fontFamily: baseFont,
              fontWeight: 800,
              fontSize: fontSize - 2,
              backgroundColor: isDark ? "#142119" : "#DC2626",
              color: "#FFFFFF",
              border: isDark ? "2px solid #86EFAC" : "2px solid #DC2626",
              padding: "4px 16px",
            }}
          >
            {w.word}
            <span style={{ position: "absolute", top: -5, left: -5, width: 8, height: 8, backgroundColor: "#FFFFFF", border: `1.5px solid ${isDark ? "#86EFAC" : "#DC2626"}` }} />
            <span style={{ position: "absolute", top: -5, right: -5, width: 8, height: 8, backgroundColor: "#FFFFFF", border: `1.5px solid ${isDark ? "#86EFAC" : "#DC2626"}` }} />
            <span style={{ position: "absolute", bottom: -5, left: -5, width: 8, height: 8, backgroundColor: "#FFFFFF", border: `1.5px solid ${isDark ? "#86EFAC" : "#DC2626"}` }} />
            <span style={{ position: "absolute", bottom: -5, right: -5, width: 8, height: 8, backgroundColor: "#FFFFFF", border: `1.5px solid ${isDark ? "#86EFAC" : "#DC2626"}` }} />
          </span>
        );

      case "marker_highlight":
        return (
          <span
            key={`${w.startMs}-${idx}`}
            style={{
              ...animStyle,
              fontFamily: baseFont,
              fontWeight: 800,
              fontSize: fontSize - 2,
              backgroundColor: "#FACC15",
              color: "#111111",
              padding: "2px 14px",
              borderRadius: 6,
              transform: `${animStyle.transform} skewX(-6deg)`,
            }}
          >
            {w.word}
          </span>
        );

      case "outlined_sticker":
        return (
          <span
            key={`${w.startMs}-${idx}`}
            style={{
              ...animStyle,
              fontFamily: baseFont,
              fontWeight: 800,
              fontSize: fontSize - 2,
              backgroundColor: "#FFFFFF",
              color: "#111111",
              border: "3px solid #111111",
              borderRadius: 10,
              padding: "3px 16px",
              boxShadow: "3px 3px 0px #111111",
              transform: `${animStyle.transform} rotate(-1.2deg)`,
            }}
          >
            {w.word}
          </span>
        );

      case "muted":
        return (
          <span
            key={`${w.startMs}-${idx}`}
            style={{
              ...animStyle,
              fontFamily: baseFont,
              fontWeight: 600,
              fontSize,
              color: mutedText,
            }}
          >
            {w.word}
          </span>
        );

      default:
        return (
          <span
            key={`${w.startMs}-${idx}`}
            style={{
              ...animStyle,
              fontFamily: baseFont,
              fontWeight: 800,
              fontSize,
              color: mainText,
            }}
          >
            {w.word}
          </span>
        );
    }
  };

  return (
    <AbsoluteFill
      style={{
        justifyContent: isBottom ? "flex-end" : "flex-start",
        alignItems: "center",
        paddingTop: isBottom ? 0 : isMiddle ? 840 : topOffset,
        paddingBottom: isBottom ? 270 : 0,
        paddingLeft: 64,
        paddingRight: 64,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          alignItems: "center",
          textAlign: "center",
          gap: "14px 14px",
          maxWidth: 952,
          lineHeight: 1.28,
        }}
      >
        {visibleWords.map((w, idx) => renderWord(w, idx))}
      </div>
    </AbsoluteFill>
  );
};
