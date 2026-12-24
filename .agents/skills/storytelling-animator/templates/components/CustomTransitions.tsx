import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import {
  TransitionPresentation,
  TransitionPresentationComponentProps,
} from "@remotion/transitions";

type EmptyProps = Record<string, never>;

/**
 * 1. GLITCH: RGB chromatic shift + horizontal slice jitter + brief scanline flash
 */
const GlitchPresentation: React.FC<TransitionPresentationComponentProps<EmptyProps>> = ({
  children,
  presentationDirection,
  presentationProgress,
}) => {
  const isEntering = presentationDirection === "entering";
  // Deterministic pseudo-random jitter driven by progress steps
  const step = Math.floor(presentationProgress * 12);
  const jitterX = Math.sin(step * 47.3) * 34 * Math.sin(presentationProgress * Math.PI);
  const skewX = Math.cos(step * 29.1) * 7 * Math.sin(presentationProgress * Math.PI);
  const rgbShift = Math.sin(presentationProgress * Math.PI) * 14;

  // Hard digital cut near midpoint with stutter frames
  const showEntering =
    presentationProgress > 0.58 ||
    (presentationProgress > 0.34 && presentationProgress < 0.44);
  const visible = isEntering ? showEntering : !showEntering;

  // Horizontal glitch slice band clip during peak transition
  const peak = Math.sin(presentationProgress * Math.PI);
  const contrastBoost = 1 + peak * 0.45;
  const saturateBoost = 1 + peak * 0.9;

  return (
    <AbsoluteFill
      style={{
        opacity: visible ? 1 : 0,
        transform: `translateX(${jitterX}px) skewX(${skewX}deg) scale(${1 + peak * 0.03})`,
        filter: `contrast(${contrastBoost}) saturate(${saturateBoost}) drop-shadow(${rgbShift}px 0px 0px rgba(255, 0, 85, 0.72)) drop-shadow(${-rgbShift}px 0px 0px rgba(0, 240, 255, 0.72))`,
      }}
    >
      {children}
      {/* Digital scanline & glitch bar overlay */}
      {peak > 0.2 && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            background:
              "repeating-linear-gradient(0deg, rgba(0,0,0,0.16) 0px, rgba(0,0,0,0.16) 3px, transparent 3px, transparent 8px)",
            opacity: peak * 0.85,
          }}
        />
      )}
    </AbsoluteFill>
  );
};

export const glitch = (): TransitionPresentation<EmptyProps> => ({
  component: GlitchPresentation,
  props: {},
});

/**
 * 2. OVERLAPPING: Outgoing scene glides & peels away with rounded corners + drop shadow
 * while the incoming scene rises smoothly in scale & brightness from underneath.
 */
