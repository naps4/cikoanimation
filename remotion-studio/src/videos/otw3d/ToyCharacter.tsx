import React, { useImperativeHandle, useMemo, useRef } from "react";
import * as THREE from "three";
import {
  getBasicMat,
  getBoxGeo,
  getConeGeo,
  getCylGeo,
  getIcoGeo,
  getPlaneGeo,
  getSoftFaceMat,
  getSphereGeo,
  getToonMat,
  getTorusGeo,
} from "./shared3d";

const _ikShoulder = new THREE.Vector3();
const _ikTarget = new THREE.Vector3();
const _ikDelta = new THREE.Vector3();
const _ikDirV = new THREE.Vector3();
const _ikPole = new THREE.Vector3();
const _ikPerp = new THREE.Vector3();
const _ikUpper = new THREE.Vector3();
const _ikElbow = new THREE.Vector3();
const _ikReach = new THREE.Vector3();
const _ikFore = new THREE.Vector3();
const _ikForeLocal = new THREE.Vector3();
const _ikDown = new THREE.Vector3(0, -1, 0);
const _ikUpperQ = new THREE.Quaternion();
const _ikInvUpperQ = new THREE.Quaternion();

export type ToyExpression = "neutral" | "talking" | "happy" | "shocked" | "smirk" | "sleeping" | "sad" | "angry";

export interface ToyPose {
  position: [number, number, number];
  yaw: number;
  bodyPitch?: number;
  bodyRoll?: number;
  headYaw: number;
  headPitch: number;
  walkPhase: number;
  walkAmount: number;
  pointRight: number;
  pointPitch: number;
  pointYaw: number;
  leftArmPose: "idle" | "phone" | "hip" | "wave" | "sing" | "hold" | "handlebars" | "pray" | "wallet" | "coffee";
  /** Optional right arm action override ("scroll" taps phone screen; "pray" claps inward; "cash"/"selfie_phone"/"angry_point"). */
  rightArmPose?: "idle" | "point" | "scroll" | "pray" | "cash" | "selfie_phone" | "angry_point";
  /** 0 = standing straight, 1 = seated with bent hips/knees (e.g., on scooter or bed edge). */
  sitAmount?: number;
  /** Outward hip splay in radians when seated (0.34 straddles scooter cleanly without clipping). */
  legSpread?: number;
  /** Optional explicit hip flexion (rad) overriding sitAmount hip bend when waking/lowering legs smoothly. */
  hipPitch?: number;
  /** Optional explicit knee bend (rad) overriding sitAmount knee bend. */
  kneeBend?: number;
  /** Optional waist pitch (rad, + bends torso forward) with seamless pelvis overlap. */
  torsoPitch?: number;
  /** Optional waist roll (rad) for organic weight shifts & follow-through. */
  torsoRoll?: number;
  /** Optional head roll (rad) for delayed follow-through. */
  headRoll?: number;
  /** Optional gradual eye opening (0.12 = closed, 1.0 = open, 1.24 = wide shocked). */
  eyeOpenFactor?: number;
  /** Optional handlebar forward arm reach pitch override. */
  handlebarArmPitch?: number;
  /** Gentle breathing phase (radians) when standing or lying still. */
  breathPhase?: number;
  /** Contact shadow disc opacity under feet (0..1, 0 when lying down). */
  contactShadowOpacity?: number;
  /** World-space Y offset relative to root.y where contact shadow sits (default 0.036). */
  contactShadowLocalY?: number;
  expression: ToyExpression;
  /** True ONLY when this character himself is speaking; false keeps mouth closed while reacting. */
  isSpeaking: boolean;
  mouthOpen: number;
  blink: boolean;
  showPhone?: boolean;
  showRightPhone?: boolean;
  showGayung?: boolean;
  showShirt?: boolean;
  showWallet?: boolean;
  showCash?: boolean;
  showCoffee?: boolean;
  showHelmet?: boolean;
  /** Toggle cap visibility per scene (default true; set false in bathroom/shower). */
  showCap?: boolean;
  /** Replace shoes with bare feet (for bathroom, sleeping on bed/sofa). */
  barefoot?: boolean;
  hideHands?: boolean;
}

export interface ToyCharacterHandle {
  applyPose: (pose: ToyPose) => void;
  aimArmsToWorldTargets: (leftTargetWorld: THREE.Vector3, rightTargetWorld: THREE.Vector3) => void;
}

export interface ToyCharacterProps {
  skinColor?: string;
  shirtColor?: string;
  pantsColor?: string;
  shoeColor?: string;
  hairColor?: string;
  capColor?: string;
  helmetColor?: string;
  glasses?: boolean;
}

let cachedShadowMat: THREE.MeshBasicMaterial | null = null;
function getContactShadowMat(): THREE.MeshBasicMaterial {
  if (!cachedShadowMat) {
    const cv = document.createElement("canvas");
    cv.width = 128;
    cv.height = 128;
    const ctx = cv.getContext("2d")!;
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
    grad.addColorStop(0, "rgba(15, 23, 42, 0.55)");
    grad.addColorStop(0.55, "rgba(15, 23, 42, 0.24)");
    grad.addColorStop(1, "rgba(15, 23, 42, 0.0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(cv);
    cachedShadowMat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
    });
  }
  return cachedShadowMat;
}

/**
 * Full-3D low-poly toy-style character using shared cached geometries/materials
 * and imperative ref-driven bone animation (zero per-frame object recreation).
 */
