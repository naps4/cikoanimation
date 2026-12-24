import React, { useMemo } from "react";
import * as THREE from "three";
import { CharacterExpression, CharacterPose, PropInHand } from "../data/episode2Timeline";
import { FlatShadowDisc, ToonMesh } from "./ToonMesh";

export interface Character3DProps {
  frame: number;
  pose: CharacterPose;
  expression?: CharacterExpression;
  propInHand?: PropInHand;
  secondaryPropInHand?: PropInHand;
  position?: [number, number, number];
  rotationY?: number;
  shirtColor: string;
  pantsColor?: string;
  skinColor?: string;
  hairColor?: string;
  capColor?: string;
  scale?: number;
}

function createGeos() {
  return {
    head: new THREE.SphereGeometry(0.32, 20, 18),
    // Cropped cleanly above brow line so dark hair never forms a black band across the eyes
    hairTop: new THREE.SphereGeometry(0.328, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.42),
    hairBack: new THREE.SphereGeometry(0.33, 18, 12, Math.PI * 0.68, Math.PI * 1.64, Math.PI * 0.25, Math.PI * 0.34),
    capCrown: new THREE.SphereGeometry(0.342, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.42),
    capBrim: new THREE.BoxGeometry(0.35, 0.036, 0.22),
    eyeWhite: new THREE.SphereGeometry(0.056, 12, 10),
    pupil: new THREE.SphereGeometry(0.029, 10, 10),
    brow: new THREE.BoxGeometry(0.125, 0.032, 0.03),
    mouth: new THREE.BoxGeometry(0.135, 0.032, 0.024),
    sadMouth: new THREE.TorusGeometry(0.062, 0.017, 8, 16, Math.PI),
    neck: new THREE.CylinderGeometry(0.085, 0.1, 0.12, 10),
    torso: new THREE.CylinderGeometry(0.19, 0.21, 0.48, 14),
    hips: new THREE.CylinderGeometry(0.2, 0.19, 0.16, 12),
    shoulder: new THREE.SphereGeometry(0.072, 10, 10),
    upperArm: new THREE.CylinderGeometry(0.055, 0.05, 0.22, 10),
    forearm: new THREE.CylinderGeometry(0.048, 0.045, 0.22, 10),
    palm: new THREE.SphereGeometry(0.058, 10, 10),
    thigh: new THREE.CylinderGeometry(0.076, 0.068, 0.28, 10),
    calf: new THREE.CylinderGeometry(0.065, 0.056, 0.26, 10),
    shoe: new THREE.BoxGeometry(0.12, 0.08, 0.21),
    // Enlarged clear parent-child props
    phone: new THREE.BoxGeometry(0.13, 0.21, 0.022),
    phoneScreen: new THREE.BoxGeometry(0.106, 0.178, 0.006),
    wallet: new THREE.BoxGeometry(0.18, 0.12, 0.044),
    cash: new THREE.BoxGeometry(0.16, 0.085, 0.012),
    cup: new THREE.CylinderGeometry(0.074, 0.058, 0.165, 14),
    cupHandle: new THREE.TorusGeometry(0.042, 0.012, 8, 14, Math.PI),
    cupLid: new THREE.CylinderGeometry(0.078, 0.078, 0.024, 14),
  };
}

let cachedCharGeos: ReturnType<typeof createGeos> | null = null;
function getCharGeos() {
  if (!cachedCharGeos) cachedCharGeos = createGeos();
  return cachedCharGeos;
}