const OverlappingPresentation: React.FC<TransitionPresentationComponentProps<EmptyProps>> = ({
  children,
  presentationDirection,
  presentationProgress,
}) => {
  const isEntering = presentationDirection === "entering";

  if (isEntering) {
    const enterScale = interpolate(presentationProgress, [0, 1], [0.91, 1]);
    const enterX = interpolate(presentationProgress, [0, 1], [110, 0]);
    const brightness = interpolate(presentationProgress, [0, 1], [0.72, 1]);
    return (
      <AbsoluteFill
        style={{
          transform: `translateX(${enterX}px) scale(${enterScale})`,
          filter: `brightness(${brightness})`,
        }}
      >
        {children}
      </AbsoluteFill>
    );
  }

  const exitX = interpolate(presentationProgress, [0, 1], [0, -1080]);
  const exitScale = interpolate(presentationProgress, [0, 1], [1, 0.96]);
  const radius = interpolate(presentationProgress, [0, 0.15, 1], [0, 38, 44]);

  return (
    <AbsoluteFill
      style={{
        transform: `translateX(${exitX}px) scale(${exitScale})`,
        borderRadius: radius,
        overflow: "hidden",
        boxShadow: "28px 0px 64px rgba(0, 0, 0, 0.42)",
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

export const overlapping = (): TransitionPresentation<EmptyProps> => ({
  component: OverlappingPresentation,
  props: {},
});

/**
 * 3. FLICKER: High-energy camera shutter / neon strobe flicker cut
 */
const FlickerPresentation: React.FC<TransitionPresentationComponentProps<EmptyProps>> = ({
  children,
  presentationDirection,
  presentationProgress,
}) => {
  const isEntering = presentationDirection === "entering";
  // 8-step strobe pattern alternating exiting -> dark flash -> entering
  const strobeWave = Math.sin(presentationProgress * Math.PI * 7);
  const brightness =
    1 + Math.max(0, Math.sin(presentationProgress * Math.PI)) * (strobeWave > 0 ? 0.55 : -0.45);

  const enteringOpacity =
    presentationProgress < 0.28
      ? 0
      : presentationProgress < 0.42
        ? 0.9
        : presentationProgress < 0.54
          ? 0.12
          : presentationProgress < 0.68
            ? 1
            : presentationProgress < 0.78
              ? 0.35
              : 1;

  const opacity = isEntering ? enteringOpacity : 1 - enteringOpacity;

  return (
    <AbsoluteFill
      style={{
        opacity,
        filter: `brightness(${Math.max(0.35, brightness)}) contrast(${1 + Math.sin(presentationProgress * Math.PI) * 0.25})`,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

export const flicker = (): TransitionPresentation<EmptyProps> => ({
  component: FlickerPresentation,
  props: {},
});

/**
 * 4. BLURRY: Cinematic Gaussian cross-blur dissolve (out-of-focus whip)
 */
const BlurryPresentation: React.FC<TransitionPresentationComponentProps<EmptyProps>> = ({
  children,
  presentationDirection,
  presentationProgress,
}) => {
  const isEntering = presentationDirection === "entering";

  if (isEntering) {
    const blurPx = interpolate(presentationProgress, [0, 1], [28, 0]);
    const opacity = interpolate(presentationProgress, [0.15, 0.85], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const scale = interpolate(presentationProgress, [0, 1], [1.08, 1]);
    return (
      <AbsoluteFill
        style={{
          opacity,
          transform: `scale(${scale})`,
          filter: `blur(${blurPx}px)`,
        }}
      >
        {children}
      </AbsoluteFill>
    );
  }

  const blurPx = interpolate(presentationProgress, [0, 1], [0, 28]);
  const opacity = interpolate(presentationProgress, [0.15, 0.85], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const scale = interpolate(presentationProgress, [0, 1], [1, 0.94]);

  return (
    <AbsoluteFill
      style={{
        opacity,
        transform: `scale(${scale})`,
        filter: `blur(${blurPx}px)`,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

export const blurry = (): TransitionPresentation<EmptyProps> => ({
  component: BlurryPresentation,
  props: {},
});

/**
 * 5. ZOOM_PUNCH: Viral crash-zoom / whip-zoom transition (outgoing punches forward with blur,
 * incoming snaps into focus with elastic momentum).
 */
const ZoomPunchPresentation: React.FC<TransitionPresentationComponentProps<EmptyProps>> = ({
  children,
  presentationDirection,
  presentationProgress,
}) => {
  const isEntering = presentationDirection === "entering";

  if (isEntering) {
    const scale = interpolate(presentationProgress, [0, 1], [0.55, 1]);
    const opacity = interpolate(presentationProgress, [0.22, 0.72], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const blurPx = interpolate(presentationProgress, [0.2, 0.85], [14, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    return (
      <AbsoluteFill
        style={{
          opacity,
          transform: `scale(${scale})`,
          filter: `blur(${blurPx}px)`,
        }}
      >
        {children}
      </AbsoluteFill>
    );
  }

  const exitScale = interpolate(presentationProgress, [0, 1], [1, 2.25]);
  const exitOpacity = interpolate(presentationProgress, [0.2, 0.72], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const exitBlur = interpolate(presentationProgress, [0.1, 0.75], [0, 18], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        opacity: exitOpacity,
        transform: `scale(${exitScale})`,
        filter: `blur(${exitBlur}px)`,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

export const zoomPunch = (): TransitionPresentation<EmptyProps> => ({
  component: ZoomPunchPresentation,
  props: {},
});

/**
 * 6. PAPER_RIP: Viral editorial torn-paper edge wipe sweeping across the notebook canvas
 * with jagged paper teeth and a crisp white deckle-edge strip.
 */
const PaperRipPresentation: React.FC<TransitionPresentationComponentProps<EmptyProps>> = ({
  children,
  presentationDirection,
  presentationProgress,
}) => {
  const isEntering = presentationDirection === "entering";
  // Sweep x-edge from 108% down to -8% across the screen
  const edge = interpolate(presentationProgress, [0, 1], [108, -8]);

  // Organic jagged teeth offsets (percentages)
  const teeth = [
    [0, 3],
    [7, -2],
    [14, 4],
    [22, -3],
    [30, 2],
    [38, -4],
    [46, 3],
    [54, -2],
    [62, 4],
    [70, -3],
    [78, 3],
    [86, -2],
    [93, 3],
    [100, -1],
  ];

  const enteringPoly = [
    ...teeth.map(([y, dx]) => `${Math.max(-10, Math.min(110, edge + dx))}% ${y}%`),
    "110% 100%",
    "110% 0%",
  ].join(", ");

  const exitingPoly = [
    "0% 0%",
    ...teeth.map(([y, dx]) => `${Math.max(-10, Math.min(110, edge + dx))}% ${y}%`),
    "0% 100%",
  ].join(", ");

  const stripPoly = [
    ...teeth.map(([y, dx]) => `${Math.max(-10, Math.min(110, edge + dx - 1.6))}% ${y}%`),
    ...[...teeth]
      .reverse()
      .map(([y, dx]) => `${Math.max(-10, Math.min(110, edge + dx + 1.8))}% ${y}%`),
  ].join(", ");

  if (isEntering) {
    return (
      <AbsoluteFill
        style={{
          clipPath: `polygon(${enteringPoly})`,
        }}
      >
        {children}
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill>
      <AbsoluteFill
        style={{
          clipPath: `polygon(${exitingPoly})`,
          filter: "drop-shadow(12px 0px 18px rgba(0, 0, 0, 0.28))",
        }}
      >
        {children}
      </AbsoluteFill>
      {/* Crisp white torn-paper deckle edge strip */}
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          backgroundColor: "#FAF8F2",
          clipPath: `polygon(${stripPoly})`,
          filter: "drop-shadow(4px 0px 8px rgba(0, 0, 0, 0.25))",
        }}
      />
    </AbsoluteFill>
  );
};

export const paperRip = (): TransitionPresentation<EmptyProps> => ({
  component: PaperRipPresentation,
  props: {},
});

/**
 * 7. SPATIAL_PAN: Continuous world-space camera pan (outgoing & incoming move together
 * across a shared canvas with subtle depth scale, creating the feeling of one continuous board).
 */
type SpatialPanProps = { direction?: "left" | "right" | "up" | "down" };

const SpatialPanPresentation: React.FC<TransitionPresentationComponentProps<SpatialPanProps>> = ({
  children,
  presentationDirection,
  presentationProgress,
  passedProps,
}) => {
  const dir = passedProps?.direction ?? "left";
  const isEntering = presentationDirection === "entering";

  const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const p = ease(presentationProgress);

  const axisX = dir === "left" ? -1080 : dir === "right" ? 1080 : 0;
  const axisY = dir === "up" ? -1920 : dir === "down" ? 1920 : 0;

  const translateX = isEntering ? interpolate(p, [0, 1], [-axisX, 0]) : interpolate(p, [0, 1], [0, axisX]);
  const translateY = isEntering ? interpolate(p, [0, 1], [-axisY, 0]) : interpolate(p, [0, 1], [0, axisY]);

  // Subtle camera pull-back at midpoint of the pan for spatial depth
  const midPull = Math.sin(presentationProgress * Math.PI) * 0.045;
  const scale = 1 - midPull;

  return (
    <AbsoluteFill
      style={{
        transform: `translate(${translateX}px, ${translateY}px) scale(${scale})`,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

export const spatialPan = (
  props: SpatialPanProps = { direction: "left" }
): TransitionPresentation<SpatialPanProps> => ({
  component: SpatialPanPresentation,
  props,
});