export const ToyCharacter = React.memo(
  React.forwardRef<ToyCharacterHandle, ToyCharacterProps>(
    (
      {
        skinColor = "#F0C39E",
        shirtColor = "#2B7DE9",
        pantsColor = "#2B3445",
        shoeColor = "#F5F2EB",
        hairColor = "#231F20",
        capColor,
        helmetColor = "#FACC15",
        glasses = false,
      },
      ref
    ) => {
      const mats = useMemo(
        () => ({
          // Warm soft face shading without purple shadow cast
          faceSkin: getSoftFaceMat(skinColor),
          skin: getSoftFaceMat(skinColor),
          shirt: getToonMat(shirtColor, "shirt"),
          pants: getToonMat(pantsColor, "pants"),
          shoe: getToonMat(shoeColor, "shoe"),
          sole: getToonMat("#1E2024", "sole"),
          hair: getToonMat(hairColor, "hair", 1, -1),
          cap: capColor ? getToonMat(capColor, "cap", 1, -2) : null,
          helmet: getToonMat(helmetColor, "helmet", 1, -2),
          visorGlass: getBasicMat("#1E293B", true, "visorGlass"),
          gayung: getToonMat("#38BDF8", "gayung"),
          holdShirt: getToonMat("#EF4444", "holdShirt"),
          eyeWhite: getToonMat("#FFFFFF", "eyew", 2.2),
          pupil: getToonMat("#111318", "pupil"),
          lipClosed: getToonMat("#4A252B", "lipClosed", 1.8),
          mouthInner: getToonMat("#4A1922", "mouth", 1.4),
          tongue: getToonMat("#E86B78", "tongue", 1.6),
          glasses: getToonMat("#1E242E", "glasses"),
          phoneBody: getToonMat("#1A1D24", "phone"),
          phoneScreen: getBasicMat("#7DD3FC", true, "phoneScreen"),
          wallet: getToonMat("#5C3A21", "wallet"),
          walletTrim: getToonMat("#FACC15", "walletTrim"),
          cash: getToonMat("#F472B6", "cash100k"),
          cashBand: getToonMat("#FDF2F8", "cashBand"),
          coffeeCup: getToonMat("#FFFBEB", "coffeeCup"),
          coffeeSleeve: getToonMat("#92400E", "coffeeSleeve"),
          coffeeLid: getToonMat("#1E293B", "coffeeLid"),
        }),
        [skinColor, shirtColor, pantsColor, shoeColor, hairColor, capColor, helmetColor]
      );

      const geos = useMemo(
        () => ({
          pelvis: getBoxGeo(0.38, 0.14, 0.24),
          hipJoint: getSphereGeo(0.078, 8, 8),
          thigh: getCylGeo(0.075, 0.07, 0.19, 8),
          knee: getSphereGeo(0.068, 8, 8),
          calf: getCylGeo(0.068, 0.062, 0.18, 8),
          shoe: getBoxGeo(0.14, 0.1, 0.23),
          sole: getBoxGeo(0.15, 0.03, 0.24),
          bareFoot: getBoxGeo(0.115, 0.075, 0.2),
          torso: getCylGeo(0.2, 0.23, 0.5, 10),
          waistCap: getSphereGeo(0.215, 10, 8),
          collar: getTorusGeo(0.15, 0.048, 6, 12),
          shoulder: getSphereGeo(0.078, 8, 8),
          elbow: getSphereGeo(0.056, 8, 8),
          upperArm: getCylGeo(0.062, 0.054, 0.22, 8),
          forearm: getCylGeo(0.05, 0.044, 0.18, 8),
          hand: getSphereGeo(0.058, 8, 8),
          phoneBody: getBoxGeo(0.11, 0.2, 0.02),
          phoneScreen: getPlaneGeo(0.09, 0.17),
          finger: getCylGeo(0.016, 0.02, 0.11, 6),
          // Longer neck cylinder spanning seamlessly from inside torso collar up into head
          neck: getCylGeo(0.095, 0.11, 0.24, 10),
          head: getIcoGeo(0.42, 2),
          ear: getSphereGeo(0.1, 8, 8),
          nose: getSphereGeo(0.062, 8, 8),
          eyeWhite: getSphereGeo(0.072, 10, 10),
          pupil: getSphereGeo(0.042, 8, 8),
          brow: getCylGeo(0.011, 0.011, 0.135, 8),
          glassLens: getTorusGeo(0.085, 0.015, 6, 12),
          glassBridge: getBoxGeo(0.09, 0.02, 0.02),
          // Rounded open & closed mouth geometries
          mouthOpen: getSphereGeo(0.072, 12, 10),
          tongue: getSphereGeo(0.045, 10, 8),
          mouthClosed: getCylGeo(0.016, 0.016, 0.12, 8),
          hairDome: getIcoGeo(0.41, 1),
          bangL: getConeGeo(0.13, 0.2, 6),
          bangR: getConeGeo(0.12, 0.18, 6),
          capDome: getSphereGeo(0.41, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
          capVisor: getCylGeo(0.26, 0.28, 0.2, 10),
          helmetShell: getSphereGeo(0.47, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
          helmetVisor: getBoxGeo(0.46, 0.045, 0.22),
          gayungCup: getCylGeo(0.11, 0.085, 0.14, 10),
          gayungHandle: getBoxGeo(0.03, 0.18, 0.03),
          heldShirt: getBoxGeo(0.26, 0.32, 0.05),
          walletBody: getBoxGeo(0.18, 0.12, 0.045),
          walletClasp: getBoxGeo(0.04, 0.04, 0.055),
          cashNote: getBoxGeo(0.16, 0.085, 0.012),
          cashStripe: getBoxGeo(0.035, 0.086, 0.014),
          coffeeCup: getCylGeo(0.068, 0.052, 0.15, 10),
          coffeeSleeve: getCylGeo(0.066, 0.059, 0.075, 10),
          coffeeLid: getCylGeo(0.072, 0.072, 0.024, 10),
          contactDisc: getPlaneGeo(0.62, 0.44),
        }),
        []
      );
      const shadowMat = useMemo(() => getContactShadowMat(), []);

      const rootRef = useRef<THREE.Group>(null);
      const torsoRef = useRef<THREE.Group>(null);
      const contactShadowRef = useRef<THREE.Mesh>(null);
      const leftLegRef = useRef<THREE.Group>(null);
      const rightLegRef = useRef<THREE.Group>(null);
      const leftKneeRef = useRef<THREE.Group>(null);
      const rightKneeRef = useRef<THREE.Group>(null);
      const leftArmRef = useRef<THREE.Group>(null);
      const leftForearmRef = useRef<THREE.Group>(null);
      const leftHandRef = useRef<THREE.Group>(null);
      const phoneRef = useRef<THREE.Group>(null);
      const gayungRef = useRef<THREE.Group>(null);
      const heldShirtRef = useRef<THREE.Mesh>(null);
      const walletRef = useRef<THREE.Group>(null);
      const coffeeRef = useRef<THREE.Group>(null);
      const cashRef = useRef<THREE.Group>(null);
      const rightPhoneRef = useRef<THREE.Group>(null);
      const capGroupRef = useRef<THREE.Group>(null);
      const helmetRef = useRef<THREE.Group>(null);
      const leftShoeRef = useRef<THREE.Group>(null);
      const rightShoeRef = useRef<THREE.Group>(null);
      const leftBareFootRef = useRef<THREE.Mesh>(null);
      const rightBareFootRef = useRef<THREE.Mesh>(null);
      const rightArmRef = useRef<THREE.Group>(null);
      const rightForearmRef = useRef<THREE.Group>(null);
      const rightHandRef = useRef<THREE.Group>(null);
      const fingerRef = useRef<THREE.Mesh>(null);
      const headRef = useRef<THREE.Group>(null);
      const leftEyeRef = useRef<THREE.Group>(null);
      const rightEyeRef = useRef<THREE.Group>(null);
      const leftBrowRef = useRef<THREE.Mesh>(null);
      const rightBrowRef = useRef<THREE.Mesh>(null);
      const mouthOpenGroupRef = useRef<THREE.Group>(null);
      const mouthClosedRef = useRef<THREE.Mesh>(null);

      useImperativeHandle(
        ref,
        () => ({
          applyPose(pose: ToyPose) {
            const stride = Math.sin(pose.walkPhase) * 0.65 * pose.walkAmount;
            const bob = Math.abs(Math.sin(pose.walkPhase)) * 0.055 * pose.walkAmount;
            const breath = pose.breathPhase !== undefined ? Math.sin(pose.breathPhase) : 0;
            const sit = pose.sitAmount ?? 0;
            const splay = (pose.legSpread ?? 0.1) * sit;

            if (rootRef.current) {
              rootRef.current.position.set(pose.position[0], pose.position[1] + bob, pose.position[2]);
              rootRef.current.rotation.set(pose.bodyPitch ?? 0, pose.yaw, pose.bodyRoll ?? 0);
            }
            if (torsoRef.current) {
              torsoRef.current.position.y = 0.59 + breath * 0.008;
              torsoRef.current.scale.set(1 + breath * 0.012, 1, 1 + breath * 0.015);
              torsoRef.current.rotation.set(
                pose.torsoPitch ??
                  0.08 * pose.walkAmount + 0.1 * (pose.leftArmPose === "handlebars" ? 1 : 0),
                0,
                pose.torsoRoll ?? 0
              );
            }
            if (contactShadowRef.current) {
              const csOp = pose.contactShadowOpacity ?? 0;
              contactShadowRef.current.visible = csOp > 0.02;
              contactShadowRef.current.position.y = pose.contactShadowLocalY ?? 0.037;
              shadowMat.opacity = csOp;
            }
            const isLying = (pose.bodyPitch ?? 0) < -0.5;
            const naturalKneeMin = isLying ? 0.04 : 0.08;
            const walkKneeL = naturalKneeMin + Math.max(0, Math.cos(pose.walkPhase) * 0.48) * pose.walkAmount;
            const walkKneeR = naturalKneeMin + Math.max(0, -Math.cos(pose.walkPhase) * 0.48) * pose.walkAmount;
            const targetHip = pose.hipPitch ?? THREE.MathUtils.lerp(stride, -1.22, sit);
            const targetKneeL = pose.kneeBend !== undefined ? pose.kneeBend : sit > 0.02 ? 1.18 * sit : walkKneeL;
            const targetKneeR = pose.kneeBend !== undefined ? pose.kneeBend : sit > 0.02 ? 1.18 * sit : walkKneeR;
            if (leftLegRef.current) {
              leftLegRef.current.rotation.set(
                pose.hipPitch !== undefined ? targetHip : THREE.MathUtils.lerp(stride, targetHip, sit),
                splay * 0.6,
                -splay
              );
            }
            if (rightLegRef.current) {
              rightLegRef.current.rotation.set(
                pose.hipPitch !== undefined ? targetHip : THREE.MathUtils.lerp(-stride, targetHip, sit),
                -splay * 0.6,
                splay
              );
            }
            if (leftKneeRef.current) leftKneeRef.current.rotation.x = targetKneeL;
            if (rightKneeRef.current) rightKneeRef.current.rotation.x = targetKneeR;

            const hbArm = pose.handlebarArmPitch ?? -0.78;

            // Right arm: negative Z bends INWARD; POSITIVE Z bends OUTWARD (+X) away from body!
            const rightSwing = -stride * 0.78 + breath * 0.03;
            const lyingRelaxZ = isLying ? 0.24 : 0.16;
            const isScrolling = pose.rightArmPose === "scroll";
            const rightPose = pose.rightArmPose ?? "idle";
            if (rightArmRef.current) {
              if (pose.leftArmPose === "handlebars") {
                rightArmRef.current.rotation.set(hbArm, 0.12, 0.18);
              } else if (rightPose === "pray") {
                rightArmRef.current.rotation.set(-0.92, -0.34, -0.14);
              } else if (rightPose === "cash") {
                rightArmRef.current.rotation.set(-1.12, -0.14, 0.06);
              } else if (rightPose === "selfie_phone") {
                rightArmRef.current.rotation.set(-1.12, 0.18, 0.42);
              } else if (rightPose === "angry_point") {
                rightArmRef.current.rotation.set(-Math.PI * 0.52, -0.12, 0.08);
              } else if (isScrolling) {
                rightArmRef.current.rotation.set(-0.88, -0.26, 0.16);
              } else {
                rightArmRef.current.rotation.set(
                  THREE.MathUtils.lerp(rightSwing, -Math.PI * 0.46 - pose.pointPitch, pose.pointRight),
                  pose.pointYaw * pose.pointRight,
                  THREE.MathUtils.lerp(lyingRelaxZ, 0.08, pose.pointRight)
                );
              }
            }
            if (rightForearmRef.current) {
              const walkElbowR = -0.22 - Math.max(0, -Math.sin(pose.walkPhase - 0.5)) * 0.36 * pose.walkAmount;
              if (rightPose === "pray") {
                rightForearmRef.current.rotation.set(-0.92, 0.16, -0.42);
              } else if (rightPose === "cash") {
                rightForearmRef.current.rotation.set(-0.28, 0, -0.12);
              } else if (rightPose === "selfie_phone") {
                rightForearmRef.current.rotation.set(-0.74, -0.1, -0.12);
              } else if (rightPose === "angry_point") {
                rightForearmRef.current.rotation.set(-0.14, 0, 0);
              } else if (isScrolling) {
                const tap = Math.sin(pose.walkPhase * 1.4) * 0.14;
                rightForearmRef.current.rotation.set(-1.12 + tap, 0.12, -0.46);
              } else {
                rightForearmRef.current.rotation.set(
                  pose.leftArmPose === "handlebars"
                    ? -0.34
                    : pose.pointRight > 0.2
                    ? THREE.MathUtils.lerp(walkElbowR, -0.22, pose.pointRight)
                    : isLying
                    ? -0.08
                    : walkElbowR - breath * 0.03,
                  0,
                  0
                );
              }
            }
            if (fingerRef.current) {
              fingerRef.current.visible =
                (isScrolling || pose.pointRight > 0.35 || rightPose === "angry_point") &&
                pose.leftArmPose !== "handlebars" &&
                rightPose !== "pray" &&
                rightPose !== "cash" &&
                rightPose !== "selfie_phone";
            }

            // Left arm: shoulder -> upperArm -> elbow -> forearm -> palm (negative Z bends outward -X)
            let leftArmRotX = stride * 0.78 - breath * 0.03;
            let leftArmRotZ = -lyingRelaxZ;
            let leftForearmRotX = isLying
              ? -0.08
              : -0.22 - Math.max(0, Math.sin(pose.walkPhase - 0.5)) * 0.36 * pose.walkAmount - breath * 0.03;
            let leftForearmRotY = 0;
            let leftForearmRotZ = 0;
            let leftHandRotX = 0;
            let leftHandRotY = 0;
            let leftHandRotZ = 0;
            if (pose.leftArmPose === "handlebars") {
              leftArmRotX = hbArm;
              leftArmRotZ = -0.2;
              leftForearmRotX = -0.32;
              leftForearmRotZ = 0.08;
            } else if (pose.leftArmPose === "pray") {
              leftArmRotX = -0.92;
              leftArmRotZ = 0.14;
              leftForearmRotX = -0.92;
              leftForearmRotY = -0.16;
              leftForearmRotZ = 0.42;
            } else if (pose.leftArmPose === "wallet") {
              leftArmRotX = -0.68;
              leftArmRotZ = -0.12;
              leftForearmRotX = -0.82;
              leftForearmRotZ = 0.28;
              leftHandRotX = 0.22;
            } else if (pose.leftArmPose === "coffee") {
              leftArmRotX = -0.82;
              leftArmRotZ = -0.34;
              leftForearmRotX = -0.86;
              leftForearmRotZ = 0.08;
              leftHandRotX = 0.24;
            } else if (pose.leftArmPose === "phone") {
              // Outward slightly (-0.22), forward (-0.72), forearm bends forward/up (-0.96) & inward (+0.48 when scrolling, +0.34 otherwise)
              leftArmRotX = -0.72;
              leftArmRotZ = -0.22;
              leftForearmRotX = -0.96;
              leftForearmRotZ = isScrolling ? 0.52 : 0.34;
              leftHandRotX = 0.28;
              leftHandRotY = isScrolling ? -0.35 : -0.25;
            } else if (pose.leftArmPose === "wave") {
              leftArmRotX = -2.0 + Math.sin(pose.walkPhase * 2.5) * 0.2;
              leftArmRotZ = -0.28;
              leftForearmRotX = -0.45;
            } else if (pose.leftArmPose === "hip") {
              leftArmRotX = 0.1;
              leftArmRotZ = -0.38;
              leftForearmRotX = -0.85;
              leftForearmRotZ = 0.55;
            } else if (pose.leftArmPose === "sing") {
              // Held cleanly in front of chest/chin with gayung upright like a mic, never clipping face!
              leftArmRotX = -0.82 + Math.sin(pose.walkPhase * 2.2) * 0.14;
              leftArmRotZ = -0.24;
              leftForearmRotX = -0.95;
              leftForearmRotZ = 0.34;
              leftHandRotX = 0.25;
            } else if (pose.leftArmPose === "hold") {
              leftArmRotX = -0.78;
              leftArmRotZ = -0.2;
              leftForearmRotX = -0.68;
              leftForearmRotZ = 0.25;
            }
            if (leftArmRef.current) leftArmRef.current.rotation.set(leftArmRotX, 0, leftArmRotZ);
            if (leftForearmRef.current) leftForearmRef.current.rotation.set(leftForearmRotX, leftForearmRotY, leftForearmRotZ);
            if (leftHandRef.current) {
              leftHandRef.current.rotation.set(leftHandRotX, leftHandRotY, leftHandRotZ);
              leftHandRef.current.visible = !pose.hideHands;
            }
            if (rightHandRef.current) {
              rightHandRef.current.visible = !pose.hideHands;
            }
            if (phoneRef.current) phoneRef.current.visible = pose.showPhone ?? pose.leftArmPose === "phone";
            if (rightPhoneRef.current) rightPhoneRef.current.visible = Boolean(pose.showRightPhone);
            if (gayungRef.current) gayungRef.current.visible = Boolean(pose.showGayung);
            if (heldShirtRef.current) heldShirtRef.current.visible = Boolean(pose.showShirt);
            if (walletRef.current) walletRef.current.visible = Boolean(pose.showWallet);
            if (coffeeRef.current) coffeeRef.current.visible = Boolean(pose.showCoffee);
            if (cashRef.current) cashRef.current.visible = Boolean(pose.showCash);
            if (capGroupRef.current) capGroupRef.current.visible = pose.showCap ?? true;
            if (helmetRef.current) helmetRef.current.visible = Boolean(pose.showHelmet);
            const isBare = Boolean(pose.barefoot);
            if (leftShoeRef.current) leftShoeRef.current.visible = !isBare;
            if (rightShoeRef.current) rightShoeRef.current.visible = !isBare;
            if (leftBareFootRef.current) leftBareFootRef.current.visible = isBare;
            if (rightBareFootRef.current) rightBareFootRef.current.visible = isBare;

            // Head & expressions (subtle breath micro-nod + lagged roll when idle)
            if (headRef.current) {
              headRef.current.rotation.set(pose.headPitch + breath * 0.016, pose.headYaw, pose.headRoll ?? 0);
            }

            const eyeScaleY =
              pose.eyeOpenFactor !== undefined
                ? pose.eyeOpenFactor
                : pose.blink || pose.expression === "sleeping"
                ? 0.08
                : pose.expression === "shocked"
                ? 1.24
                : pose.expression === "happy"
                ? 0.85
                : 1.0;
            const eyesClosed = eyeScaleY < 0.22;
            if (leftEyeRef.current) {
              leftEyeRef.current.scale.set(1, eyeScaleY, eyesClosed ? 0.3 : 1);
              leftEyeRef.current.children.forEach((ch, idx) => {
                if (idx === 1) ch.visible = !eyesClosed;
              });
            }
            if (rightEyeRef.current) {
              rightEyeRef.current.scale.set(1, eyeScaleY, eyesClosed ? 0.3 : 1);
              rightEyeRef.current.children.forEach((ch, idx) => {
                if (idx === 1) ch.visible = !eyesClosed;
              });
            }

            const browLeftTilt =
              pose.expression === "angry"
                ? -0.34
                : pose.expression === "sad"
                ? 0.24
                : pose.expression === "shocked"
                ? -0.24
                : pose.expression === "smirk"
                ? 0.18
                : pose.expression === "happy"
                ? -0.1
                : 0.05;
            const browRightTilt =
              pose.expression === "angry"
                ? 0.34
                : pose.expression === "sad"
                ? -0.24
                : pose.expression === "shocked"
                ? 0.24
                : pose.expression === "smirk"
                ? -0.12
                : pose.expression === "happy"
                ? 0.1
                : -0.05;
            const browHeight =
              pose.expression === "angry"
                ? -0.015
                : pose.expression === "sad"
                ? 0.016
                : pose.expression === "shocked"
                ? 0.038
                : pose.expression === "happy"
                ? 0.015
                : 0;

            if (leftBrowRef.current) {
              leftBrowRef.current.position.y = 0.138 + browHeight;
              leftBrowRef.current.rotation.z = Math.PI / 2 + browLeftTilt;
            }
            if (rightBrowRef.current) {
              rightBrowRef.current.position.y = 0.138 + browHeight;
              rightBrowRef.current.rotation.z = Math.PI / 2 + browRightTilt;
            }

            // Mouth ONLY opens when THIS character is speaking (never while Ciko speaks!)
            const activeMouth = pose.isSpeaking && pose.mouthOpen > 0.08;
            if (mouthOpenGroupRef.current && mouthClosedRef.current) {
              if (activeMouth) {
                mouthOpenGroupRef.current.visible = true;
                mouthClosedRef.current.visible = false;
                const sy = 0.48 + pose.mouthOpen * 0.78;
                const sx = 1.12 - pose.mouthOpen * 0.15;
                mouthOpenGroupRef.current.scale.set(sx, sy, 0.55);
              } else {
                mouthOpenGroupRef.current.visible = false;
                mouthClosedRef.current.visible = true;
                const smileTilt = pose.expression === "happy" || pose.expression === "smirk" ? 0.08 : 0;
                mouthClosedRef.current.rotation.z = Math.PI / 2 + smileTilt;
              }
            }
          },
          aimArmsToWorldTargets(leftTargetWorld: THREE.Vector3, rightTargetWorld: THREE.Vector3) {
            if (!torsoRef.current) return;
            torsoRef.current.updateWorldMatrix(true, false);
            const solveArm = (
              armRef: React.RefObject<THREE.Group | null>,
              foreRef: React.RefObject<THREE.Group | null>,
              shoulderX: number,
              targetW: THREE.Vector3,
              poleXSign: number
            ) => {
              if (!armRef.current || !foreRef.current || !torsoRef.current) return;
              const L1 = 0.22;
              const L2 = 0.2;
              const shoulder = _ikShoulder.set(shoulderX, 0.41, 0);
              const localTarget = torsoRef.current.worldToLocal(_ikTarget.copy(targetW));
              const toTarget = _ikDelta.subVectors(localTarget, shoulder);
              const rawLen = toTarget.length();
              if (rawLen < 1e-4) return;
              const d = Math.max(0.08, Math.min(L1 + L2 - 0.018, rawLen));
              const dirV = _ikDirV.copy(toTarget).divideScalar(rawLen);

              const pole = _ikPole.set(poleXSign * 0.42, -0.75, -0.5).normalize();
              const proj = pole.dot(dirV);
              const perp = _ikPerp.copy(pole).addScaledVector(dirV, -proj);
              if (perp.lengthSq() < 1e-5) perp.set(poleXSign, -1, 0);
              perp.normalize();

              const cosA = Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)));
              const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
              const uUpper = _ikUpper.copy(dirV).multiplyScalar(cosA).addScaledVector(perp, sinA).normalize();
              const elbowPos = _ikElbow.copy(shoulder).addScaledVector(uUpper, L1);
              const targetReach = _ikReach.copy(shoulder).addScaledVector(dirV, d);
              const uFore = _ikFore.subVectors(targetReach, elbowPos).normalize();

              _ikUpperQ.setFromUnitVectors(_ikDown, uUpper);
              armRef.current.quaternion.copy(_ikUpperQ);

              _ikInvUpperQ.copy(_ikUpperQ).invert();
              _ikForeLocal.copy(uFore).applyQuaternion(_ikInvUpperQ).normalize();
              foreRef.current.quaternion.setFromUnitVectors(_ikDown, _ikForeLocal);
            };
            solveArm(leftArmRef, leftForearmRef, -0.205, leftTargetWorld, -1);
            solveArm(rightArmRef, rightForearmRef, 0.205, rightTargetWorld, 1);
          },
        }),
        []
      );

      return (
        <group ref={rootRef}>
          {/* Soft floor contact shadow directly beneath feet */}
          <mesh
            ref={contactShadowRef}
            geometry={geos.contactDisc}
            material={shadowMat}
            position={[0, 0.037, 0.04]}
            rotation={[-Math.PI / 2, 0, 0]}
            visible={false}
          />
          {/* Hips & Legs */}
          <group position={[0, 0.52, 0]}>
            <mesh geometry={geos.pelvis} material={mats.pants} castShadow receiveShadow />

            <group ref={leftLegRef} position={[-0.1, -0.05, 0]}>
              <mesh geometry={geos.hipJoint} material={mats.pants} castShadow />
              <mesh geometry={geos.thigh} material={mats.pants} castShadow receiveShadow position={[0, -0.095, 0]} />
              <group ref={leftKneeRef} position={[0, -0.19, 0]}>
                <mesh geometry={geos.knee} material={mats.pants} castShadow />
                <mesh geometry={geos.calf} material={mats.pants} castShadow receiveShadow position={[0, -0.09, 0]} />
                <group position={[0, -0.18, 0.04]}>
                  <group ref={leftShoeRef}>
                    <mesh geometry={geos.shoe} material={mats.shoe} castShadow receiveShadow />
                    <mesh geometry={geos.sole} material={mats.sole} castShadow receiveShadow position={[0, -0.05, 0]} />
                  </group>
                  <mesh
                    ref={leftBareFootRef}
                    geometry={geos.bareFoot}
                    material={mats.skin}
                    castShadow
                    receiveShadow
                    position={[0, -0.02, -0.01]}
                    visible={false}
                  />
                </group>
              </group>
            </group>

            <group ref={rightLegRef} position={[0.1, -0.05, 0]}>
              <mesh geometry={geos.hipJoint} material={mats.pants} castShadow />
              <mesh geometry={geos.thigh} material={mats.pants} castShadow receiveShadow position={[0, -0.095, 0]} />
              <group ref={rightKneeRef} position={[0, -0.19, 0]}>
                <mesh geometry={geos.knee} material={mats.pants} castShadow />
                <mesh geometry={geos.calf} material={mats.pants} castShadow receiveShadow position={[0, -0.09, 0]} />
                <group position={[0, -0.18, 0.04]}>
                  <group ref={rightShoeRef}>
                    <mesh geometry={geos.shoe} material={mats.shoe} castShadow receiveShadow />
                    <mesh geometry={geos.sole} material={mats.sole} castShadow receiveShadow position={[0, -0.05, 0]} />
                  </group>
                  <mesh
                    ref={rightBareFootRef}
                    geometry={geos.bareFoot}
                    material={mats.skin}
                    castShadow
                    receiveShadow
                    position={[0, -0.02, -0.01]}
                    visible={false}
                  />
                </group>
              </group>
            </group>
          </group>

          {/* Torso + Connected Arms + Connected Neck & Head */}
          <group ref={torsoRef} position={[0, 0.59, 0]}>
            <mesh geometry={geos.waistCap} material={mats.shirt} castShadow position={[0, 0.01, 0]} scale={[1.02, 0.55, 0.72]} />
            <mesh geometry={geos.torso} material={mats.shirt} castShadow receiveShadow position={[0, 0.25, 0]} />
            <mesh
              geometry={geos.collar}
              material={mats.shirt}
              castShadow
              receiveShadow
              position={[0, 0.47, 0]}
              rotation={[Math.PI / 2, 0, 0]}
            />

            {/* Left Arm: Shoulder -> UpperArm -> Elbow -> Forearm -> Palm (with attached props) */}
            <group ref={leftArmRef} position={[-0.205, 0.41, 0]}>
              <mesh geometry={geos.shoulder} material={mats.shirt} castShadow receiveShadow />
              <mesh geometry={geos.upperArm} material={mats.shirt} castShadow receiveShadow position={[0, -0.11, 0]} />
              <group ref={leftForearmRef} position={[0, -0.22, 0]}>
                <mesh geometry={geos.elbow} material={mats.skin} castShadow />
                <mesh geometry={geos.forearm} material={mats.skin} castShadow receiveShadow position={[0, -0.09, 0]} />
                <group ref={leftHandRef} position={[0, -0.2, 0]}>
                  <mesh geometry={geos.hand} material={mats.skin} castShadow receiveShadow />
                  {/* Phone attached flush to outer palm surface (parent-child inside leftHandRef), clear of palm & body */}
                  <group ref={phoneRef} position={[0, -0.03, 0.068]} rotation={[0.45, 0, 0]} visible={false}>
                    <mesh geometry={geos.phoneBody} material={mats.phoneBody} castShadow />
                    <mesh geometry={geos.phoneScreen} material={mats.phoneScreen} position={[0, 0, -0.012]} />
                  </group>
                  <group ref={gayungRef} position={[0, -0.05, 0.095]} rotation={[1.05, 0, 0]} visible={false}>
                    <mesh geometry={geos.gayungHandle} material={mats.gayung} castShadow position={[0, 0.08, 0]} />
                    <mesh geometry={geos.gayungCup} material={mats.gayung} castShadow position={[0, 0.21, 0.04]} rotation={[0.3, 0, 0]} />
                  </group>
                  <mesh
                    ref={heldShirtRef}
                    geometry={geos.heldShirt}
                    material={mats.holdShirt}
                    castShadow
                    position={[0, -0.04, 0.066]}
                    rotation={[0.2, 0.2, 0.15]}
                    visible={false}
                  />
                  {/* Leather wallet & Coffee cup attached parent-child inside palm */}
                  <group ref={walletRef} position={[0, -0.02, 0.068]} rotation={[0.45, 0.25, 0]} visible={false}>
                    <mesh geometry={geos.walletBody} material={mats.wallet} castShadow />
                    <mesh geometry={geos.walletClasp} material={mats.walletTrim} position={[0, 0.042, 0.008]} />
                  </group>
                  <group ref={coffeeRef} position={[0, -0.01, 0.088]} rotation={[1.45, 0, 0]} visible={false}>
                    <mesh geometry={geos.coffeeCup} material={mats.coffeeCup} castShadow />
                    <mesh geometry={geos.coffeeSleeve} material={mats.coffeeSleeve} />
                    <mesh geometry={geos.coffeeLid} material={mats.coffeeLid} position={[0, 0.082, 0]} />
                  </group>
                </group>
              </group>
            </group>

            {/* Right Arm: Shoulder -> UpperArm -> Elbow -> Forearm -> Palm (finger + cash + selfie phone attached) */}
            <group ref={rightArmRef} position={[0.205, 0.41, 0]}>
              <mesh geometry={geos.shoulder} material={mats.shirt} castShadow receiveShadow />
              <mesh geometry={geos.upperArm} material={mats.shirt} castShadow receiveShadow position={[0, -0.11, 0]} />
              <group ref={rightForearmRef} position={[0, -0.22, 0]}>
                <mesh geometry={geos.elbow} material={mats.skin} castShadow />
                <mesh geometry={geos.forearm} material={mats.skin} castShadow receiveShadow position={[0, -0.09, 0]} />
                <group ref={rightHandRef} position={[0, -0.2, 0]}>
                  <mesh geometry={geos.hand} material={mats.skin} castShadow receiveShadow />
                  <mesh
                    ref={fingerRef}
                    geometry={geos.finger}
                    material={mats.skin}
                    castShadow
                    position={[0, -0.09, 0.01]}
                    visible={false}
                  />
                  <group ref={cashRef} position={[0, -0.03, 0.068]} rotation={[0.45, 0, 0.12]} visible={false}>
                    <mesh geometry={geos.cashNote} material={mats.cash} castShadow />
                    <mesh geometry={geos.cashStripe} material={mats.cashBand} />
                  </group>
                  <group ref={rightPhoneRef} position={[0, -0.03, 0.068]} rotation={[0.45, 0, 0]} visible={false}>
                    <mesh geometry={geos.phoneBody} material={mats.phoneBody} castShadow />
                    <mesh geometry={geos.phoneScreen} material={mats.phoneScreen} position={[0, 0, -0.012]} />
                  </group>
                </group>
              </group>
            </group>

            {/* Seamless Neck & Head */}
            <group ref={headRef} position={[0, 0.51, 0]}>
              {/* Neck runs from inside collar up into head base */}
              <mesh geometry={geos.neck} material={mats.faceSkin} castShadow position={[0, 0.02, 0]} />

              <group position={[0, 0.43, 0]}>
                {/* Face receives soft shading without harsh cast shadow stripes from cap/bangs */}
                <mesh geometry={geos.head} material={mats.faceSkin} castShadow scale={[1.04, 0.96, 0.98]} />
                <mesh geometry={geos.ear} material={mats.faceSkin} castShadow position={[-0.42, -0.02, 0]} scale={[0.55, 0.85, 0.6]} />
                <mesh geometry={geos.ear} material={mats.faceSkin} castShadow position={[0.42, -0.02, 0]} scale={[0.55, 0.85, 0.6]} />
                <mesh geometry={geos.nose} material={mats.faceSkin} position={[0, -0.04, 0.41]} scale={[0.9, 0.75, 0.85]} />

                <group ref={leftEyeRef} position={[-0.14, 0.03, 0.365]}>
                  <mesh geometry={geos.eyeWhite} material={mats.eyeWhite} scale={[0.95, 1.15, 0.5]} />
                  <mesh geometry={geos.pupil} material={mats.pupil} position={[0, 0, 0.026]} scale={[0.9, 1.1, 0.6]} />
                </group>
                <group ref={rightEyeRef} position={[0.14, 0.03, 0.365]}>
                  <mesh geometry={geos.eyeWhite} material={mats.eyeWhite} scale={[0.95, 1.15, 0.5]} />
                  <mesh geometry={geos.pupil} material={mats.pupil} position={[0, 0, 0.026]} scale={[0.9, 1.1, 0.6]} />
                </group>

                {/* Clearly visible rounded eyebrows (alis) */}
                <mesh
                  ref={leftBrowRef}
                  geometry={geos.brow}
                  material={mats.hair}
                  position={[-0.14, 0.138, 0.395]}
                  rotation={[0, 0, Math.PI / 2]}
                />
                <mesh
                  ref={rightBrowRef}
                  geometry={geos.brow}
                  material={mats.hair}
                  position={[0.14, 0.138, 0.395]}
                  rotation={[0, 0, Math.PI / 2]}
                />

                {glasses && (
                  <group position={[0, 0.03, 0.415]}>
                    <mesh geometry={geos.glassLens} material={mats.glasses} position={[-0.14, 0, 0]} />
                    <mesh geometry={geos.glassLens} material={mats.glasses} position={[0.14, 0, 0]} />
                    <mesh geometry={geos.glassBridge} material={mats.glasses} position={[0, 0.01, 0]} />
                  </group>
                )}

                {/* Rounded Open Mouth + Closed Lip */}
                <group ref={mouthOpenGroupRef} position={[0, -0.17, 0.38]} visible={false}>
                  <mesh geometry={geos.mouthOpen} material={mats.mouthInner} />
                  <mesh
                    geometry={geos.tongue}
                    material={mats.tongue}
                    position={[0, -0.024, 0.038]}
                    scale={[0.95, 0.6, 0.6]}
                  />
                </group>
                <mesh
                  ref={mouthClosedRef}
                  geometry={geos.mouthClosed}
                  material={mats.lipClosed}
                  position={[0, -0.17, 0.385]}
                  rotation={[0, 0, Math.PI / 2]}
                />

                <mesh geometry={geos.hairDome} material={mats.hair} position={[0, 0.17, -0.05]} scale={[1.11, 0.88, 1.08]} />
                <mesh geometry={geos.bangL} material={mats.hair} position={[-0.12, 0.34, 0.23]} rotation={[0.35, 0.2, 0.2]} />
                <mesh geometry={geos.bangR} material={mats.hair} position={[0.1, 0.35, 0.24]} rotation={[0.38, -0.2, -0.15]} />

                {mats.cap && (
                  <group ref={capGroupRef} position={[0, 0.26, -0.01]} rotation={[-0.08, 0, 0]} scale={[1.02, 1.02, 1.02]}>
                    <mesh geometry={geos.capDome} material={mats.cap} scale={[1.11, 0.64, 1.11]} />
                    <mesh
                      geometry={geos.capVisor}
                      material={mats.cap}
                      position={[0, -0.02, 0.36]}
                      rotation={[0.14, 0, 0]}
                      scale={[1.06, 0.14, 0.85]}
                    />
                  </group>
                )}

                <group ref={helmetRef} position={[0, 0.2, -0.02]} visible={false}>
                  <mesh geometry={geos.helmetShell} material={mats.helmet} castShadow scale={[1.04, 0.94, 1.06]} />
                  <mesh
                    geometry={geos.helmetVisor}
                    material={mats.visorGlass}
                    position={[0, 0.02, 0.44]}
                    rotation={[0.22, 0, 0]}
                  />
                </group>
              </group>
            </group>
          </group>
        </group>
      );
    }
  )
);
ToyCharacter.displayName = "ToyCharacter";