const HandProp: React.FC<{ prop: PropInHand; geos: ReturnType<typeof createGeos> }> = ({ prop, geos }) => {
  if (prop === "none") return null;
  if (prop === "hp") {
    return (
      <group position={[0, -0.055, 0.042]} rotation={[0.42, 0, 0]}>
        <ToonMesh geometry={geos.phone} color="#18181B" outlineScale={1.06} />
        <ToonMesh
          geometry={geos.phoneScreen}
          color="#BAE6FD"
          emissive="#38BDF8"
          emissiveIntensity={0.65}
          outlineScale={1}
          position={[0, 0, 0.012]}
        />
      </group>
    );
  }
  if (prop === "dompet") {
    return (
      <group position={[0, -0.045, 0.048]} rotation={[0.25, 0.15, 0]}>
        <ToonMesh geometry={geos.wallet} color="#78350F" outlineScale={1.06} />
      </group>
    );
  }
  if (prop === "uang") {
    return (
      <group position={[0, -0.045, 0.052]} rotation={[0.2, 0, 0.15]}>
        <ToonMesh geometry={geos.cash} color="#EC4899" outlineScale={1.07} />
      </group>
    );
  }
  if (prop === "kopi") {
    return (
      <group position={[0, -0.01, 0.042]} rotation={[0.1, 0, 0]}>
        <ToonMesh geometry={geos.cup} color="#FEF3C7" outlineScale={1.06} />
        <ToonMesh
          geometry={geos.cupHandle}
          color="#D97706"
          outlineScale={1.08}
          position={[0.068, 0.0, 0]}
          rotation={[0, 0, -Math.PI / 2]}
        />
        <ToonMesh geometry={geos.cupLid} color="#1F2937" outlineScale={1.05} position={[0, 0.088, 0]} />
      </group>
    );
  }
  return null;
};

/**
 * Toy-style 3D low-poly character with inverted-hull outline, deterministic breath cycle,
 * knee/hip sitting & standing poses, expressive brows/mouths, clean non-occluding cap,
 * flush eyes on facial curvature, and enlarged held props.
 */
