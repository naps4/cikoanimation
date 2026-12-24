import React from "react";
import { Audio, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";
import { loadFont as loadSans } from "@remotion/google-fonts/PlusJakartaSans";
import { loadFont as loadSerif } from "@remotion/google-fonts/PlayfairDisplay";

const { fontFamily: monoFont } = loadMono("normal", {
  weights: ["500", "700"],
  subsets: ["latin"],
});

const { fontFamily: sansFont } = loadSans("normal", {
  weights: ["700", "800"],
  subsets: ["latin"],
});

const { fontFamily: serifFont } = loadSerif("normal", {
  weights: ["700", "800"],
  subsets: ["latin"],
});

const { fontFamily: serifItalicFont } = loadSerif("italic", {
  weights: ["700"],
  subsets: ["latin"],
});

export type ShowcaseCardType =
  | "terminal"
  | "doc_card"
  | "checklist"
  | "comment_hook"
  | "stat_card"
  | "hub_diagram"
  | "phone_mockup"
  | "stopwatch_split"
  | "slider_deck"
  | "card_stack"
  | "alert_stack"
  | "hero_title"
  | "erd_diagram"
  | "mind_map"
  | "card_3d_showcase"
  | "world_route_map"
  | "editorial_collage_cover"
  | "thumb_numbered_list"
  | "thumb_bento_grid"
  | "thumb_hub_spokes"
  | "thumb_compare_cards"
  | "code_diff"
  | "exploded_layers";

export interface HubNode {
  label?: string;
  imageSrc?: string;
  checked?: boolean;
}

export interface SliderDeckItem {
  title: string;
  subtitle?: string;
  badge?: string;
  imageSrc?: string;
  footer?: string;
}

export interface ShowcaseCardProps {
  type: ShowcaseCardType;
  x?: number;
  y?: number;
  width?: number;
  delayFrames?: number;
  stepBadge?: string;
  headerText?: string;
  title?: string;
  subtitle?: string;
  lines?: string[];
  calloutLeft?: string;
  calloutRight?: string;
  value?: number;
  suffix?: string;
  accentColor?: string;
  playSfx?: boolean;
  nodes?: HubNode[];
  slides?: SliderDeckItem[];
  highlightIndex?: number;
  accentWord?: string;
  scale?: number;
}

export const ShowcaseCard: React.FC<ShowcaseCardProps> = ({
  type,
  x = 540,
  y = 780,
  width = 820,
  delayFrames = 4,
  stepBadge,
  headerText = "terminal",
  title = "Title",
  subtitle = "",
  lines = [],
  calloutLeft,
  calloutRight,
  value = 100,
  suffix = "+",
  accentColor = "#4E6351",
  playSfx = true,
  nodes = [],
  slides = [],
  highlightIndex = 1,
  accentWord = "DETIK",
  scale: baseScale = 1,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const localFrame = frame - delayFrames;

  if (localFrame < 0) {
    return null;
  }

  const enterSpring = spring({
    frame: localFrame,
    fps,
    config: { damping: 14, stiffness: 190, mass: 0.75 },
  });

  const rightCalloutDelay = 10;
  const rightCalloutFrame = localFrame - rightCalloutDelay;
  const rightCalloutSpring =
    rightCalloutFrame >= 0
      ? spring({
          frame: rightCalloutFrame,
          fps,
          config: { damping: 10, stiffness: 240, mass: 0.6 },
        })
      : 0;

  const leftCalloutDelay = 16;
  const leftCalloutFrame = localFrame - leftCalloutDelay;
  const leftCalloutSpring =
    leftCalloutFrame >= 0
      ? spring({
          frame: leftCalloutFrame,
          fps,
          config: { damping: 10, stiffness: 240, mass: 0.6 },
        })
      : 0;

  const calloutFloatY = Math.sin(localFrame * 0.09) * 3;

  const translateY = interpolate(enterSpring, [0, 1], [60, 0]);
  const scale = interpolate(enterSpring, [0, 1], [0.92, 1]);
  const opacity = interpolate(localFrame, [0, 6], [0, 1], { extrapolateRight: "clamp" });

  const renderStepBadge = () => {
    if (!stepBadge) return null;
    return (
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 10,
          backgroundColor: "#FFFFFF",
          border: "2.5px solid #111111",
          borderRadius: 999,
          padding: "8px 20px",
          marginBottom: 18,
          boxShadow: "0px 3px 0px #111111",
          fontFamily: monoFont,
          fontSize: 24,
          fontWeight: 700,
          color: "#111111",
        }}
      >
        <span
          style={{
            width: 28,
            height: 28,
            borderRadius: "50%",
            backgroundColor: accentColor,
            color: "#FFFFFF",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 16,
            fontWeight: 800,
          }}
        >
          ●
        </span>
        {stepBadge}
      </div>
    );
  };

  const renderBody = () => {
    if (type === "thumb_numbered_list") {
      // Neo-Brutalist Numbered Feature List / Cheat Sheet (Ref 4 "LEVEL UP ↑" & Ref 7 "CONTEKAN PILIH MODEL")
      // lines: ["LeftLabel -> RightTag", ...] or plain ["Item 1", "Item 2", ...]
      const rowColors = ["#BAE6FD", "#FDE68A", "#FECDD3", "#BBF7D0", "#DDD6FE"];
      const badgeLabel = calloutRight || "LEVEL UP ↑";
      const rows = lines.length > 0 ? lines.slice(0, 5) : ["Item 1 -> Detail", "Item 2 -> Detail", "Item 3 -> Detail"];
      return (
        <div
          style={{
            width: Math.max(width, 840),
            backgroundColor: "#FFFFFF",
            borderRadius: 34,
            padding: "30px 32px 26px",
            border: "4px solid #101A30",
            boxShadow: "0px 14px 36px rgba(16, 26, 48, 0.14), 0px 8px 0px #101A30",
            display: "flex",
            flexDirection: "column",
            gap: 16,
          }}
        >
          {/* Header row with icon + bold title + tilted accent badge */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 14,
                  backgroundColor: accentColor,
                  border: "3px solid #101A30",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#FFFFFF",
                  fontSize: 28,
                  fontWeight: 900,
                }}
              >
                ✦
              </div>
              <span style={{ fontFamily: sansFont, fontSize: 34, fontWeight: 900, color: "#101A30", letterSpacing: "-0.02em" }}>
                {title || "CONTEKAN RINGKAS"}
              </span>
            </div>
            <div
              style={{
                backgroundColor: accentColor,
                color: "#FFFFFF",
                border: "3px solid #101A30",
                boxShadow: "4px 5px 0px #101A30",
                borderRadius: 999,
                padding: "8px 22px",
                fontFamily: sansFont,
                fontSize: 22,
                fontWeight: 900,
                transform: "rotate(-3deg)",
                letterSpacing: "0.04em",
              }}
            >
              {badgeLabel}
            </div>
          </div>

          {/* Numbered pill rows */}
          <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
            {rows.map((raw, idx) => {
              const hasArrow = raw.includes("->");
              const [leftPart, rightPart] = hasArrow ? raw.split("->").map((s) => s.trim()) : [raw, ""];
              return (
                <div
                  key={`tnl-${idx}`}
                  style={{
                    backgroundColor: "#FFFFFF",
                    border: "3px solid #101A30",
                    boxShadow: "0px 5px 0px #101A30",
                    borderRadius: 18,
                    padding: "13px 18px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 14,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                    <span
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: "50%",
                        backgroundColor: accentColor,
                        border: "2.5px solid #101A30",
                        color: "#FFFFFF",
                        fontFamily: sansFont,
                        fontSize: 21,
                        fontWeight: 900,
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      {idx + 1}
                    </span>
                    <span style={{ fontFamily: sansFont, fontSize: 26, fontWeight: 800, color: "#101A30" }}>
                      {leftPart}
                    </span>
                  </div>
                  {rightPart && (
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <span style={{ color: accentColor, fontSize: 26, fontWeight: 900 }}>→</span>
                      <span
                        style={{
                          backgroundColor: rowColors[idx % rowColors.length],
                          border: "2.5px solid #101A30",
                          borderRadius: 12,
                          padding: "6px 16px",
                          fontFamily: sansFont,
                          fontSize: 21,
                          fontWeight: 800,
                          color: "#101A30",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {rightPart}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {subtitle && (
            <div
              style={{
                marginTop: 4,
                textAlign: "center",
                fontFamily: monoFont,
                fontSize: 20,
                fontWeight: 700,
                color: "#101A30",
              }}
            >
              {subtitle}
            </div>
          )}
        </div>
      );
    }

    if (type === "thumb_bento_grid") {
      // Neo-Brutalist 6-Tile Numbered Dashboard / Office Grid (Ref 5 "KANTOR CLAUDE")
      // lines: up to 6 items ("Emoji|Label" or plain "Label")
      const defaultGlyphs = ["⚡", "🧠", "🔒", "🚀", "⚙️", "🌐"];
      const items = (lines.length > 0 ? lines : ["Modul 1", "Modul 2", "Modul 3", "Modul 4", "Modul 5", "Modul 6"]).slice(0, 6);
      return (
        <div
          style={{
            position: "relative",
            width: Math.max(width, 840),
            backgroundColor: "#F5F2EA",
            borderRadius: 30,
            border: "4px solid #101A30",
            boxShadow: "0px 10px 0px #101A30",
            padding: "46px 28px 34px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          {/* Floating dark top banner */}
          <div
            style={{
              position: "absolute",
              top: -28,
              backgroundColor: "#18181B",
              color: "#FFFFFF",
              border: "3.5px solid #101A30",
              boxShadow: `5px 5px 0px ${accentColor}`,
              borderRadius: 18,
              padding: "10px 30px",
              display: "flex",
              alignItems: "center",
              gap: 12,
              fontFamily: sansFont,
              fontSize: 28,
              fontWeight: 900,
              letterSpacing: "0.03em",
            }}
          >
            <span style={{ color: accentColor }}>✦</span>
            <span>{title || "ARSITEKTUR SISTEM"}</span>
          </div>

          <div
            style={{
              width: "100%",
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 20,
            }}
          >
            {items.map((raw, idx) => {
              const parts = raw.includes("|") ? raw.split("|").map((s) => s.trim()) : [defaultGlyphs[idx % defaultGlyphs.length], raw];
              return (
                <div
                  key={`tbg-${idx}`}
                  style={{
                    position: "relative",
                    backgroundColor: "#FFFFFF",
                    border: "3px solid #101A30",
                    boxShadow: "0px 6px 0px #101A30",
                    borderRadius: 20,
                    padding: "24px 14px 18px",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 10,
                    minHeight: 175,
                  }}
                >
                  <span
                    style={{
                      position: "absolute",
                      top: -12,
                      left: -10,
                      width: 34,
                      height: 34,
                      borderRadius: "50%",
                      backgroundColor: accentColor,
                      border: "2.5px solid #101A30",
                      color: "#FFFFFF",
                      fontFamily: sansFont,
                      fontSize: 18,
                      fontWeight: 900,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {idx + 1}
                  </span>
                  <div style={{ fontSize: 46, lineHeight: 1 }}>{parts[0]}</div>
                  <div
                    style={{
                      fontFamily: sansFont,
                      fontSize: 21,
                      fontWeight: 800,
                      color: "#101A30",
                      textAlign: "center",
                      lineHeight: 1.2,
                    }}
                  >
                    {parts[1]}
                  </div>
                </div>
              );
            })}
          </div>
          {/* Bottom red/accent carpet doormat tab like Ref 5 */}
          <div
            style={{
              position: "absolute",
              bottom: 0,
              width: 130,
              height: 22,
              backgroundColor: accentColor,
              borderTop: "3px solid #101A30",
              borderLeft: "3px solid #101A30",
              borderRight: "3px solid #101A30",
              borderTopLeftRadius: 10,
              borderTopRightRadius: 10,
            }}
          />
        </div>
      );
    }

    if (type === "thumb_hub_spokes") {
      // Neo-Brutalist Central Hub Connected to 5 Numbered Satellite Cards (Ref 3 & Ref 6)
      // lines: up to 5 items ("Emoji|Label" or plain "Label")
      const defaultGlyphs = ["⚡", "🪨", "🧭", "⚙️", "🛡️"];
      const tileBgs = [accentColor, "#F5F2EA", "#BAE6FD", "#F5F2EA", accentColor];
      const items = (lines.length > 0 ? lines : ["Pilar 1", "Pilar 2", "Pilar 3", "Pilar 4", "Pilar 5"]).slice(0, 5);
      const positions = [
        { x: 155, y: 120, rot: -4 },
        { x: 705, y: 120, rot: 4 },
        { x: 145, y: 365, rot: -3 },
        { x: 715, y: 365, rot: 3 },
        { x: 430, y: 525, rot: 0 },
      ];
      return (
        <div
          style={{
            position: "relative",
            width: 860,
            height: 625,
            backgroundColor: "#FFFFFF",
            borderRadius: 34,
            border: "4px solid #101A30",
            boxShadow: "0px 14px 36px rgba(16, 26, 48, 0.14), 0px 8px 0px #101A30",
            overflow: "hidden",
          }}
        >
          {/* Dashed connector spokes from center (430, 265) to each satellite */}
          <svg width="860" height="625" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
            {items.map((_, idx) => {
              const p = positions[idx];
              return (
                <g key={`spk-${idx}`}>
                  <line
                    x1={430}
                    y1={265}
                    x2={p.x}
                    y2={p.y}
                    stroke="#101A30"
                    strokeWidth="9"
                    strokeLinecap="round"
                  />
                  <line
                    x1={430}
                    y1={265}
                    x2={p.x}
                    y2={p.y}
                    stroke={accentColor}
                    strokeWidth="4"
                    strokeDasharray="10 10"
                    strokeLinecap="round"
                  />
                </g>
              );
            })}
          </svg>

          {/* Central Hub Card */}
          <div
            style={{
              position: "absolute",
              left: 430,
              top: 265,
              transform: "translate(-50%, -50%)",
              width: 225,
              height: 200,
              backgroundColor: "#FFFFFF",
              border: "4px solid #101A30",
              boxShadow: "0px 8px 0px #101A30",
              borderRadius: 26,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
              zIndex: 5,
            }}
          >
            <div
              style={{
                width: 84,
                height: 84,
                borderRadius: 20,
                backgroundColor: accentColor,
                border: "3px solid #101A30",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#FFFFFF",
                fontSize: 44,
                fontWeight: 900,
              }}
            >
              ✦
            </div>
            <div style={{ fontFamily: sansFont, fontSize: 24, fontWeight: 900, color: "#101A30", textAlign: "center", padding: "0 10px" }}>
              {title || "CORE HUB"}
            </div>
          </div>

          {/* 5 Numbered Satellite Tiles */}
          {items.map((raw, idx) => {
            const p = positions[idx];
            const parts = raw.includes("|") ? raw.split("|").map((s) => s.trim()) : [defaultGlyphs[idx % defaultGlyphs.length], raw];
            const isAccentBg = tileBgs[idx % tileBgs.length] === accentColor;
            return (
              <div
                key={`sat-${idx}`}
                style={{
                  position: "absolute",
                  left: p.x,
                  top: p.y,
                  transform: `translate(-50%, -50%) rotate(${p.rot}deg)`,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 6,
                  zIndex: 4,
                }}
              >
                <div
                  style={{
                    position: "relative",
                    width: 128,
                    height: 116,
                    backgroundColor: tileBgs[idx % tileBgs.length],
                    border: "3.5px solid #101A30",
                    boxShadow: "0px 6px 0px #101A30",
                    borderRadius: 22,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 48,
                    color: isAccentBg ? "#FFFFFF" : "#101A30",
                  }}
                >
                  <span
                    style={{
                      position: "absolute",
                      top: -12,
                      left: -12,
                      width: 34,
                      height: 34,
                      borderRadius: "50%",
                      backgroundColor: "#101A30",
                      color: "#FFFFFF",
                      fontFamily: sansFont,
                      fontSize: 18,
                      fontWeight: 900,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {idx + 1}
                  </span>
                  <span>{parts[0]}</span>
                </div>
                <span
                  style={{
                    fontFamily: sansFont,
                    fontSize: 20,
                    fontWeight: 900,
                    color: "#101A30",
                    backgroundColor: "rgba(255,255,255,0.92)",
                    padding: "2px 10px",
                    borderRadius: 8,
                    whiteSpace: "nowrap",
                  }}
                >
                  {parts[1]}
                </span>
              </div>
            );
          })}
        </div>
      );
    }

    if (type === "thumb_compare_cards") {
      // 3 Side-by-Side Tinted Cards Linked by Accent Bars (Ref 2 & Ref 8)
      // lines: 3 items ("Emoji|Label|Sub" or plain "Label")
      const items = (lines.length > 0 ? lines : ["⚡|Tahap 1", "🧠|Tahap 2", "🚀|Tahap 3"]).slice(0, 3);
      const rots = [-2.5, 0, 2.5];
      return (
        <div
          style={{
            width: Math.max(width, 860),
            backgroundColor: "#FFFFFF",
            borderRadius: 32,
            border: "4px solid #101A30",
            boxShadow: "0px 14px 36px rgba(16,26,48,0.12), 0px 8px 0px #101A30",
            padding: "28px 26px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 14,
          }}
        >
          {items.map((raw, idx) => {
            const parts = raw.includes("|") ? raw.split("|").map((s) => s.trim()) : ["⚡", raw, ""];
            return (
              <React.Fragment key={`tcc-${idx}`}>
                <div
                  style={{
                    flex: 1,
                    backgroundColor: idx === 2 ? "#FEF3C7" : "#F8FAFC",
                    border: "3.5px solid #101A30",
                    boxShadow: "0px 7px 0px #101A30",
                    borderRadius: 24,
                    padding: "22px 16px",
                    transform: `rotate(${rots[idx]}deg)`,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 14,
                    minHeight: 280,
                    justifyContent: "space-between",
                  }}
                >
                  <div
                    style={{
                      width: "100%",
                      height: 110,
                      borderRadius: 16,
                      backgroundColor: idx === 2 ? accentColor : "#DBEAFE",
                      border: "2.5px solid #101A30",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 54,
                    }}
                  >
                    {parts[0]}
                  </div>
                  <div
                    style={{
                      backgroundColor: "#FFFFFF",
                      border: "2.5px solid #101A30",
                      borderRadius: 999,
                      padding: "6px 18px",
                      fontFamily: sansFont,
                      fontSize: 22,
                      fontWeight: 900,
                      color: "#101A30",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {parts[1]}
                  </div>
                  {parts[2] && (
                    <div style={{ fontFamily: monoFont, fontSize: 15, fontWeight: 700, color: "#475569", textAlign: "center" }}>
                      {parts[2]}
                    </div>
                  )}
                </div>
                {idx < items.length - 1 && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8, flexShrink: 0 }}>
                    <span style={{ width: 28, height: 9, borderRadius: 4, backgroundColor: accentColor, border: "2px solid #101A30" }} />
                    <span style={{ width: 28, height: 9, borderRadius: 4, backgroundColor: accentColor, border: "2px solid #101A30" }} />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      );
    }

    if (type === "editorial_collage_cover") {
      // Viral Tech-Editorial Cover (Mixed Serif/Italic + Bold Sans top headline + subtitle,
      // designed to pair with mascot at bottom-center surrounded radially by story artifacts!)
      // lines: [line1Before, accentItalicWord, line2After, pillMeta, promptBoxText, vfxTag]
      const line1 = lines[0] || title || "Sejarah Dunia Film:";
      const accentPhrase = lines[1] || "Hitam-Putih";
      const line2 = lines[2] || "ke CGI & AI.";
      const metaBadge = headerText || "✦ @TheEngineer · 130 Tahun Sinema";
      const promptText = lines[3] || "Buat adegan sinematik 4K, efek CGI + AI...";
      const sliderLabel = lines[4] || "VFX Speed · 10x";
      const promptFooter = lines[5] || "+ AI Video · Sinematik";
      const windowTitle = lines[6] || "▶ cinema_vfx.mp4";
      const tick1 = lines[7] || "1895 B&W";
      const tick2 = lines[8] || "1993 CGI";
      const tick3 = lines[9] || "AI 4K";

      return (
        <div
          style={{
            width: 1020,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
            position: "relative",
          }}
        >
          {/* Subtle top dark editorial pill badge (like Ref 4 "✦ ChatGPT Images 2.6 · rilis 4 Nov") */}
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              backgroundColor: "#18181B",
              color: "#FFFFFF",
              borderRadius: 999,
              padding: "10px 26px",
              boxShadow: "0px 10px 26px rgba(24, 24, 27, 0.18)",
              fontFamily: monoFont,
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: "0.02em",
              marginBottom: 24,
            }}
          >
            <span style={{ color: accentColor }}>✦</span>
            <span>{metaBadge.replace(/^✦\s*/, "")}</span>
          </div>

          {/* Mixed Editorial Kinetic Typography Headline */}
          <div
            style={{
              position: "relative",
              fontFamily: sansFont,
              fontSize: 76,
              fontWeight: 800,
              lineHeight: 1.18,
              color: "#101A30",
              letterSpacing: "-0.025em",
              maxWidth: 960,
            }}
          >
            {(() => {
              const parts1 = line1.trim().split(/\s+/);
              const firstW = parts1[0] ?? "";
              const restW = parts1.slice(1).join(" ");
              return (
                <div>
                  <span
                    style={{
                      fontFamily: serifItalicFont,
                      fontStyle: "italic",
                      textDecoration: "underline",
                      textUnderlineOffset: "8px",
                      textDecorationThickness: "4px",
                      marginRight: restW ? 16 : 0,
                    }}
                  >
                    {firstW}
                  </span>
                  {restW && <span>{restW}</span>}
                </div>
              );
            })()}
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "center",
                alignItems: "center",
                gap: "10px 18px",
                marginTop: 8,
              }}
            >
              <span
                style={{
                  fontFamily: sansFont,
                  fontWeight: 900,
                  fontSize: 82,
                  color: "#DC4C46",
                  WebkitTextStroke: "2px #101A30",
                  textShadow: "4px 4px 0px #101A30",
                  letterSpacing: "-0.03em",
                  lineHeight: 1,
                }}
              >
                {accentPhrase}
              </span>
              {line2 && (
                <span
                  style={{
                    display: "inline-block",
                    backgroundColor: "#22252A",
                    color: "#FFFFFF",
                    padding: "6px 24px 10px",
                    borderRadius: 14,
                    boxShadow: "0px 6px 0px #DC4C46",
                    transform: "rotate(-1.5deg)",
                    fontSize: 68,
                    fontWeight: 800,
                    lineHeight: 1.05,
                  }}
                >
                  {line2}
                </span>
              )}
            </div>
            {/* 4-point editorial sparkle accent */}
            <span
              style={{
                position: "absolute",
                right: -12,
                top: 56,
                fontSize: 44,
                color: accentColor,
                lineHeight: 1,
              }}
            >
              ✦
            </span>
          </div>

          {/* Crisp Italic Serif Editorial Subtitle directly below headline */}
          {subtitle && (
            <div
              style={{
                marginTop: 22,
                fontFamily: serifItalicFont,
                fontStyle: "italic",
                fontSize: 34,
                fontWeight: 700,
                color: "#334155",
                maxWidth: 860,
                lineHeight: 1.28,
              }}
            >
              {subtitle}
            </div>
          )}

          {/* Varied Tactile Editorial Widgets Strip (8 styles via calloutLeft / calloutRight; set calloutLeft="none" for header-only) */}
          {calloutLeft !== "none" && (
          <div
            style={{
              marginTop: 46,
              width: 920,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "0 8px",
              gap: 24,
              transform: "scale(1.06)",
              transformOrigin: "top center",
            }}
          >
            {(() => {
              const leftKind = (calloutLeft || "prompt_box").toLowerCase();
              const rightKind = (calloutRight || "media_player").toLowerCase();
              const leftItems = promptFooter.includes("|")
                ? promptFooter.split("|").map((s) => s.trim())
                : [tick1, tick2, tick3];
              const rightItems = [tick1, tick2, tick3];

              const renderWidget = (kind: string, isLeft: boolean) => {
                const rot = isLeft ? "-2.5deg" : "2.8deg";
                const mainText = isLeft ? promptText : sliderLabel;
                const subText = isLeft ? promptFooter : windowTitle;
                const items = isLeft ? leftItems : rightItems;

                if (kind === "newspaper") {
                  return (
                    <div
                      style={{
                        width: 440,
                        backgroundColor: "#FAF7EE",
                        borderRadius: 10,
                        padding: "14px 18px",
                        border: "2.5px solid #101A30",
                        boxShadow: "5px 6px 0px #101A30",
                        transform: `rotate(${rot})`,
                        textAlign: "left",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          borderBottom: "3px double #101A30",
                          paddingBottom: 6,
                          marginBottom: 8,
                          fontFamily: monoFont,
                          fontSize: 13,
                          fontWeight: 700,
                          color: "#101A30",
                          letterSpacing: "0.08em",
                        }}
                      >
                        <span>THE ENGINEER DAILY</span>
                        <span style={{ color: accentColor }}>EDISI KHUSUS</span>
                      </div>
                      <div
                        style={{
                          fontFamily: serifFont,
                          fontSize: 23,
                          fontWeight: 800,
                          color: "#101A30",
                          lineHeight: 1.18,
                          marginBottom: 8,
                        }}
                      >
                        {mainText}
                      </div>
                      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 5 }}>
                          <div style={{ height: 5, width: "92%", backgroundColor: "rgba(16,26,48,0.18)", borderRadius: 2 }} />
                          <div style={{ height: 5, width: "76%", backgroundColor: "rgba(16,26,48,0.14)", borderRadius: 2 }} />
                        </div>
                        <span
                          style={{
                            fontFamily: monoFont,
                            fontSize: 13,
                            fontWeight: 700,
                            backgroundColor: accentColor,
                            color: "#FFFFFF",
                            padding: "4px 10px",
                            borderRadius: 6,
                          }}
                        >
                          {subText.replace(/^\+\s*/, "")}
                        </span>
                      </div>
                    </div>
                  );
                }

                if (kind === "notification") {
                  return (
                    <div
                      style={{
                        width: 445,
                        backgroundColor: "rgba(255,255,255,0.96)",
                        borderRadius: 22,
                        padding: "16px 20px",
                        border: "2.5px solid #101A30",
                        boxShadow: "0px 16px 34px rgba(16, 26, 48, 0.14)",
                        transform: `rotate(${rot})`,
                        textAlign: "left",
                        display: "flex",
                        alignItems: "flex-start",
                        gap: 14,
                      }}
                    >
                      <div
                        style={{
                          width: 46,
                          height: 46,
                          borderRadius: 14,
                          backgroundColor: accentColor,
                          color: "#FFFFFF",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 22,
                          fontWeight: 800,
                          flexShrink: 0,
                          boxShadow: "0px 4px 10px rgba(0,0,0,0.15)",
                        }}
                      >
                        !
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                          <span style={{ fontFamily: monoFont, fontSize: 14, fontWeight: 700, color: accentColor, letterSpacing: "0.04em" }}>
                            {subText.replace(/^[+▶]\s*/, "")}
                          </span>
                          <span style={{ fontFamily: monoFont, fontSize: 12, color: "#64748B" }}>BARU SAJA</span>
                        </div>
                        <div style={{ fontFamily: sansFont, fontSize: 20, fontWeight: 800, color: "#101A30", lineHeight: 1.25 }}>
                          {mainText}
                        </div>
                      </div>
                    </div>
                  );
                }

                if (kind === "card_list") {
                  return (
                    <div
                      style={{
                        width: 420,
                        backgroundColor: "#FFFFFF",
                        borderRadius: 20,
                        padding: "16px 20px",
                        border: "2.5px solid #101A30",
                        boxShadow: "5px 6px 0px #101A30",
                        transform: `rotate(${rot})`,
                        textAlign: "left",
                      }}
                    >
                      <div style={{ fontFamily: monoFont, fontSize: 15, fontWeight: 700, color: accentColor, marginBottom: 10 }}>
                        {mainText}
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        {items.slice(0, 3).map((item, idx) => (
                          <div
                            key={`cl-${idx}`}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 10,
                              backgroundColor: "#F8FAFC",
                              padding: "6px 10px",
                              borderRadius: 10,
                              border: "1.5px solid rgba(16,26,48,0.1)",
                            }}
                          >
                            <span
                              style={{
                                width: 22,
                                height: 22,
                                borderRadius: 6,
                                backgroundColor: idx === 2 ? accentColor : "#101A30",
                                color: "#FFFFFF",
                                display: "inline-flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: 13,
                                fontWeight: 800,
                              }}
                            >
                              ✓
                            </span>
                            <span style={{ fontFamily: sansFont, fontSize: 17, fontWeight: 700, color: "#101A30" }}>{item}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                }

                if (kind === "stacked_pages") {
                  return (
                    <div style={{ position: "relative", width: 410, height: 146, transform: `rotate(${rot})` }}>
                      {/* Back page 2 */}
                      <div
                        style={{
                          position: "absolute",
                          inset: 0,
                          backgroundColor: "#F5DC5A",
                          borderRadius: 16,
                          border: "2.5px solid #101A30",
                          transform: "translate(12px, -10px) rotate(3.5deg)",
                        }}
                      />
                      {/* Back page 1 */}
                      <div
                        style={{
                          position: "absolute",
                          inset: 0,
                          backgroundColor: "#E2E8F0",
                          borderRadius: 16,
                          border: "2.5px solid #101A30",
                          transform: "translate(6px, -5px) rotate(1.8deg)",
                        }}
                      />
                      {/* Front page */}
                      <div
                        style={{
                          position: "relative",
                          width: "100%",
                          height: "100%",
                          backgroundColor: "#FFFFFF",
                          borderRadius: 16,
                          border: "2.5px solid #101A30",
                          boxShadow: "0px 10px 24px rgba(16,26,48,0.12)",
                          padding: "14px 18px",
                          textAlign: "left",
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "space-between",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span
                            style={{
                              fontFamily: monoFont,
                              fontSize: 13,
                              fontWeight: 700,
                              color: "#FFFFFF",
                              backgroundColor: accentColor,
                              padding: "3px 10px",
                              borderRadius: 999,
                            }}
                          >
                            {subText.replace(/^[+▶]\s*/, "")}
                          </span>
                          <span style={{ fontFamily: monoFont, fontSize: 13, color: "#64748B", fontWeight: 700 }}>3 HAL</span>
                        </div>
                        <div style={{ fontFamily: sansFont, fontSize: 20, fontWeight: 800, color: "#101A30", lineHeight: 1.25 }}>
                          {mainText}
                        </div>
                        <div style={{ display: "flex", gap: 6 }}>
                          {items.slice(0, 3).map((tag, i) => (
                            <span
                              key={`sp-${i}`}
                              style={{
                                fontFamily: monoFont,
                                fontSize: 12,
                                fontWeight: 700,
                                color: "#334155",
                                backgroundColor: "#F1F5F9",
                                padding: "3px 8px",
                                borderRadius: 6,
                              }}
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                }

                if (kind === "rank_bars") {
                  const widths = ["94%", "68%", "34%"];
                  const colors = [accentColor, "#101A30", "#94A3B8"];
                  return (
                    <div
                      style={{
                        width: 420,
                        backgroundColor: "#FFFFFF",
                        borderRadius: 20,
                        padding: "15px 18px",
                        border: "2.5px solid #101A30",
                        boxShadow: "5px 6px 0px #101A30",
                        transform: `rotate(${rot})`,
                        textAlign: "left",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
                        <span style={{ fontFamily: monoFont, fontSize: 14, fontWeight: 700, color: "#101A30" }}>
                          {mainText}
                        </span>
                        <span style={{ fontFamily: monoFont, fontSize: 13, fontWeight: 700, color: accentColor }}>TOP 3</span>
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        {items.slice(0, 3).map((label, idx) => (
                          <div key={`rb-${idx}`} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <span style={{ fontFamily: monoFont, fontSize: 13, fontWeight: 800, color: "#101A30", width: 24 }}>
                              #{idx + 1}
                            </span>
                            <div style={{ flex: 1, height: 22, backgroundColor: "#F1F5F9", borderRadius: 7, overflow: "hidden", position: "relative" }}>
                              <div
                                style={{
                                  width: widths[idx],
                                  height: "100%",
                                  backgroundColor: colors[idx],
                                  borderRadius: 7,
                                  display: "flex",
                                  alignItems: "center",
                                  paddingLeft: 8,
                                }}
                              >
                                <span style={{ fontFamily: monoFont, fontSize: 12, fontWeight: 700, color: "#FFFFFF", whiteSpace: "nowrap" }}>
                                  {label}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                }

                if (kind === "tile_row") {
                  return (
                    <div
                      style={{
                        width: 440,
                        display: "flex",
                        gap: 10,
                        transform: `rotate(${rot})`,
                      }}
                    >
                      {items.slice(0, 3).map((tileText, idx) => {
                        const parts = tileText.split(" ");
                        const topTok = parts[0] || tileText;
                        const botTok = parts.slice(1).join(" ") || "ERA";
                        const isHighlight = idx === 2;
                        return (
                          <div
                            key={`tr-${idx}`}
                            style={{
                              flex: 1,
                              backgroundColor: isHighlight ? accentColor : "#FFFFFF",
                              color: isHighlight ? "#FFFFFF" : "#101A30",
                              borderRadius: 16,
                              padding: "14px 10px",
                              border: "2.5px solid #101A30",
                              boxShadow: "4px 5px 0px #101A30",
                              textAlign: "center",
                              display: "flex",
                              flexDirection: "column",
                              justifyContent: "center",
                              gap: 4,
                            }}
                          >
                            <div style={{ fontFamily: sansFont, fontSize: 22, fontWeight: 900, lineHeight: 1.1 }}>{topTok}</div>
                            <div
                              style={{
                                fontFamily: monoFont,
                                fontSize: 13,
                                fontWeight: 700,
                                opacity: isHighlight ? 0.95 : 0.72,
                              }}
                            >
                              {botTok}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                }

                if (kind === "media_player") {
                  return (
                    <div
                      style={{
                        width: 390,
                        backgroundColor: "#FFFFFF",
                        borderRadius: 18,
                        overflow: "hidden",
                        boxShadow: "0px 16px 36px rgba(16, 26, 48, 0.12)",
                        border: "2px solid #101A30",
                        transform: `rotate(${rot})`,
                        textAlign: "left",
                      }}
                    >
                      <div
                        style={{
                          backgroundColor: "#1D4ED8",
                          color: "#FFFFFF",
                          padding: "7px 14px",
                          fontFamily: monoFont,
                          fontSize: 16,
                          fontWeight: 700,
                          display: "flex",
                          justifyContent: "space-between",
                        }}
                      >
                        <span>{subText}</span>
                        <span>◫ ×</span>
                      </div>
                      <div style={{ padding: "14px 16px", backgroundColor: "#F8FAFC" }}>
                        <div style={{ fontFamily: monoFont, fontSize: 16, fontWeight: 700, color: "#334155", marginBottom: 10 }}>
                          {mainText}
                        </div>
                        <div style={{ position: "relative", height: 8, backgroundColor: "#E2E8F0", borderRadius: 999 }}>
                          <div style={{ width: "78%", height: "100%", backgroundColor: accentColor, borderRadius: 999 }} />
                          <div
                            style={{
                              position: "absolute",
                              left: "76%",
                              top: -6,
                              width: 20,
                              height: 20,
                              borderRadius: "50%",
                              backgroundColor: "#FFFFFF",
                              border: `3.5px solid ${accentColor}`,
                            }}
                          />
                        </div>
                        <div style={{ marginTop: 8, display: "flex", justifyContent: "space-between", fontFamily: monoFont, fontSize: 14, color: "#64748B" }}>
                          <span>{items[0]}</span>
                          <span>{items[1]}</span>
                          <span style={{ color: accentColor, fontWeight: 700 }}>{items[2]}</span>
                        </div>
                      </div>
                    </div>
                  );
                }

                // Default: prompt_box
                return (
                  <div
                    style={{
                      width: 460,
                      backgroundColor: "#FFFFFF",
                      borderRadius: 22,
                      padding: "18px 22px",
                      boxShadow: "0px 16px 36px rgba(16, 26, 48, 0.11)",
                      border: "1.5px solid rgba(16, 26, 48, 0.08)",
                      transform: `rotate(${rot})`,
                      textAlign: "left",
                    }}
                  >
                    <div style={{ fontFamily: sansFont, fontSize: 22, fontWeight: 700, color: "#1E293B", lineHeight: 1.3 }}>
                      {mainText} <span style={{ color: accentColor }}>✦</span>
                    </div>
                    <div style={{ marginTop: 14, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontFamily: monoFont, fontSize: 17, color: "#64748B" }}>{subText}</span>
                      <span
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: "50%",
                          backgroundColor: accentColor,
                          color: "#FFFFFF",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 18,
                          fontWeight: 800,
                        }}
                      >
                        ↑
                      </span>
                    </div>
                  </div>
                );
              };

              return (
                <>
                  {renderWidget(leftKind, true)}
                  {renderWidget(rightKind, false)}
                </>
              );
            })()}
          </div>
          )}
        </div>
      );
    }

    if (type === "card_3d_showcase") {
      // 3D Perspective Tilting Showcase Card with glass specular sheen sweep & floating depth badge
      const tiltY = Math.sin(localFrame * 0.05) * 9 - interpolate(enterSpring, [0, 1], [24, 0]);
      const tiltX = Math.cos(localFrame * 0.04) * 4 + 3;
      const sheenX = interpolate(localFrame % 95, [0, 55, 95], [-140, 140, 140]);
      return (
        <div style={{ perspective: 1100, width: Math.max(width, 840) }}>
          <div
            style={{
              position: "relative",
              backgroundColor: "#FFFFFF",
              border: "3.5px solid #18181B",
              borderRadius: 28,
              padding: "30px 34px",
              boxShadow: "14px 18px 0px rgba(15, 23, 42, 0.90)",
              transform: `rotateY(${tiltY.toFixed(2)}deg) rotateX(${tiltX.toFixed(2)}deg)`,
              transformStyle: "preserve-3d",
              overflow: "hidden",
            }}
          >
            {/* Animated glass specular sheen */}
            <div
              style={{
                position: "absolute",
                inset: 0,
                background:
                  "linear-gradient(115deg, transparent 35%, rgba(56, 189, 248, 0.22) 50%, transparent 65%)",
                transform: `translateX(${sheenX}%)`,
                pointerEvents: "none",
              }}
            />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <span
                style={{
                  fontFamily: monoFont,
                  fontSize: 20,
                  fontWeight: 700,
                  color: accentColor,
                  backgroundColor: "rgba(2, 132, 199, 0.12)",
                  padding: "6px 16px",
                  borderRadius: 999,
                }}
              >
                ◆ {headerText || "3D SHOWCASE"}
              </span>
              {calloutRight && (
                <span
                  style={{
                    fontFamily: sansFont,
                    fontSize: 22,
                    fontWeight: 800,
                    backgroundColor: accentColor,
                    color: "#FFFFFF",
                    border: "2.5px solid #18181B",
                    borderRadius: 12,
                    padding: "6px 16px",
                    boxShadow: "0px 4px 0px #18181B",
                  }}
                >
                  {calloutRight}
                </span>
              )}
            </div>
            <div
              style={{
                fontFamily: serifFont,
                fontSize: 48,
                fontWeight: 800,
                color: "#101A30",
                lineHeight: 1.12,
                letterSpacing: "-0.02em",
                marginBottom: 12,
              }}
            >
              {accentWord && title.includes(accentWord) ? (
                <>
                  {title.split(accentWord)[0]}
                  <span
                    style={{
                      display: "inline-block",
                      backgroundColor: "#DC4C46",
                      color: "#FFFFFF",
                      padding: "2px 14px 4px",
                      borderRadius: 10,
                      border: "2.5px solid #101A30",
                      boxShadow: "0px 4px 0px #101A30",
                      transform: "rotate(-1.4deg)",
                      margin: "0 4px",
                    }}
                  >
                    {accentWord}
                  </span>
                  {title.split(accentWord).slice(1).join(accentWord)}
                </>
              ) : (
                title
              )}
            </div>
            {subtitle && (
              <div style={{ fontFamily: serifItalicFont, fontStyle: "italic", fontSize: 25, color: "#334155", lineHeight: 1.4 }}>
                {subtitle}
              </div>
            )}
          </div>
        </div>
      );
    }

    if (type === "world_route_map") {
      // Animated Editorial Travel / Tech Route Map with curved SVG flight paths & pulsing city pins
      const routeNodes =
        nodes.length >= 2
          ? nodes.slice(0, 3)
          : [
              { label: "Silicon Valley" },
              { label: "Beijing" },
              { label: "Hangzhou" },
            ];
      const pinCoords =
        routeNodes.length === 2
          ? [
              { x: 185, y: 265, color: "#0EA5E9" },
              { x: 745, y: 185, color: "#10B981" },
            ]
          : [
              { x: 165, y: 270, color: "#0EA5E9" },
              { x: 515, y: 155, color: "#8B5CF6" },
              { x: 780, y: 255, color: "#10B981" },
            ];
      const draw1 = interpolate(localFrame, [8, 38], [520, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      const draw2 = interpolate(localFrame, [32, 62], [440, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

      return (
        <div
          style={{
            width: Math.max(width, 920),
            backgroundColor: "#FFFFFF",
            border: "3.5px solid #18181B",
            borderRadius: 26,
            boxShadow: "0px 10px 0px #18181B",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              backgroundColor: "#0F172A",
              color: "#FFFFFF",
              padding: "14px 24px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              borderBottom: "3px solid #18181B",
            }}
          >
            <span style={{ fontFamily: monoFont, fontSize: 21, fontWeight: 700 }}>
              🌐 {title || "GLOBAL TECH ROUTE"}
            </span>
            <span style={{ fontFamily: monoFont, fontSize: 18, color: "#38BDF8", fontWeight: 700 }}>
              {subtitle || "LIVE ROUTE"}
            </span>
          </div>
          <div style={{ position: "relative", height: 390, backgroundColor: "#EAF6FC" }}>
            <svg width="920" height="390" viewBox="0 0 920 390">
              {/* Subtle map latitude/longitude grid */}
              {[95, 195, 295].map((y, i) => (
                <line key={`lat-${i}`} x1="0" y1={y} x2="920" y2={y} stroke="#94A3B8" strokeWidth="1.5" strokeDasharray="6 10" opacity={0.35} />
              ))}
              {[180, 360, 540, 720].map((x, i) => (
                <line key={`lon-${i}`} x1={x} y1="0" x2={x} y2="390" stroke="#94A3B8" strokeWidth="1.5" strokeDasharray="6 10" opacity={0.35} />
              ))}
              {/* Stylized editorial landmass silhouettes */}
              <path
                d="M 55 155 Q 130 110, 235 150 Q 285 215, 230 310 Q 150 340, 85 290 Z"
                fill="#BFDBFE"
                stroke="#60A5FA"
                strokeWidth="2.5"
                opacity={0.75}
              />
              <path
                d="M 410 105 Q 560 75, 735 120 Q 855 170, 830 295 Q 725 345, 590 315 Q 455 270, 410 175 Z"
                fill="#A7F3D0"
                stroke="#34D399"
                strokeWidth="2.5"
                opacity={0.75}
              />
              {/* Animated curved flight/signal route paths */}
              <path
                d={`M ${pinCoords[0].x} ${pinCoords[0].y} Q ${(pinCoords[0].x + pinCoords[1].x) / 2} 55, ${pinCoords[1].x} ${pinCoords[1].y}`}
                fill="none"
                stroke="#0284C7"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray="520"
                strokeDashoffset={draw1}
              />
              {pinCoords.length === 3 && (
                <path
                  d={`M ${pinCoords[1].x} ${pinCoords[1].y} Q ${(pinCoords[1].x + pinCoords[2].x) / 2} 95, ${pinCoords[2].x} ${pinCoords[2].y}`}
                  fill="none"
                  stroke="#7C3AED"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray="440"
                  strokeDashoffset={draw2}
                />
              )}
              {/* Pulsing city pins */}
              {pinCoords.map((pt, idx) => {
                const pulse = 1 + 0.35 * Math.sin(localFrame * 0.16 + idx * 1.4);
                return (
                  <g key={`pin-${idx}`}>
                    <circle cx={pt.x} cy={pt.y} r={22 * pulse} fill={pt.color} opacity={0.22} />
                    <circle cx={pt.x} cy={pt.y} r="11" fill={pt.color} stroke="#18181B" strokeWidth="3.5" />
                    <circle cx={pt.x} cy={pt.y} r="4" fill="#FFFFFF" />
                  </g>
                );
              })}
            </svg>
            {/* Floating city labels */}
            {routeNodes.map((n, idx) => {
              const pt = pinCoords[idx];
              return (
                <div
                  key={`city-${idx}`}
                  style={{
                    position: "absolute",
                    left: pt.x,
                    top: pt.y + 34,
                    transform: "translateX(-50%)",
                    backgroundColor: "#FFFFFF",
                    border: "2.5px solid #18181B",
                    borderRadius: 999,
                    padding: "6px 18px",
                    boxShadow: "0px 4px 0px #18181B",
                    fontFamily: sansFont,
                    fontSize: 21,
                    fontWeight: 800,
                    color: "#0F172A",
                    whiteSpace: "nowrap",
                  }}
                >
                  📍 {n.label}
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    if (type === "erd_diagram") {
      // Modern Entity-Relationship Diagram (1 parent entity table -> 2-3 child entity tables via orthogonal crow's-foot connectors)
      const childNodes =
        nodes.length > 0
          ? nodes.slice(0, 3)
          : [
              { label: "iMac · Desktop", checked: true },
              { label: "iPod · Audio", checked: true },
              { label: "iPhone · Mobile", checked: true },
            ];
      const count = childNodes.length;
      const boxW = count === 2 ? 390 : 276;
      const parentFields =
        lines.length > 0
          ? lines.slice(0, 3)
          : ["PK  id_core", "FK  ecosystem_id", "STR era_launch"];
      const pulseT = (localFrame % 48) / 48;
      const childColors = ["#0EA5E9", "#10B981", "#8B5CF6"];

      return (
        <div
          style={{
            width: Math.max(width, 920),
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            position: "relative",
          }}
        >
          {/* Primary Entity Table Card */}
          <div
            style={{
              width: 470,
              backgroundColor: "#FFFFFF",
              border: "3px solid #18181B",
              borderRadius: 18,
              boxShadow: "0px 8px 0px #18181B",
              overflow: "hidden",
              zIndex: 2,
            }}
          >
            <div
              style={{
                backgroundColor: accentColor,
                color: "#FFFFFF",
                padding: "12px 20px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: "3px solid #18181B",
              }}
            >
              <span style={{ fontFamily: monoFont, fontSize: 23, fontWeight: 700 }}>
                ⊞ {title || "CORE_SYSTEM"}
              </span>
              <span
                style={{
                  fontFamily: monoFont,
                  fontSize: 16,
                  fontWeight: 700,
                  backgroundColor: "rgba(255,255,255,0.22)",
                  padding: "3px 10px",
                  borderRadius: 8,
                }}
              >
                {subtitle || "ENTITY · 1:N"}
              </span>
            </div>
            <div style={{ padding: "12px 18px", display: "flex", flexDirection: "column", gap: 8 }}>
              {parentFields.map((field, idx) => {
                const parts = field.split(/\s+/);
                const badge = parts[0] || "COL";
                const rest = parts.slice(1).join(" ") || field;
                const badgeBg =
                  badge === "PK" ? "#FEF3C7" : badge === "FK" ? "#DBEAFE" : "#F3F4F6";
                const badgeInk =
                  badge === "PK" ? "#B45309" : badge === "FK" ? "#1D4ED8" : "#374151";
                return (
                  <div
                    key={`pk-${idx}`}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      fontFamily: monoFont,
                      fontSize: 20,
                      color: "#18181B",
                      borderTop: idx > 0 ? "1.5px dashed #E5E7EB" : "none",
                      paddingTop: idx > 0 ? 7 : 0,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span
                        style={{
                          fontSize: 15,
                          fontWeight: 700,
                          backgroundColor: badgeBg,
                          color: badgeInk,
                          padding: "2px 8px",
                          borderRadius: 6,
                        }}
                      >
                        {badge}
                      </span>
                      <span style={{ fontWeight: 600 }}>{rest}</span>
                    </div>
                    <span style={{ fontSize: 16, color: "#9CA3AF" }}>not null</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Orthogonal ERD Crow's-Foot Connector SVG */}
          <svg
            width="920"
            height="120"
            viewBox="0 0 920 120"
            style={{ overflow: "visible", marginTop: -2, marginBottom: -2 }}
          >
            {/* Trunk down from parent */}
            <line x1="460" y1="0" x2="460" y2="54" stroke="#18181B" strokeWidth="3.5" />
            {/* One-side tick mark (1) */}
            <line x1="446" y1="18" x2="474" y2="18" stroke="#18181B" strokeWidth="3.5" />

            {/* Horizontal bus bar */}
            {count === 2 ? (
              <line x1="230" y1="54" x2="690" y2="54" stroke="#18181B" strokeWidth="3.5" />
            ) : (
              <line x1="150" y1="54" x2="770" y2="54" stroke="#18181B" strokeWidth="3.5" />
            )}

            {/* Drops + Crow's-foot many markers + animated pulse dots */}
            {(count === 2 ? [230, 690] : [150, 460, 770]).map((cx, idx) => {
              const py = pulseT < 0.4 ? pulseT / 0.4 * 54 : 54 + ((pulseT - 0.4) / 0.6) * 66;
              const px = pulseT < 0.4 ? 460 : 460 + ((cx - 460) * Math.min(1, (pulseT - 0.4) / 0.35));
              return (
                <g key={`erd-branch-${idx}`}>
                  <line x1={cx} y1="54" x2={cx} y2="118" stroke="#18181B" strokeWidth="3.5" />
                  {/* Crow's foot (N) */}
                  <line x1={cx} y1="98" x2={cx - 12} y2="118" stroke="#18181B" strokeWidth="3" />
                  <line x1={cx} y1="98" x2={cx + 12} y2="118" stroke="#18181B" strokeWidth="3" />
                  <circle cx={cx} cy="88" r="5.5" fill="#FFFFFF" stroke="#18181B" strokeWidth="3" />
                  {/* Moving data packet */}
                  <circle cx={px} cy={py} r="7" fill={childColors[idx % childColors.length]} stroke="#18181B" strokeWidth="2" />
                </g>
              );
            })}
          </svg>

          {/* Related Child Entity Cards */}
          <div style={{ display: "flex", gap: 24, justifyContent: "center", width: "100%" }}>
            {childNodes.map((node, idx) => {
              const cSpring = spring({
                frame: Math.max(0, localFrame - 10 - idx * 8),
                fps,
                config: { damping: 13, stiffness: 200, mass: 0.7 },
              });
              const col = childColors[idx % childColors.length];
              const [namePart, descPart] = (node.label || `Table ${idx + 1}`).split("·").map((s) => s.trim());
              return (
                <div
                  key={`erd-child-${idx}`}
                  style={{
                    width: boxW,
                    backgroundColor: "#FFFFFF",
                    border: "3px solid #18181B",
                    borderRadius: 16,
                    boxShadow: "0px 6px 0px #18181B",
                    overflow: "hidden",
                    transform: `scale(${interpolate(cSpring, [0, 1], [0.82, 1])})`,
                    opacity: cSpring,
                  }}
                >
                  <div
                    style={{
                      backgroundColor: col,
                      color: "#FFFFFF",
                      padding: "8px 14px",
                      fontFamily: monoFont,
                      fontSize: 18,
                      fontWeight: 700,
                      borderBottom: "2.5px solid #18181B",
                      display: "flex",
                      justifyContent: "space-between",
                    }}
                  >
                    <span>{namePart}</span>
                    <span style={{ opacity: 0.85 }}>∞</span>
                  </div>
                  <div style={{ padding: "12px 14px", display: "flex", flexDirection: "column", gap: 8, alignItems: "center" }}>
                    {node.imageSrc && (
                      <Img
                        src={node.imageSrc.startsWith("http") ? node.imageSrc : staticFile(node.imageSrc)}
                        style={{
                          width: 96,
                          height: 96,
                          objectFit: "cover",
                          borderRadius: 12,
                          border: "2px solid #E5E7EB",
                        }}
                      />
                    )}
                    <div
                      style={{
                        fontFamily: monoFont,
                        fontSize: 17,
                        fontWeight: 700,
                        color: "#334155",
                        textAlign: "center",
                      }}
                    >
                      {descPart || "FK → core_id"}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    if (type === "mind_map") {
      // Modern Organic Curved-Bezier Mind Map (Central glowing pill -> 4 curved branches left/right)
      const branchNodes =
        nodes.length > 0
          ? nodes.slice(0, 4)
          : [
              { label: "Embodied AI" },
              { label: "Sensor 3D" },
              { label: "Servo Aktuator" },
              { label: "Tangan Cekatan" },
            ];
      const palette = [
        { bg: "#E0F2FE", border: "#0284C7", dot: "#0EA5E9" },
        { bg: "#DCFCE7", border: "#15803D", dot: "#10B981" },
        { bg: "#F3E8FF", border: "#7E22CE", dot: "#8B5CF6" },
        { bg: "#FEF3C7", border: "#B45309", dot: "#F59E0B" },
      ];
      // Coordinates inside 960x540 stage
      const cx = 480;
      const cy = 270;
      const positions = [
        { x: 185, y: 105 },
        { x: 775, y: 105 },
        { x: 185, y: 435 },
        { x: 775, y: 435 },
      ];

      return (
        <div
          style={{
            width: 960,
            height: 540,
            position: "relative",
          }}
        >
          {/* Smooth S-curve Bezier Mind Map Branches */}
          <svg
            width="960"
            height="540"
            viewBox="0 0 960 540"
            style={{ position: "absolute", inset: 0, overflow: "visible" }}
          >
            {branchNodes.map((_, idx) => {
              const pos = positions[idx % 4];
              const col = palette[idx % 4];
              const midX = (cx + pos.x) / 2;
              const d = `M ${cx} ${cy} C ${midX} ${cy}, ${midX} ${pos.y}, ${pos.x} ${pos.y}`;
              const draw = interpolate(localFrame, [4 + idx * 5, 22 + idx * 5], [500, 0], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              });
              return (
                <g key={`mm-curve-${idx}`}>
                  <path
                    d={d}
                    fill="none"
                    stroke={col.border}
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeDasharray="500"
                    strokeDashoffset={draw}
                    opacity={0.78}
                  />
                  <circle cx={pos.x} cy={pos.y} r="7" fill={col.dot} stroke="#18181B" strokeWidth="2.5" />
                </g>
              );
            })}
          </svg>

          {/* 4 Surrounding Organic Pill Nodes */}
          {branchNodes.map((node, idx) => {
            const pos = positions[idx % 4];
            const col = palette[idx % 4];
            const nSpring = spring({
              frame: Math.max(0, localFrame - 12 - idx * 6),
              fps,
              config: { damping: 12, stiffness: 210, mass: 0.65 },
            });
            return (
              <div
                key={`mm-node-${idx}`}
                style={{
                  position: "absolute",
                  left: pos.x,
                  top: pos.y,
                  transform: `translate(-50%, -50%) scale(${interpolate(nSpring, [0, 1], [0.7, 1])})`,
                  opacity: nSpring,
                  backgroundColor: "#FFFFFF",
                  border: `3px solid #18181B`,
                  borderRadius: 22,
                  padding: "14px 22px",
                  boxShadow: "0px 6px 0px #18181B",
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  minWidth: 260,
                  justifyContent: "center",
                }}
              >
                <span
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: "50%",
                    backgroundColor: col.dot,
                    border: "2.5px solid #18181B",
                    flexShrink: 0,
                  }}
                />
                {node.imageSrc && (
                  <Img
                    src={node.imageSrc.startsWith("http") ? node.imageSrc : staticFile(node.imageSrc)}
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 10,
                      objectFit: "cover",
                      border: "2px solid #E5E7EB",
                    }}
                  />
                )}
                <span
                  style={{
                    fontFamily: sansFont,
                    fontSize: 24,
                    fontWeight: 800,
                    color: "#0F172A",
                    whiteSpace: "nowrap",
                  }}
                >
                  {node.label}
                </span>
              </div>
            );
          })}

          {/* Central Glowing Mind Map Core Node */}
          <div
            style={{
              position: "absolute",
              left: cx,
              top: cy,
              transform: "translate(-50%, -50%)",
              backgroundColor: accentColor,
              color: "#FFFFFF",
              border: "4px solid #18181B",
              borderRadius: 999,
              padding: "22px 42px",
              boxShadow: "0px 10px 0px #18181B",
              textAlign: "center",
              zIndex: 4,
            }}
          >
            <div style={{ fontFamily: sansFont, fontSize: 34, fontWeight: 800, lineHeight: 1.1 }}>
              {title || "ECOSYSTEM"}
            </div>
            {subtitle && (
              <div style={{ fontFamily: monoFont, fontSize: 18, fontWeight: 700, opacity: 0.9, marginTop: 4 }}>
                {subtitle}
              </div>
            )}
          </div>
        </div>
      );
    }

    if (type === "hero_title") {
      const line1 = lines[0] || title;
      const line2 = lines[1] || "";
      const highlightText = lines[2] || "";
      return (
        <div
          style={{
            width: Math.max(width, 960),
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
            gap: 24,
          }}
        >
          {/* Crisp top eyebrow badge */}
          {headerText && (
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 12,
                backgroundColor: "#FFFFFF",
                border: "3px solid #101A30",
                borderRadius: 999,
                padding: "12px 30px",
                boxShadow: "0px 6px 0px #101A30",
                fontFamily: monoFont,
                fontSize: 28,
                fontWeight: 700,
                color: accentColor,
                letterSpacing: "0.06em",
              }}
            >
              <span>⚡</span>
              <span>{headerText}</span>
            </div>
          )}

          {/* Giant Ultra-Readable Centered Title */}
          <div
            style={{
              fontFamily: sansFont,
              fontSize: 88,
              fontWeight: 800,
              lineHeight: 1.06,
              color: "#101A30",
              letterSpacing: "-0.025em",
              textShadow: "0px 4px 0px rgba(255,255,255,0.92)",
              padding: "0 16px",
            }}
          >
            {line1}
            {line2 && (
              <>
                <br />
                <span>{line2}</span>
              </>
            )}
          </div>

          {/* High-contrast kinetic highlight strip for the hook punchline */}
          {highlightText && (
            <div
              style={{
                backgroundColor: accentColor,
                color: "#FFFFFF",
                border: "3.5px solid #101A30",
                borderRadius: 22,
                padding: "18px 38px",
                boxShadow: "0px 8px 0px #101A30",
                fontFamily: sansFont,
                fontSize: 56,
                fontWeight: 800,
                lineHeight: 1.1,
                transform: "rotate(-1.2deg)",
              }}
            >
              {highlightText}
            </div>
          )}

          {/* Optional clean subtitle */}
          {subtitle && (
            <div
              style={{
                fontFamily: monoFont,
                fontSize: 30,
                fontWeight: 700,
                color: "#334155",
                backgroundColor: "rgba(255, 255, 255, 0.85)",
                border: "2px solid rgba(15, 23, 42, 0.16)",
                borderRadius: 14,
                padding: "10px 24px",
              }}
            >
              {subtitle}
            </div>
          )}
        </div>
      );
    }

    if (type === "alert_stack") {
      // Staggered springs for the 3 stacked tiers (top banner -> tilted dialog -> bottom solution pill)
      const s1 = spring({
        frame: Math.max(0, localFrame),
        fps,
        config: { damping: 14, stiffness: 200, mass: 0.7 },
      });
      const s2 = spring({
        frame: Math.max(0, localFrame - 12),
        fps,
        config: { damping: 13, stiffness: 190, mass: 0.75 },
      });
      const s3 = spring({
        frame: Math.max(0, localFrame - 24),
        fps,
        config: { damping: 14, stiffness: 200, mass: 0.7 },
      });

      const dialogHeader = lines[0] || "Session · System Notice";
      const dialogLine1 = lines[1] || "Sesi terputus otomatis...";
      const dialogLine2 = lines[2] || "Upgrade atau cari alternatif yang lebih bebas.";
      const bottomHeadline = lines[3] || "SOLUSI OPEN SOURCE MODERN";

      return (
        <div
          style={{
            width: Math.max(width, 840),
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 28,
          }}
        >
          {/* Tier 1: Calm Warm-Cream & Terracotta Top Hero Banner */}
          <div
            style={{
              width: "100%",
              backgroundColor: "#FFFBF2",
              border: "3.5px solid #18181B",
              outline: "4px solid #F3A683",
              outlineOffset: "-8px",
              borderRadius: 24,
              padding: "22px 30px",
              boxShadow: "0px 10px 0px #18181B",
              transform: `scale(${interpolate(s1, [0, 1], [0.9, 1])}) translateY(${interpolate(s1, [0, 1], [36, 0])}px)`,
              opacity: interpolate(s1, [0, 0.3], [0, 1], { extrapolateRight: "clamp" }),
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 20,
            }}
          >
            {/* Left calm sky-blue icon pill */}
            <div
              style={{
                width: 68,
                height: 68,
                borderRadius: 18,
                backgroundColor: "#DCEEFB",
                border: "3px solid #18181B",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 32,
                fontWeight: 900,
                color: "#1D4ED8",
                flexShrink: 0,
              }}
            >
              ⇄
            </div>

            {/* Center Eyebrow + Main Headline + Sub-badge */}
            <div style={{ flex: 1, textAlign: "center" }}>
              {headerText && headerText !== "terminal" && (
                <div
                  style={{
                    fontFamily: monoFont,
                    fontSize: 17,
                    fontWeight: 700,
                    color: "#6B7280",
                    letterSpacing: "1.2px",
                    textTransform: "uppercase",
                  }}
                >
                  {headerText}
                </div>
              )}
              <div
                style={{
                  fontFamily: sansFont,
                  fontSize: 40,
                  fontWeight: 800,
                  color: "#18181B",
                  lineHeight: 1.15,
                  marginTop: 4,
                }}
              >
                {title}
              </div>
              {calloutLeft && (
                <div
                  style={{
                    fontFamily: monoFont,
                    fontSize: 18,
                    fontWeight: 700,
                    color: "#D96B4F",
                    marginTop: 4,
                  }}
                >
                  {calloutLeft}
                </div>
              )}
            </div>

            {/* Right warm terracotta chevron accent */}
            <div
              style={{
                width: 54,
                height: 54,
                borderRadius: 14,
                backgroundColor: "#FDE8E2",
                border: "2.5px solid #E07A5F",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: sansFont,
                fontSize: 28,
                fontWeight: 800,
                color: "#D96B4F",
                flexShrink: 0,
              }}
            >
              »
            </div>
          </div>

          {/* Tier 2: Tilted Crisp White Dialog Card with Calm Coral Header */}
          <div
            style={{
              width: "92%",
              backgroundColor: "#FFFFFF",
              border: "3.5px solid #18181B",
              borderRadius: 22,
              overflow: "hidden",
              boxShadow: "0px 10px 0px #18181B",
              transform: `rotate(-1.8deg) scale(${interpolate(s2, [0, 1], [0.88, 1])}) translateY(${interpolate(s2, [0, 1], [40, 0])}px)`,
              opacity: interpolate(s2, [0, 0.3], [0, 1], { extrapolateRight: "clamp" }),
            }}
          >
            {/* Soft Coral-Terracotta Dialog Header */}
            <div
              style={{
                backgroundColor: "#E07A5F",
                borderBottom: "3px solid #18181B",
                padding: "12px 22px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                fontFamily: monoFont,
                fontSize: 19,
                fontWeight: 700,
                color: "#FFFFFF",
              }}
            >
              <span>{dialogHeader}</span>
              <span style={{ fontSize: 22 }}>×</span>
            </div>

            {/* Dialog Content */}
            <div
              style={{
                padding: "24px 28px 20px 28px",
                display: "flex",
                alignItems: "center",
                gap: 24,
              }}
            >
              <div
                style={{
                  width: 78,
                  height: 78,
                  borderRadius: "50%",
                  backgroundColor: "#FDE8E2",
                  border: "3.5px solid #E07A5F",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 38,
                  fontWeight: 900,
                  color: "#D95D42",
                  flexShrink: 0,
                }}
              >
                ✕
              </div>
              <div style={{ flex: 1 }}>
                <div
                  style={{
                    fontFamily: monoFont,
                    fontSize: 26,
                    fontWeight: 700,
                    color: "#D95D42",
                  }}
                >
                  {subtitle || "NOTICE DETECTED!"}
                </div>
                <div
                  style={{
                    fontFamily: sansFont,
                    fontSize: 21,
                    fontWeight: 800,
                    color: "#18181B",
                    marginTop: 6,
                  }}
                >
                  {dialogLine1}
                </div>
                <div
                  style={{
                    fontFamily: monoFont,
                    fontSize: 18,
                    color: "#6B7280",
                    marginTop: 4,
                  }}
                >
                  {dialogLine2}
                </div>
              </div>
            </div>

            {/* Bottom-right soft button */}
            {calloutRight && (
              <div style={{ display: "flex", justifyContent: "flex-end", padding: "0 26px 20px 26px" }}>
                <div
                  style={{
                    backgroundColor: "#FEF2EE",
                    border: "2.5px solid #E07A5F",
                    borderRadius: 12,
                    padding: "8px 22px",
                    fontFamily: monoFont,
                    fontSize: 18,
                    fontWeight: 700,
                    color: "#C9573D",
                  }}
                >
                  {calloutRight}
                </div>
              </div>
            )}
          </div>

          {/* Tier 3: Calm Pastel-Mint / Sky Solution Pill Banner */}
          <div
            style={{
              width: "95%",
              backgroundColor: "#EDF6F2",
              border: "3.5px solid #18181B",
              outline: "4px solid #93C5B0",
              outlineOffset: "-8px",
              borderRadius: 22,
              padding: "18px 28px",
              boxShadow: "0px 8px 0px #18181B",
              transform: `scale(${interpolate(s3, [0, 1], [0.9, 1])}) translateY(${interpolate(s3, [0, 1], [34, 0])}px)`,
              opacity: interpolate(s3, [0, 0.3], [0, 1], { extrapolateRight: "clamp" }),
              display: "flex",
              alignItems: "center",
              gap: 22,
            }}
          >
            <div
              style={{
                width: 66,
                height: 66,
                borderRadius: "50%",
                backgroundColor: "#FEF3C7",
                border: "3px solid #18181B",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 32,
                flexShrink: 0,
              }}
            >
              ⚡
            </div>
            <div>
              <div
                style={{
                  fontFamily: monoFont,
                  fontSize: 16,
                  fontWeight: 700,
                  color: "#3F735D",
                  letterSpacing: "1px",
                  textTransform: "uppercase",
                }}
              >
                {accentWord !== "DETIK" ? accentWord : "ALTERNATIF BARU"}
              </div>
              <div
                style={{
                  fontFamily: monoFont,
                  fontSize: 27,
                  fontWeight: 700,
                  color: "#18181B",
                  marginTop: 2,
                }}
              >
                {bottomHeadline}
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (type === "card_stack") {
      const totalCards = Math.max(2, Math.min(15, value || 8));
      const framesPerDrop = Math.max(8, Math.floor(110 / totalCards));
      const droppedCount = Math.min(totalCards, Math.floor(localFrame / framesPerDrop) + 1);
      const visibleStart = Math.max(0, droppedCount - 5);

      return (
        <div
          style={{
            width: Math.max(width, 860),
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            gap: 24,
          }}
        >
          {/* Subtle click SFX on card drops (first 5 drops so it's crisp, not noisy) */}
          {playSfx &&
            Array.from({ length: Math.min(6, totalCards) }).map((_, i) => (
              <Sequence key={`stack-sfx-${i}`} from={delayFrames + i * framesPerDrop} durationInFrames={10}>
                <Audio src={staticFile("sfx/click.mp3")} volume={0.34} />
              </Sequence>
            ))}

          {/* Top pill header (e.g. 1 · remotion-dev / skills ★ 9.1k) */}
          {headerText && headerText !== "terminal" && (
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 12,
                backgroundColor: "#FFFFFF",
                border: "3px solid #111111",
                borderRadius: 999,
                padding: "8px 22px",
                boxShadow: "0px 4px 0px #111111",
                fontFamily: monoFont,
                fontSize: 22,
                fontWeight: 700,
                color: "#111111",
              }}
            >
              <span
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: "50%",
                  backgroundColor: accentColor,
                  color: "#FFFFFF",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 16,
                  fontWeight: 800,
                }}
              >
                1
              </span>
              <span>{headerText}</span>
            </div>
          )}

          {/* Split Row: Stacked Cards on Left + Live Counter on Right */}
          <div
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 36,
            }}
          >
            {/* Physical Slapping Card Stack */}
            <div style={{ position: "relative", width: 530, height: 370 }}>
              {Array.from({ length: droppedCount - visibleStart }).map((_, offsetIdx) => {
                const cardIdx = visibleStart + offsetIdx;
                const dropFrame = cardIdx * framesPerDrop;
                const dropSpring = spring({
                  frame: Math.max(0, localFrame - dropFrame),
                  fps,
                  config: { damping: 13, stiffness: 230, mass: 0.65 },
                });
                const isTop = cardIdx === droppedCount - 1;
                const depthFromTop = droppedCount - 1 - cardIdx;
                const tiltAngles = [-3.2, 2.4, -2.1, 3.1, -1.6, 2.7];
                const baseRot = tiltAngles[cardIdx % tiltAngles.length];
                const slideInY = interpolate(dropSpring, [0, 1], [-85, 0]);
                const slideInScale = interpolate(dropSpring, [0, 1], [1.08, 1]);
                const stackShiftX = -depthFromTop * 10;
                const stackShiftY = depthFromTop * 7;

                return (
                  <div
                    key={cardIdx}
                    style={{
                      position: "absolute",
                      left: 28 + stackShiftX,
                      top: 14 + stackShiftY,
                      width: 470,
                      height: 330,
                      backgroundColor: "#FFFFFF",
                      border: "3.5px solid #111111",
                      borderRadius: 20,
                      padding: "20px 24px",
                      boxShadow: isTop
                        ? "0px 14px 28px rgba(0,0,0,0.16), 0px 6px 0px #111111"
                        : "0px 4px 0px #111111",
                      transform: `translateY(${slideInY}px) scale(${slideInScale}) rotate(${baseRot}deg)`,
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      zIndex: cardIdx + 1,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        fontFamily: monoFont,
                        fontSize: 22,
                        fontWeight: 700,
                        color: "#374151",
                      }}
                    >
                      <span>{title || "storyboard"}</span>
                      <span style={{ color: accentColor }}>v{cardIdx + 1}</span>
                    </div>

                    {/* Clean 4x2 storyboard wireframe grid inside card */}
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(4, 1fr)",
                        gap: 12,
                        marginTop: 12,
                        flex: 1,
                      }}
                    >
                      {Array.from({ length: 8 }).map((__, cellIdx) => {
                        const highlighted = (cellIdx + cardIdx) % 3 === 0;
                        return (
                          <div
                            key={cellIdx}
                            style={{
                              backgroundColor: highlighted ? "#E6EFE8" : "#F8FAFC",
                              border: "2px solid #E2E8F0",
                              borderRadius: 10,
                              padding: 8,
                              display: "flex",
                              flexDirection: "column",
                              justifyContent: "space-between",
                            }}
                          >
                            <div style={{ width: "75%", height: 6, borderRadius: 3, backgroundColor: "#94A3B8" }} />
                            <div
                              style={{
                                width: 18,
                                height: 18,
                                borderRadius: "50%",
                                backgroundColor: highlighted ? accentColor : "#94A3B8",
                              }}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right Big Live Revision Counter */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                minWidth: 240,
                gap: 6,
              }}
            >
              <div
                style={{
                  fontFamily: monoFont,
                  fontSize: 28,
                  fontWeight: 700,
                  color: "#4B5563",
                }}
              >
                {subtitle || "revisi ke-"}
              </div>
              <div
                style={{
                  fontFamily: sansFont,
                  fontSize: 124,
                  fontWeight: 800,
                  color: accentColor,
                  lineHeight: 0.95,
                  letterSpacing: "-3px",
                }}
              >
                {droppedCount}
              </div>
              {calloutRight && (
                <div
                  style={{
                    marginTop: 10,
                    backgroundColor: accentColor,
                    color: "#FFFFFF",
                    fontFamily: monoFont,
                    fontSize: 20,
                    fontWeight: 700,
                    padding: "6px 16px",
                    borderRadius: 10,
                  }}
                >
                  {calloutRight}
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    if (type === "slider_deck") {
      const deck: SliderDeckItem[] =
        slides.length > 0
          ? slides
          : [
              { title: "Slide 1", subtitle: "Item pertama", badge: "Public", footer: "★ 12.4k  ⑂ 1.2k" },
              { title: "Slide 2", subtitle: "Item kedua", badge: "Public", footer: "★ 48.1k  ⑂ 5.4k" },
              { title: "Slide 3", subtitle: "Item ketiga", badge: "Public", footer: "★ 92.0k  ⑂ 9.8k" },
            ];
      const framesPerSlide = 34; // snappy ~0.55s cascade per card!
      const cardW = 390;

      // Smoothly reveal cards 0..N-1 in an overlapping fanned deck (like 7 repo GitHub!)
      const activeCount = Math.min(deck.length, Math.floor(localFrame / framesPerSlide) + 1);

      return (
        <div
          style={{
            width: 1040,
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            gap: 28,
            overflow: "visible",
          }}
        >
          {/* Slider audio cues: crisp whoosh + pop on each incoming card */}
          {playSfx &&
            deck.slice(1).map((_, idx) => {
              const triggerFrame = (idx + 1) * framesPerSlide;
              return (
                <React.Fragment key={`slide-sfx-${idx}`}>
                  <Sequence from={delayFrames + triggerFrame} durationInFrames={20}>
                    <Audio src={staticFile("sfx/whoosh.mp3")} volume={0.30} />
                  </Sequence>
                  <Sequence from={delayFrames + triggerFrame + 5} durationInFrames={10}>
                    <Audio src={staticFile("sfx/click.mp3")} volume={0.28} />
                  </Sequence>
                </React.Fragment>
              );
            })}

          {/* Top Pill Counter + Tilted Black Tag (like "7 repo GitHub" + "gratis") */}
          <div style={{ display: "flex", alignItems: "center", gap: 22, paddingLeft: 28 }}>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 12,
                backgroundColor: "#FFFFFF",
                border: "3px solid #111111",
                borderRadius: 999,
                padding: "10px 24px",
                fontFamily: sansFont,
                fontSize: 26,
                fontWeight: 800,
                color: "#111111",
                boxShadow: "0px 4px 0px #111111",
              }}
            >
              <span>●</span>
              <span>
                {activeCount} {headerText !== "terminal" ? headerText : "items"}
              </span>
            </div>
            {calloutRight && (
              <div
                style={{
                  backgroundColor: "#111111",
                  color: "#FFFFFF",
                  borderRadius: 12,
                  padding: "10px 22px",
                  fontFamily: sansFont,
                  fontSize: 26,
                  fontWeight: 800,
                  transform: "rotate(-4deg)",
                  boxShadow: "0px 8px 18px rgba(0,0,0,0.28)",
                }}
              >
                {calloutRight}
              </div>
            )}
          </div>

          {/* Fanned Overlapping Card Cascade Deck */}
          <div
            style={{
              position: "relative",
              width: 1040,
              height: 490,
              overflow: "visible",
            }}
          >
            {deck.slice(0, activeCount).map((item, idx) => {
              const enterFrame = idx * framesPerSlide;
              const enterSpring = spring({
                frame: Math.max(0, localFrame - enterFrame),
                fps,
                config: { damping: 14, stiffness: 195, mass: 0.72 },
              });
              const depthFromFront = activeCount - 1 - idx; // 0 = frontmost right card
              // Compress older cards smoothly to the left like a fanned playing-card deck
              const spacing = activeCount <= 2 ? 270 : activeCount === 3 ? 210 : 145;
              const baseX = 760 - depthFromFront * spacing;
              const slideInX = interpolate(enterSpring, [0, 1], [360, 0]);
              const fanY = 245 + depthFromFront * 12;
              const fanRot = depthFromFront === 0 ? 2.5 : -1.2 - depthFromFront * 1.4;
              const fanScale = Math.max(0.84, 1.0 - depthFromFront * 0.04);
              const fanOpacity = Math.max(0.45, 1.0 - depthFromFront * 0.14);

              const resolvedSrc = item.imageSrc
                ? item.imageSrc.startsWith("http")
                  ? item.imageSrc
                  : staticFile(item.imageSrc)
                : null;

              return (
                <div
                  key={idx}
                  style={{
                    position: "absolute",
                    left: baseX + slideInX,
                    top: fanY,
                    width: cardW,
                    minHeight: 445,
                    transform: `translate(-50%, -50%) scale(${fanScale}) rotate(${fanRot}deg)`,
                    opacity: fanOpacity,
                    backgroundColor: "#FFFFFF",
                    border: "3.5px solid #111111",
                    borderRadius: 22,
                    padding: "20px 22px",
                    boxShadow:
                      depthFromFront === 0
                        ? "0px 18px 36px rgba(0,0,0,0.28), 0px 6px 0px #111111"
                        : "-6px 8px 20px rgba(0,0,0,0.18), 0px 5px 0px #111111",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: 12,
                    zIndex: idx + 1,
                  }}
                >
                  {/* Editorial Repo-Style Header */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontFamily: monoFont, fontSize: 17, fontWeight: 700, color: "#6B7280" }}>
                      /{item.title.toLowerCase().replace(/\s+/g, "-")}
                    </span>
                    <span
                      style={{
                        border: "1.5px solid #D1D5DB",
                        borderRadius: 999,
                        padding: "3px 10px",
                        fontFamily: monoFont,
                        fontSize: 14,
                        fontWeight: 700,
                        color: "#4B5563",
                      }}
                    >
                      {item.badge || "Public"}
                    </span>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontFamily: monoFont,
                      fontSize: 14,
                      color: "#9CA3AF",
                      borderBottom: "1.5px solid #E5E7EB",
                      paddingBottom: 8,
                    }}
                  >
                    <span>README.md</span>
                    <span>#{idx + 1}</span>
                  </div>

                  {/* Center Visual */}
                  {resolvedSrc && (
                    <div
                      style={{
                        width: "100%",
                        height: 165,
                        borderRadius: 14,
                        overflow: "hidden",
                        backgroundColor: "#F9FAFB",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Img
                        src={resolvedSrc}
                        style={{ width: "100%", height: "100%", objectFit: "contain" }}
                      />
                    </div>
                  )}

                  {/* Bold Centered Title + Subtitle */}
                  <div style={{ textAlign: "center" }}>
                    <div
                      style={{
                        fontFamily: sansFont,
                        fontSize: 32,
                        fontWeight: 800,
                        color: "#111111",
                        lineHeight: 1.15,
                      }}
                    >
                      {item.title}
                    </div>
                    {item.subtitle && (
                      <div
                        style={{
                          fontFamily: monoFont,
                          fontSize: 17,
                          color: "#4B5563",
                          marginTop: 6,
                          lineHeight: 1.3,
                        }}
                      >
                        {item.subtitle}
                      </div>
                    )}
                  </div>

                  {/* Bottom Metadata Bar (Star / Fork style) */}
                  <div
                    style={{
                      borderTop: "1.5px solid #E5E7EB",
                      paddingTop: 10,
                      display: "flex",
                      justifyContent: "center",
                      fontFamily: monoFont,
                      fontSize: 16,
                      fontWeight: 700,
                      color: "#111111",
                    }}
                  >
                    {item.footer || `★ Milestone #${idx + 1}`}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    if (type === "hub_diagram") {
      const displayNodes: HubNode[] =
        nodes.length > 0
          ? nodes.slice(0, 4)
          : [
              { label: "Node A", checked: true },
              { label: "Node B" },
              { label: "Node C" },
            ];
      const count = displayNodes.length;
      const svgW = width;
      const svgH = 220;
      const topX = svgW / 2;
      const topY = 0;
      const pulseT = (localFrame % 54) / 54;

      const nodePositions = displayNodes.map((_, i) => {
        const frac = count === 1 ? 0.5 : (i + 0.5) / count;
        const nx = 90 + frac * (svgW - 180);
        const ny = i % 2 === 1 ? svgH - 12 : svgH - 42;
        return { nx, ny };
      });

      return (
        <div
          style={{
            width,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            position: "relative",
          }}
        >
          {/* Folded-corner document hub node */}
          <div
            style={{
              position: "relative",
              width: 240,
              minHeight: 240,
              backgroundColor: "#FAF9F5",
              borderRadius: 18,
              padding: "28px 24px 24px 28px",
              boxShadow: "0px 18px 36px rgba(0, 0, 0, 0.14)",
              border: "2px solid rgba(17,17,17,0.08)",
              overflow: "hidden",
            }}
          >
            {/* Folded top-right corner */}
            <div
              style={{
                position: "absolute",
                top: 0,
                right: 0,
                width: 40,
                height: 40,
                background: "linear-gradient(225deg, #D6D3CD 50%, #EBE8E1 50%)",
                borderBottomLeftRadius: 8,
              }}
            />
            {/* Red left bookmark accent */}
            <div
              style={{
                position: "absolute",
                top: 24,
                left: 0,
                width: 10,
                height: 58,
                backgroundColor: "#DC2626",
                borderTopRightRadius: 4,
                borderBottomRightRadius: 4,
              }}
            />
            <div
              style={{
                fontFamily: monoFont,
                fontSize: 32,
                fontWeight: 700,
                color: "#111111",
                letterSpacing: "1px",
              }}
            >
              {title}
            </div>
            {subtitle && (
              <div
                style={{
                  fontFamily: monoFont,
                  fontSize: 18,
                  color: "#6B7280",
                  marginTop: 2,
                }}
              >
                {subtitle}
              </div>
            )}
            {/* Subtle document skeleton lines */}
            <div style={{ marginTop: 22, display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ width: "86%", height: 8, borderRadius: 4, backgroundColor: "#E5E2DC" }} />
              <div style={{ width: "68%", height: 8, borderRadius: 4, backgroundColor: "#E5E2DC" }} />
              <div style={{ width: "78%", height: 8, borderRadius: 4, backgroundColor: "#E5E2DC" }} />
            </div>
          </div>

          {/* Animated dashed connector lines with glowing yellow dots */}
          <svg width={svgW} height={svgH} style={{ overflow: "visible", marginTop: -2 }}>
            {nodePositions.map(({ nx, ny }, i) => {
              const dotT = (pulseT + i * 0.22) % 1;
              const dotX = topX + (nx - topX) * dotT;
              const dotY = topY + (ny - topY) * dotT;
              return (
                <g key={i}>
                  <line
                    x1={topX}
                    y1={topY + 6}
                    x2={nx}
                    y2={ny}
                    stroke="#111111"
                    strokeWidth="4"
                    strokeDasharray="10 8"
                    strokeLinecap="round"
                  />
                  <circle
                    cx={dotX}
                    cy={dotY}
                    r={9}
                    fill="#FACC15"
                    stroke="#111111"
                    strokeWidth="3"
                  />
                </g>
              );
            })}
          </svg>

          {/* Elevated squircle app-icon tiles */}
          <div
            style={{
              position: "relative",
              width: svgW,
              height: 185,
              marginTop: -24,
            }}
          >
            {displayNodes.map((node, i) => {
              const { nx } = nodePositions[i];
              const yOffset = i % 2 === 1 ? 26 : 0;
              const nodeSpring = spring({
                frame: Math.max(0, localFrame - (12 + i * 7)),
                fps,
                config: { damping: 12, stiffness: 220, mass: 0.7 },
              });
              const resolvedSrc = node.imageSrc
                ? node.imageSrc.startsWith("http")
                  ? node.imageSrc
                  : staticFile(node.imageSrc)
                : null;
              return (
                <div
                  key={i}
                  style={{
                    position: "absolute",
                    left: nx,
                    top: yOffset,
                    transform: `translateX(-50%) scale(${nodeSpring})`,
                    width: 152,
                    height: 152,
                    borderRadius: 34,
                    background: "linear-gradient(180deg, #FFFFFF 0%, #F3F2EC 100%)",
                    boxShadow: "0px 16px 32px rgba(0, 0, 0, 0.16), 0px 2px 6px rgba(0,0,0,0.08)",
                    border: "2px solid rgba(255,255,255,0.9)",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: 16,
                    gap: 8,
                  }}
                >
                  {node.checked && (
                    <div
                      style={{
                        position: "absolute",
                        top: -10,
                        right: -10,
                        width: 38,
                        height: 38,
                        borderRadius: "50%",
                        backgroundColor: "#22C55E",
                        border: "3px solid #FFFFFF",
                        boxShadow: "0px 4px 10px rgba(34,197,94,0.45)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#FFFFFF",
                        fontSize: 20,
                        fontWeight: 900,
                      }}
                    >
                      ✓
                    </div>
                  )}
                  {resolvedSrc ? (
                    <Img
                      src={resolvedSrc}
                      style={{
                        width: 86,
                        height: 86,
                        objectFit: "contain",
                        borderRadius: 16,
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        fontFamily: sansFont,
                        fontSize: 22,
                        fontWeight: 800,
                        color: "#111111",
                        textAlign: "center",
                      }}
                    >
                      {node.label}
                    </div>
                  )}
                  {resolvedSrc && node.label && (
                    <div
                      style={{
                        fontFamily: monoFont,
                        fontSize: 15,
                        fontWeight: 700,
                        color: "#374151",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {node.label}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    if (type === "phone_mockup") {
      const items =
        lines.length > 0
          ? lines
          : [
              "Riset & Ideasi",
              "Silicon Valley Hub",
              "Ekspansi Global",
              "Skala Triliunan $",
            ];
      return (
        <div
          style={{
            position: "relative",
            width,
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          {/* Sleek dark smartphone frame */}
          <div
            style={{
              width: 390,
              backgroundColor: "#141619",
              borderRadius: 48,
              border: "10px solid #23262B",
              boxShadow: "0px 26px 50px rgba(0, 0, 0, 0.28)",
              padding: "22px 20px 28px 20px",
              position: "relative",
              color: "#F3F4F6",
            }}
          >
            {/* Status bar */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                fontFamily: monoFont,
                fontSize: 15,
                color: "#9CA3AF",
                marginBottom: 16,
                padding: "0 8px",
              }}
            >
              <span>19:05</span>
              <div style={{ width: 64, height: 14, borderRadius: 99, backgroundColor: "#000000" }} />
              <span>5G ▮▮▮</span>
            </div>

            {/* App header */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                paddingBottom: 12,
                borderBottom: "1px solid #272B33",
                marginBottom: 14,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 6,
                    backgroundColor: "#84CC16",
                    display: "inline-block",
                  }}
                />
                <span style={{ fontFamily: monoFont, fontSize: 17, fontWeight: 700, color: "#FFFFFF" }}>
                  {headerText}
                </span>
              </div>
              <span
                style={{
                  fontFamily: monoFont,
                  fontSize: 13,
                  backgroundColor: "#272B33",
                  padding: "4px 10px",
                  borderRadius: 8,
                  color: "#D1D5DB",
                }}
              >
                {title}
              </span>
            </div>

            {/* App rows with Figma red selection highlight */}
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {items.map((item, idx) => {
                const isSelected = idx === highlightIndex;
                return (
                  <div
                    key={idx}
                    style={{
                      position: "relative",
                      backgroundColor: isSelected ? "rgba(220, 38, 38, 0.24)" : "#1E2128",
                      border: isSelected ? "2.5px solid #EF4444" : "1.5px solid #2A2E37",
                      borderRadius: isSelected ? 4 : 12,
                      padding: "14px 16px",
                      fontFamily: sansFont,
                      fontSize: 20,
                      fontWeight: 700,
                      color: "#FFFFFF",
                    }}
                  >
                    {isSelected && (
                      <>
                        <span style={{ position: "absolute", top: -5, left: -5, width: 8, height: 8, backgroundColor: "#FFFFFF", border: "2px solid #EF4444" }} />
                        <span style={{ position: "absolute", top: -5, right: -5, width: 8, height: 8, backgroundColor: "#FFFFFF", border: "2px solid #EF4444" }} />
                        <span style={{ position: "absolute", bottom: -5, left: -5, width: 8, height: 8, backgroundColor: "#FFFFFF", border: "2px solid #EF4444" }} />
                        <span style={{ position: "absolute", bottom: -5, right: -5, width: 8, height: 8, backgroundColor: "#FFFFFF", border: "2px solid #EF4444" }} />
                      </>
                    )}
                    <div>{item}</div>
                    <div
                      style={{
                        fontFamily: monoFont,
                        fontSize: 13,
                        color: isSelected ? "#FCA5A5" : "#9CA3AF",
                        marginTop: 4,
                      }}
                    >
                      {isSelected ? subtitle || "Dipilih sekarang" : "Tap untuk detail →"}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Floating red pill callout on right */}
          {calloutRight && rightCalloutFrame >= 0 && (
            <div
              style={{
                position: "absolute",
                right: 12,
                top: "44%",
                backgroundColor: "#DC2626",
                color: "#FFFFFF",
                fontFamily: sansFont,
                fontSize: 26,
                fontWeight: 800,
                padding: "14px 24px",
                borderRadius: 16,
                boxShadow: "0px 14px 28px rgba(220, 38, 38, 0.35)",
                transform: `translateY(${calloutFloatY}px) scale(${rightCalloutSpring})`,
              }}
            >
              {calloutRight}
            </div>
          )}
        </div>
      );
    }

    if (type === "stopwatch_split") {
      const elapsedSec = Math.min(value, Math.floor(localFrame / 18));
      const sweepDeg = interpolate(localFrame, [0, 90], [0, 360], {
        extrapolateRight: "clamp",
      });
      const minutes = Math.floor(elapsedSec / 60);
      const seconds = elapsedSec % 60;
      const timerText = `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;

      return (
        <div
          style={{
            width,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 44,
          }}
        >
          <div
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 56,
            }}
          >
            {/* Minimalist animated stopwatch */}
            <div style={{ position: "relative", width: 250, height: 280 }}>
              {/* Red top crown button */}
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: 66,
                  height: 20,
                  borderRadius: 10,
                  backgroundColor: "#DC2626",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  top: 18,
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: 34,
                  height: 18,
                  backgroundColor: "#78716C",
                }}
              />
              {/* Circular white bezel */}
              <div
                style={{
                  position: "absolute",
                  top: 32,
                  left: 0,
                  width: 250,
                  height: 250,
                  borderRadius: "50%",
                  backgroundColor: "#F5F5F0",
                  boxShadow: "0px 18px 34px rgba(0,0,0,0.16)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {/* Coral-pink inner sweep dial */}
                <div
                  style={{
                    width: 204,
                    height: 204,
                    borderRadius: "50%",
                    background: `conic-gradient(rgba(239, 68, 68, 0.28) ${sweepDeg}deg, #FDE8E8 ${sweepDeg}deg)`,
                    position: "relative",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "flex-end",
                    paddingBottom: 32,
                  }}
                >
                  {/* Clock hand */}
                  <div
                    style={{
                      position: "absolute",
                      top: "50%",
                      left: "50%",
                      width: 8,
                      height: 76,
                      backgroundColor: "#111111",
                      borderRadius: 4,
                      transformOrigin: "bottom center",
                      transform: `translate(-50%, -100%) rotate(${sweepDeg}deg)`,
                    }}
                  />
                  <div
                    style={{
                      fontFamily: monoFont,
                      fontSize: 38,
                      fontWeight: 700,
                      color: "#111111",
                      zIndex: 2,
                    }}
                  >
                    {timerText}
                  </div>
                </div>
              </div>
            </div>

            {/* Right editorial bold text block */}
            <div style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 420 }}>
              <div
                style={{
                  fontFamily: monoFont,
                  fontSize: 36,
                  fontWeight: 700,
                  color: "#111111",
                  lineHeight: 1.15,
                }}
              >
                {title}
              </div>
              {subtitle && (
                <div
                  style={{
                    fontFamily: monoFont,
                    fontSize: 32,
                    fontWeight: 500,
                    color: "#6B7280",
                    marginTop: 8,
                  }}
                >
                  {subtitle}
                </div>
              )}
              <div
                style={{
                  fontFamily: monoFont,
                  fontSize: 74,
                  fontWeight: 700,
                  color: "#DC2626",
                  letterSpacing: "4px",
                  lineHeight: 1,
                }}
              >
                {accentWord}
              </div>
            </div>
          </div>

          {/* Floating warm yellow pill banner */}
          {calloutLeft && leftCalloutFrame >= 0 && (
            <div
              style={{
                backgroundColor: "#FACC15",
                color: "#111111",
                fontFamily: sansFont,
                fontSize: 28,
                fontWeight: 800,
                padding: "14px 36px",
                borderRadius: 16,
                boxShadow: "0px 12px 24px rgba(250, 204, 21, 0.35)",
                transform: `translateY(${calloutFloatY}px) scale(${leftCalloutSpring})`,
              }}
            >
              {calloutLeft}
            </div>
          )}
        </div>
      );
    }

    if (type === "terminal") {
      const fullCommand = title.startsWith(">") ? title : `> ${title}`;
      const charsVisible = Math.min(fullCommand.length, Math.floor(localFrame * 1.1));
      const typedCommand = fullCommand.slice(0, charsVisible);
      const progressPct = interpolate(localFrame, [15, 65], [0.1, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });

      return (
        <div
          style={{
            width,
            backgroundColor: "#141414",
            borderRadius: 22,
            border: "2.5px solid #2A2A2A",
            boxShadow: "0px 20px 44px rgba(0, 0, 0, 0.22)",
            overflow: "hidden",
            fontFamily: monoFont,
            color: "#F5F5F0",
          }}
        >
          <div
            style={{
              height: 48,
              backgroundColor: "#1F1F1F",
              padding: "0 20px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderBottom: "1px solid #2C2C2C",
            }}
          >
            <div style={{ display: "flex", gap: 8 }}>
              <span style={{ width: 13, height: 13, borderRadius: "50%", backgroundColor: "#FF5F56" }} />
              <span style={{ width: 13, height: 13, borderRadius: "50%", backgroundColor: "#FFBD2E" }} />
              <span style={{ width: 13, height: 13, borderRadius: "50%", backgroundColor: "#27C93F" }} />
            </div>
            <span style={{ fontSize: 19, color: "#9CA3AF" }}>{headerText}</span>
            <span style={{ fontSize: 19, color: "#E76F51" }}>✳</span>
          </div>

          <div style={{ padding: "28px 30px", minHeight: 220 }}>
            <div style={{ fontSize: 30, fontWeight: 700, color: "#FFFFFF", marginBottom: 20 }}>
              {typedCommand}
              <span style={{ opacity: Math.floor(frame / 12) % 2 === 0 ? 1 : 0 }}>▊</span>
            </div>

            {lines.map((line, i) => (
              <div
                key={i}
                style={{
                  fontSize: 23,
                  color: "#A3E635",
                  marginBottom: 10,
                  opacity: interpolate(localFrame, [12 + i * 10, 20 + i * 10], [0, 1], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  }),
                }}
              >
                {line}
              </div>
            ))}

            <div
              style={{
                marginTop: 22,
                height: 12,
                borderRadius: 6,
                backgroundColor: "#262626",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${progressPct * 100}%`,
                  height: "100%",
                  backgroundColor: accentColor,
                }}
              />
            </div>
          </div>
        </div>
      );
    }

    if (type === "comment_hook") {
      return (
        <div style={{ position: "relative", width }}>
          <div
            style={{
              backgroundColor: "#1A1D21",
              borderRadius: 20,
              padding: "20px 26px",
              color: "#FFFFFF",
              fontFamily: sansFont,
              boxShadow: "0px 18px 38px rgba(0,0,0,0.2)",
            }}
          >
            <div style={{ fontSize: 18, color: "#9CA3AF", marginBottom: 10 }}>{headerText}</div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: "50%",
                    backgroundColor: "#4B5563",
                  }}
                />
                <div style={{ fontSize: 30, fontWeight: 700 }}>{title}</div>
              </div>
              <span style={{ fontSize: 28, color: "#EF4444" }}>♥</span>
            </div>
          </div>

          {calloutRight && rightCalloutFrame >= 0 && (
            <div
              style={{
                position: "absolute",
                right: 16,
                bottom: -28,
                backgroundColor: "#FFFFFF",
                border: "2.5px solid #111111",
                borderRadius: 12,
                padding: "8px 20px",
                fontFamily: monoFont,
                fontSize: 32,
                fontWeight: 700,
                color: accentColor,
                transform: `translateY(${calloutFloatY}px) rotate(-4deg) scale(${rightCalloutSpring})`,
                boxShadow: "0px 4px 0px #111111",
              }}
            >
              {calloutRight}
            </div>
          )}
        </div>
      );
    }

    if (type === "checklist") {
      return (
        <div
          style={{
            width,
            backgroundColor: "#FFFFFF",
            border: "2.5px solid #111111",
            borderRadius: 22,
            padding: "28px 32px",
            boxShadow: "0px 6px 0px #111111",
            fontFamily: monoFont,
            color: "#111111",
          }}
        >
          <div
            style={{
              fontFamily: sansFont,
              fontSize: 34,
              fontWeight: 800,
              marginBottom: 18,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span>{title}</span>
            {subtitle && (
              <span
                style={{
                  fontSize: 20,
                  backgroundColor: accentColor,
                  color: "#FFFFFF",
                  padding: "4px 14px",
                  borderRadius: 999,
                }}
              >
                {subtitle}
              </span>
            )}
          </div>
          {lines.map((item, idx) => {
            const isCrossed = item.startsWith("[X]");
            const cleanText = item.replace(/^\[(X|✓)\]\s*/, "");
            return (
              <div
                key={idx}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  fontSize: 26,
                  padding: "10px 0",
                  borderTop: idx > 0 ? "1.5px dashed #E5E7EB" : "none",
                  opacity: isCrossed ? 0.5 : 1,
                  textDecoration: isCrossed ? "line-through" : "none",
                }}
              >
                <span style={{ fontWeight: 800, color: isCrossed ? "#EF4444" : accentColor }}>
                  {isCrossed ? "[✕]" : "[✓]"}
                </span>
                <span>{cleanText}</span>
              </div>
            );
          })}
        </div>
      );
    }

    if (type === "code_diff") {
      const diffLines = lines.length > 0 ? lines : ["- oldLegacyCode();", "+ return useExistingHelper();"];
      return (
        <div
          style={{
            width,
            backgroundColor: "#14161A",
            border: "2.5px solid #111111",
            borderRadius: 22,
            overflow: "hidden",
            boxShadow: "0px 10px 0px #111111",
            fontFamily: monoFont,
          }}
        >
          <div
            style={{
              backgroundColor: "#1E2229",
              padding: "14px 20px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderBottom: "1.5px solid #2D323B",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ width: 13, height: 13, borderRadius: "50%", backgroundColor: "#EF4444" }} />
              <span style={{ width: 13, height: 13, borderRadius: "50%", backgroundColor: "#F59E0B" }} />
              <span style={{ width: 13, height: 13, borderRadius: "50%", backgroundColor: "#10B981" }} />
              <span style={{ color: "#9CA3AF", fontSize: 20, marginLeft: 10 }}>{headerText}</span>
            </div>
            {calloutRight && (
              <span
                style={{
                  backgroundColor: "#1F2937",
                  color: "#4ADE80",
                  fontSize: 18,
                  fontWeight: 700,
                  padding: "4px 12px",
                  borderRadius: 8,
                  border: "1px solid #374151",
                }}
              >
                {calloutRight}
              </span>
            )}
          </div>
          <div style={{ padding: "22px 24px", display: "flex", flexDirection: "column", gap: 10 }}>
            {title && title !== "Title" && (
              <div style={{ color: "#E5E7EB", fontSize: 24, fontWeight: 700, marginBottom: 6 }}>
                {title}
              </div>
            )}
            {diffLines.map((line, idx) => {
              const isDel = line.trim().startsWith("-");
              const isAdd = line.trim().startsWith("+");
              const lineSpring = spring({
                frame: Math.max(0, localFrame - idx * 8),
                fps,
                config: { damping: 16, stiffness: 220, mass: 0.6 },
              });
              return (
                <div
                  key={idx}
                  style={{
                    opacity: lineSpring,
                    transform: `translateX(${interpolate(lineSpring, [0, 1], [-18, 0])}px)`,
                    backgroundColor: isDel
                      ? "rgba(239, 68, 68, 0.16)"
                      : isAdd
                      ? "rgba(34, 197, 94, 0.18)"
                      : "rgba(255, 255, 255, 0.04)",
                    borderLeft: `4px solid ${isDel ? "#EF4444" : isAdd ? "#22C55E" : "#6B7280"}`,
                    color: isDel ? "#FCA5A5" : isAdd ? "#86EFAC" : "#D1D5DB",
                    padding: "10px 16px",
                    borderRadius: 8,
                    fontSize: 22,
                    fontWeight: 600,
                  }}
                >
                  {line}
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    if (type === "exploded_layers") {
      const layerLabels = lines.length > 0 ? lines.slice(0, 4) : ["karakter", "teks", "latar"];
      const layerColors = ["#FFFFFF", "#F8FAFC", "#EEF2FF", "#F1F5F9"];
      return (
        <div
          style={{
            width,
            height: 440,
            position: "relative",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {layerLabels.map((lbl, idx) => {
            const reverseIdx = layerLabels.length - 1 - idx;
            const layerSpring = spring({
              frame: Math.max(0, localFrame - reverseIdx * 10),
              fps,
              config: { damping: 14, stiffness: 150, mass: 0.8 },
            });
            const baseY = (idx - (layerLabels.length - 1) / 2) * 86;
            const animatedY = interpolate(layerSpring, [0, 1], [0, baseY]);
            const floatOffset = Math.sin(localFrame * 0.06 + idx) * 4;
            return (
              <div
                key={idx}
                style={{
                  position: "absolute",
                  transform: `translateY(${animatedY + floatOffset}px)`,
                  opacity: layerSpring,
                  display: "flex",
                  alignItems: "center",
                }}
              >
                <div
                  style={{
                    width: 340,
                    height: 170,
                    backgroundColor: layerColors[idx % layerColors.length],
                    border: "3px solid #111111",
                    borderRadius: 20,
                    boxShadow: "0px 8px 0px rgba(17,17,17,0.16)",
                    transform: "rotateX(52deg) rotateZ(-28deg)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontFamily: monoFont,
                    fontSize: 20,
                    fontWeight: 700,
                    color: "#475569",
                  }}
                >
                  {idx === 0 ? "★ " : idx === 1 ? "Aa " : "▦ "}
                  {lbl}
                </div>
                <div
                  style={{
                    marginLeft: 28,
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <div style={{ width: 46, borderTop: "2.5px dashed #475569" }} />
                  <div
                    style={{
                      backgroundColor: "#FFFFFF",
                      border: "2px solid #111111",
                      borderRadius: 10,
                      padding: "6px 14px",
                      fontFamily: monoFont,
                      fontSize: 22,
                      fontWeight: 700,
                      color: "#111111",
                      boxShadow: "2px 2px 0px #111111",
                    }}
                  >
                    {lbl}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      );
    }

    if (type === "stat_card") {
      const countProgress = interpolate(localFrame, [4, 36], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      const displayValue = Math.round(value * countProgress);
      const pulseScale = 1 + Math.sin(localFrame * 0.08) * 0.015;
      return (
        <div
          style={{
            width: Math.min(width, 620),
            backgroundColor: "#FFFFFF",
            border: "2.5px solid #111111",
            borderRadius: 24,
            padding: "30px 36px",
            boxShadow: "0px 6px 0px #111111",
            textAlign: "center",
            fontFamily: sansFont,
            color: "#111111",
          }}
        >
          <div style={{ fontSize: 82, fontWeight: 800, color: accentColor, lineHeight: 1.05, transform: `scale(${pulseScale})` }}>
            {displayValue.toLocaleString("id-ID")}
            {suffix}
          </div>
          <div style={{ fontFamily: monoFont, fontSize: 26, fontWeight: 700, marginTop: 10 }}>
            {title}
          </div>
          <div
            style={{
              marginTop: 16,
              height: 8,
              borderRadius: 99,
              backgroundColor: "#E5E7EB",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${Math.round(countProgress * 100)}%`,
                height: "100%",
                backgroundColor: accentColor,
                borderRadius: 99,
              }}
            />
          </div>
        </div>
      );
    }

    // Default: doc_card
    return (
      <div style={{ position: "relative", width }}>
        <div
          style={{
            backgroundColor: "#FFFFFF",
            border: "2.5px solid #111111",
            borderRadius: 24,
            padding: "28px 32px",
            boxShadow: "0px 6px 0px #111111",
            fontFamily: sansFont,
            color: "#111111",
          }}
        >
          <div
            style={{
              fontFamily: monoFont,
              fontSize: 20,
              color: "#6B7280",
              borderBottom: "1.5px solid #E5E7EB",
              paddingBottom: 12,
              marginBottom: 18,
              display: "flex",
              justifyContent: "space-between",
            }}
          >
            <span>{headerText}</span>
            <span>● ● ●</span>
          </div>
          <div
            style={{
              fontFamily: serifFont,
              fontSize: 46,
              fontWeight: 800,
              color: "#101A30",
              lineHeight: 1.14,
              letterSpacing: "-0.02em",
              marginBottom: 10,
            }}
          >
            {accentWord && title.includes(accentWord) ? (
              <>
                {title.split(accentWord)[0]}
                <span
                  style={{
                    display: "inline-block",
                    backgroundColor: "#22252A",
                    color: "#FFFFFF",
                    padding: "2px 14px 4px",
                    borderRadius: 10,
                    boxShadow: "0px 4px 0px #DC4C46",
                    transform: "rotate(-1.4deg)",
                    margin: "0 4px",
                  }}
                >
                  {accentWord}
                </span>
                {title.split(accentWord).slice(1).join(accentWord)}
              </>
            ) : (
              title
            )}
          </div>
          {subtitle && (
            <div style={{ fontFamily: serifItalicFont, fontStyle: "italic", fontSize: 25, color: "#334155", lineHeight: 1.42 }}>
              {subtitle}
            </div>
          )}
          {lines.length > 0 && (
            <div style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 10 }}>
              {lines.map((l, idx) => {
                const lineSpring = spring({
                  frame: Math.max(0, localFrame - (10 + idx * 14)),
                  fps,
                  config: { damping: 16, stiffness: 200, mass: 0.6 },
                });
                const activeSweep = Math.floor(localFrame / 45) % lines.length === idx;
                return (
                  <div
                    key={idx}
                    style={{
                      fontFamily: monoFont,
                      fontSize: 22,
                      color: activeSweep ? "#111111" : "#334155",
                      fontWeight: activeSweep ? 700 : 500,
                      opacity: lineSpring,
                      transform: `translateX(${interpolate(lineSpring, [0, 1], [-12, 0])}px)`,
                      backgroundColor: activeSweep ? "rgba(250, 204, 21, 0.22)" : "transparent",
                      padding: "4px 10px",
                      borderRadius: 8,
                      borderLeft: activeSweep ? `4px solid ${accentColor}` : "4px solid transparent",
                    }}
                  >
                    • {l}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {calloutLeft && leftCalloutFrame >= 0 && (
          <div
            style={{
              position: "absolute",
              left: -18,
              bottom: -24,
              backgroundColor: "#FFFFFF",
              border: "2.5px solid #111111",
              borderRadius: 14,
              padding: "8px 18px",
              fontFamily: sansFont,
              fontSize: 24,
              fontWeight: 800,
              color: "#111111",
              transform: `translateY(${calloutFloatY}px) rotate(-3deg) scale(${leftCalloutSpring})`,
              boxShadow: "0px 4px 0px #111111",
            }}
          >
            {calloutLeft}
          </div>
        )}

        {calloutRight && rightCalloutFrame >= 0 && (
          <div
            style={{
              position: "absolute",
              right: -14,
              top: -22,
              backgroundColor: accentColor,
              border: "2.5px solid #111111",
              borderRadius: 14,
              padding: "8px 18px",
              fontFamily: sansFont,
              fontSize: 24,
              fontWeight: 800,
              color: "#FFFFFF",
              transform: `translateY(${calloutFloatY}px) rotate(3deg) scale(${rightCalloutSpring})`,
              boxShadow: "0px 4px 0px #111111",
            }}
          >
            {calloutRight}
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {playSfx && (calloutRight || calloutLeft) && type !== "slider_deck" && (
        <Sequence from={delayFrames + rightCalloutDelay} durationInFrames={30}>
          <Audio src={staticFile("sfx/pop.mp3")} volume={0.55} />
        </Sequence>
      )}
      {playSfx && type === "stat_card" && (
        <Sequence from={delayFrames + 8} durationInFrames={30}>
          <Audio src={staticFile("sfx/chime.mp3")} volume={0.42} />
        </Sequence>
      )}
      {playSfx && (type === "hub_diagram" || type === "checklist" || type === "alert_stack") && (
        <Sequence from={delayFrames + 14} durationInFrames={32}>
          <Audio src={staticFile("sfx/success.mp3")} volume={0.36} />
        </Sequence>
      )}
      <div
        style={{
          position: "absolute",
          left: x,
          top: y,
          opacity,
          transform: `translate(-50%, -50%) translateY(${translateY}px) scale(${scale * baseScale})`,
          pointerEvents: "none",
        }}
      >
        {renderStepBadge()}
        {renderBody()}
      </div>
    </>
  );
};