export const Character3D: React.FC<Character3DProps> = ({
  frame,
  pose,
  expression = "normal",
  propInHand = "none",
  secondaryPropInHand = "none",
  position = [0, 0, 0],
  rotationY = 0,
  shirtColor,
  pantsColor = "#1F2937",
  skinColor = "#FDE0C6",
  hairColor = "#1C1917",
  capColor,
  scale = 0.85,
}) => {
  const g = useMemo(() => getCharGeos(), []);

  // Deterministic breathing (`Math.sin(frame / 8)`)
  const breath = Math.sin(frame / 8);
  const breathOffsetY = breath * 0.012;
  const headBob = breath * 0.018;

  const isSeated =
    pose === "duduk" || pose === "membungkuk" || pose === "bersandar" || pose === "menunduk";

  const pelvisLocalY = isSeated ? 0.56 : 0.68;

  let torsoPitch = 0;
  let headPitch = 0;
  if (pose === "membungkuk") {
    torsoPitch = 0.26;
    headPitch = 0.14;
  } else if (pose === "bersandar") {
    torsoPitch = -0.14;
    headPitch = -0.05;
  } else if (pose === "menunduk") {
    torsoPitch = 0.24;
    headPitch = 0.32;
  } else if (pose === "nunjuk") {
    torsoPitch = 0.08;
    headPitch = -0.03;
  }

  let rArmRot: [number, number, number] = [0.1, 0, 0.16];
  let rForearmRot: [number, number, number] = [-0.25, 0, 0];
  let lArmRot: [number, number, number] = [0.1, 0, -0.16];
  let lForearmRot: [number, number, number] = [-0.25, 0, 0];

  if (pose === "membungkuk") {
    rArmRot = [-0.95, -0.35, -0.12];
    rForearmRot = [-0.88, 0.18, -0.38];
    lArmRot = [-0.95, 0.35, 0.12];
    lForearmRot = [-0.88, -0.18, 0.38];
  } else if (pose === "nunjuk") {
    rArmRot = [-Math.PI * 0.48, -0.08, 0.08];
    rForearmRot = [-0.15, 0, 0];
    if (propInHand === "hp") {
      lArmRot = [-0.72, 0.12, -0.22];
      lForearmRot = [-0.92, 0, 0.34];
    }
  } else if (pose === "bersandar") {
    lArmRot = [-0.84, 0, -0.3];
    lForearmRot = [-0.86, 0, 0.1];
    rArmRot = [-1.06, 0.14, 0.34];
    rForearmRot = [-0.74, -0.1, -0.12];
  } else if (propInHand !== "none") {
    lArmRot = propInHand === "hp" ? [-1.02, 0.1, -0.26] : [-0.76, 0.08, -0.22];
    lForearmRot = propInHand === "hp" ? [-1.05, 0, 0.34] : [-0.88, 0, 0.28];
    if (secondaryPropInHand !== "none") {
      rArmRot = [-0.98, -0.1, 0.14];
      rForearmRot = [-0.55, 0, -0.12];
    } else if (propInHand === "hp") {
      rArmRot = [-0.96, -0.26, 0.14];
      rForearmRot = [-1.08 + Math.sin(frame * 0.35) * 0.08, 0.12, -0.38];
    }
  }

  // Sharper brows & mouth expression geometry parameters
  let browTilt = 0;
  let browLift = 0;
  if (expression === "melas" || expression === "sedih") {
    browTilt = 0.3;
    browLift = 0.018;
  } else if (expression === "marah") {
    browTilt = -0.38;
    browLift = -0.022;
  }

  const eyeScaleY = expression === "melas" ? 1.28 : expression === "sedih" ? 0.85 : 1;

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={[scale, scale, scale]}>
      {!isSeated && <FlatShadowDisc position={[0, 0.012, 0]} radius={0.38} opacity={0.22} />}

      <group position={[0, pelvisLocalY + breathOffsetY, 0]}>
        <ToonMesh geometry={g.hips} color={pantsColor} position={[0, 0, 0]} />

        {/* Left Leg */}
        <group position={[-0.105, -0.04, 0]} rotation={[isSeated ? -1.28 : 0, 0, -0.08]}>
          <ToonMesh geometry={g.thigh} color={pantsColor} position={[0, -0.14, 0]} />
          <group position={[0, -0.28, 0]} rotation={[isSeated ? 1.32 : 0, 0, 0]}>
            <ToonMesh geometry={g.calf} color={pantsColor} position={[0, -0.13, 0]} />
            <ToonMesh geometry={g.shoe} color="#F8FAFC" position={[0, -0.28, 0.04]} />
          </group>
        </group>

        {/* Right Leg */}
        <group position={[0.105, -0.04, 0]} rotation={[isSeated ? -1.28 : 0, 0, 0.08]}>
          <ToonMesh geometry={g.thigh} color={pantsColor} position={[0, -0.14, 0]} />
          <group position={[0, -0.28, 0]} rotation={[isSeated ? 1.32 : 0, 0, 0]}>
            <ToonMesh geometry={g.calf} color={pantsColor} position={[0, -0.13, 0]} />
            <ToonMesh geometry={g.shoe} color="#F8FAFC" position={[0, -0.28, 0.04]} />
          </group>
        </group>

        {/* Upper Torso Pivot */}
        <group position={[0, 0.08, 0]} rotation={[torsoPitch, 0, 0]}>
          <ToonMesh geometry={g.torso} color={shirtColor} position={[0, 0.22, 0]} />

          {/* Left Arm -> Forearm -> Palm -> propInHand */}
          <group position={[-0.22, 0.4, 0]} rotation={lArmRot}>
            <ToonMesh geometry={g.shoulder} color={shirtColor} />
            <ToonMesh geometry={g.upperArm} color={shirtColor} position={[0, -0.11, 0]} />
            <group position={[0, -0.22, 0]} rotation={lForearmRot}>
              <ToonMesh geometry={g.forearm} color={skinColor} position={[0, -0.11, 0]} />
              <group position={[0, -0.23, 0]}>
                <ToonMesh geometry={g.palm} color={skinColor} />
                <HandProp prop={propInHand} geos={g} />
              </group>
            </group>
          </group>

          {/* Right Arm -> Forearm -> Palm -> secondaryPropInHand */}
          <group position={[0.22, 0.4, 0]} rotation={rArmRot}>
            <ToonMesh geometry={g.shoulder} color={shirtColor} />
            <ToonMesh geometry={g.upperArm} color={shirtColor} position={[0, -0.11, 0]} />
            <group position={[0, -0.22, 0]} rotation={rForearmRot}>
              <ToonMesh geometry={g.forearm} color={skinColor} position={[0, -0.11, 0]} />
              <group position={[0, -0.23, 0]}>
                <ToonMesh geometry={g.palm} color={skinColor} />
                <HandProp prop={secondaryPropInHand} geos={g} />
              </group>
            </group>
          </group>

          {/* Neck + Head */}
          <group position={[0, 0.48, 0]} rotation={[headPitch + headBob, 0, 0]}>
            <ToonMesh geometry={g.neck} color={skinColor} position={[0, 0.04, 0]} />
            <group position={[0, 0.34, 0]}>
              <ToonMesh geometry={g.head} color={skinColor} />

              {/* Hair tilted slightly back (`rotation={[-0.18, 0, 0]}`) so forehead/eyes remain 100% open */}
              <group rotation={[-0.18, 0, 0]}>
                <ToonMesh
                  geometry={g.hairTop}
                  color={hairColor}
                  scale={1.02}
                  polygonOffset
                  polygonOffsetFactor={-1}
                  outlineScale={1.045}
                />
                <ToonMesh
                  geometry={g.hairBack}
                  color={hairColor}
                  scale={1.015}
                  polygonOffset
                  polygonOffsetFactor={-1}
                  outlineScale={1.04}
                />
              </group>

              {/* Baseball Cap perched neatly above brow */}
              {capColor && (
                <group position={[0, 0.035, -0.015]} rotation={[-0.14, 0, 0]}>
                  <ToonMesh
                    geometry={g.capCrown}
                    color={capColor}
                    scale={1.025}
                    polygonOffset
                    polygonOffsetFactor={-2}
                  />
                  <ToonMesh
                    geometry={g.capBrim}
                    color={capColor}
                    position={[0, 0.042, 0.27]}
                    rotation={[0.06, 0, 0]}
                    polygonOffset
                    polygonOffsetFactor={-2}
                  />
                </group>
              )}

              {/* Flush Eyes (Z-compressed onto curved face sphere so zero bulge from side view) */}
              <group position={[-0.105, -0.025, 0.282]} rotation={[0, -0.26, 0]} scale={[1, eyeScaleY, 0.56]}>
                <ToonMesh geometry={g.eyeWhite} color="#FFFFFF" outlineScale={1.07} />
                <ToonMesh geometry={g.pupil} color="#111111" outlineScale={1} position={[0, 0, 0.04]} />
              </group>
              <group position={[0.105, -0.025, 0.282]} rotation={[0, 0.26, 0]} scale={[1, eyeScaleY, 0.56]}>
                <ToonMesh geometry={g.eyeWhite} color="#FFFFFF" outlineScale={1.07} />
                <ToonMesh geometry={g.pupil} color="#111111" outlineScale={1} position={[0, 0, 0.04]} />
              </group>

              {/* Expressive Eyebrows */}
              <ToonMesh
                geometry={g.brow}
                color="#111111"
                outlineScale={1}
                position={[-0.112, 0.072 + browLift, 0.296]}
                rotation={[0, -0.22, browTilt]}
              />
              <ToonMesh
                geometry={g.brow}
                color="#111111"
                outlineScale={1}
                position={[0.112, 0.072 + browLift, 0.296]}
                rotation={[0, 0.22, -browTilt]}
              />

              {/* Mouth */}
              {expression === "sedih" || expression === "melas" ? (
                <ToonMesh
                  geometry={g.sadMouth}
                  color="#7F1D1D"
                  outlineScale={1}
                  position={[0, -0.155, 0.286]}
                />
              ) : (
                <ToonMesh
                  geometry={g.mouth}
                  color={expression === "marah" ? "#7F1D1D" : "#991B1B"}
                  outlineScale={1}
                  position={[0, -0.14, 0.29]}
                  scale={expression === "marah" ? [1.22, 1.55, 1] : [1, 1, 1]}
                />
              )}
            </group>
          </group>
        </group>
      </group>
    </group>
  );
};
