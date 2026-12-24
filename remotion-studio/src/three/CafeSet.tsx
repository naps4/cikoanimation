import React, { useMemo } from "react";
import * as THREE from "three";
import { SceneLocation } from "../data/episode2Timeline";
import { FlatShadowDisc, ToonMesh } from "./ToonMesh";

export interface CafeSetProps {
  location: SceneLocation;
  leftChairBack?: boolean;
  rightChairBack?: boolean;
}

function createSetGeos() {
  return {
    floor: new THREE.BoxGeometry(10, 0.16, 10),
    wallBack: new THREE.BoxGeometry(10, 5.4, 0.2),
    wallWainscot: new THREE.BoxGeometry(9.8, 1.5, 0.08),
    wallTrim: new THREE.BoxGeometry(9.8, 0.1, 0.12),
    wallSide: new THREE.BoxGeometry(0.2, 5.4, 10),
    tableTop: new THREE.CylinderGeometry(0.68, 0.68, 0.08, 22),
    tableLeg: new THREE.CylinderGeometry(0.06, 0.08, 0.72, 12),
    tableBase: new THREE.CylinderGeometry(0.4, 0.44, 0.06, 16),
    chairSeat: new THREE.BoxGeometry(0.46, 0.07, 0.46),
    chairLeg: new THREE.BoxGeometry(0.055, 0.42, 0.055),
    chairBack: new THREE.BoxGeometry(0.46, 0.44, 0.06),
    cup: new THREE.CylinderGeometry(0.056, 0.044, 0.115, 12),
    saucer: new THREE.CylinderGeometry(0.092, 0.082, 0.02, 12),
    sugarPot: new THREE.CylinderGeometry(0.07, 0.07, 0.12, 10),
    plantPot: new THREE.CylinderGeometry(0.22, 0.16, 0.36, 10),
    plantLeaf: new THREE.ConeGeometry(0.14, 0.44, 6),
    counterBar: new THREE.BoxGeometry(2.4, 0.96, 0.72),
    espresso: new THREE.BoxGeometry(0.48, 0.36, 0.34),
    lampCord: new THREE.CylinderGeometry(0.015, 0.015, 1.5, 6),
    lampShade: new THREE.ConeGeometry(0.32, 0.26, 14),
    lampBulb: new THREE.SphereGeometry(0.09, 10, 8),
    // Background low-poly cafe props
    winFrame: new THREE.BoxGeometry(1.5, 1.25, 0.12),
    winGlass: new THREE.BoxGeometry(1.3, 1.05, 0.04),
    winBarH: new THREE.BoxGeometry(1.32, 0.06, 0.08),
    winBarV: new THREE.BoxGeometry(0.06, 1.08, 0.08),
    menuBoard: new THREE.BoxGeometry(1.25, 0.95, 0.08),
    menuInner: new THREE.BoxGeometry(1.08, 0.78, 0.04),
    menuStripe: new THREE.BoxGeometry(0.75, 0.07, 0.03),
    shelfBoard: new THREE.BoxGeometry(1.15, 0.07, 0.26),
    // Minimal bedroom variant
    bedFrame: new THREE.BoxGeometry(2.3, 0.34, 1.5),
    mattress: new THREE.BoxGeometry(2.18, 0.2, 1.38),
    pillow: new THREE.BoxGeometry(0.42, 0.14, 0.62),
    headboard: new THREE.BoxGeometry(0.14, 0.85, 1.5),
  };
}

let cachedSetGeos: ReturnType<typeof createSetGeos> | null = null;
function getSetGeos() {
  if (!cachedSetGeos) cachedSetGeos = createSetGeos();
  return cachedSetGeos;
}

const LowPolyChair: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  seatColor: string;
  geos: ReturnType<typeof createSetGeos>;
}> = ({ position, rotationY = 0, seatColor, geos }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    <FlatShadowDisc position={[0, 0.012, 0]} radius={0.34} opacity={0.22} />
    <ToonMesh geometry={geos.chairSeat} color={seatColor} position={[0, 0.42, 0]} />
    <ToonMesh geometry={geos.chairBack} color={seatColor} position={[-0.2, 0.66, 0]} rotation={[0, Math.PI / 2, 0]} />
    <ToonMesh geometry={geos.chairLeg} color="#78350F" position={[-0.18, 0.21, -0.18]} />
    <ToonMesh geometry={geos.chairLeg} color="#78350F" position={[0.18, 0.21, -0.18]} />
    <ToonMesh geometry={geos.chairLeg} color="#78350F" position={[-0.18, 0.21, 0.18]} />
    <ToonMesh geometry={geos.chairLeg} color="#78350F" position={[0.18, 0.21, 0.18]} />
  </group>
);

/**
 * Lightweight 3D Cafe / Nongkrong / Kamar room set:
 * - Warm cream upper wall + wooden wainscoting trim + window + menu board + hanging pendant lamps
 * - Push-back chair logic prevents standing characters' legs from clipping chairs
 * - Tabletop populated with 2 coffee mugs & saucers
 */
export const CafeSet: React.FC<CafeSetProps> = ({
  location,
  leftChairBack = false,
  rightChairBack = false,
}) => {
  const g = useMemo(() => getSetGeos(), []);

  if (location === "kamar") {
    return (
      <group>
        <ToonMesh geometry={g.floor} color="#E2D3B9" outlineScale={1} position={[0, -0.08, 0]} />
        <ToonMesh geometry={g.wallBack} color="#E2E8F0" outlineScale={1} position={[0, 2.6, -2.6]} />
        <ToonMesh geometry={g.wallWainscot} color="#CBD5E1" outlineScale={1} position={[0, 0.75, -2.48]} />
        <ToonMesh geometry={g.wallSide} color="#CBD5E1" outlineScale={1} position={[-3.2, 2.6, 0]} />
        <ToonMesh geometry={g.wallSide} color="#CBD5E1" outlineScale={1} position={[3.2, 2.6, 0]} />

        {/* Low-poly box bed */}
        <group position={[-0.65, 0, -0.15]}>
          <FlatShadowDisc position={[0, 0.012, 0]} radius={1.25} opacity={0.22} />
          <ToonMesh geometry={g.bedFrame} color="#92400E" position={[0, 0.17, 0]} />
          <ToonMesh geometry={g.mattress} color="#F8FAFC" position={[0, 0.42, 0]} />
          <ToonMesh geometry={g.pillow} color="#FCA5A5" position={[-0.78, 0.56, 0]} />
          <ToonMesh geometry={g.headboard} color="#78350F" position={[-1.12, 0.43, 0]} />
        </group>
      </group>
    );
  }

  const isCafe = location === "kafe";
  const floorColor = isCafe ? "#F6D79E" : "#EFE0C2";
  const wallBackColor = isCafe ? "#FFF5E0" : "#FFF8EB";
  const wallSideColor = isCafe ? "#FDE6C4" : "#FDECC8";
  const wainscotColor = isCafe ? "#B45309" : "#D97706";
  const tableColor = isCafe ? "#F97316" : "#F59E0B";
  const chairColor = isCafe ? "#0D9488" : "#EA580C";
  const shadeColor = isCafe ? "#FACC15" : "#FB923C";

  const leftChairX = leftChairBack ? -1.42 : -0.9;
  const rightChairX = rightChairBack ? 1.42 : 0.9;

  return (
    <group>
      <ToonMesh geometry={g.floor} color={floorColor} outlineScale={1} position={[0, -0.08, 0]} />
      <ToonMesh geometry={g.wallBack} color={wallBackColor} outlineScale={1} position={[0, 2.6, -2.9]} />
      <ToonMesh geometry={g.wallSide} color={wallSideColor} outlineScale={1} position={[-3.6, 2.6, 0]} />
      <ToonMesh geometry={g.wallSide} color={wallSideColor} outlineScale={1} position={[3.6, 2.6, 0]} />

      {/* Warm wood wainscoting paneling along lower half of back wall */}
      <ToonMesh geometry={g.wallWainscot} color={wainscotColor} outlineScale={1} position={[0, 0.75, -2.76]} />
      <ToonMesh geometry={g.wallTrim} color="#78350F" outlineScale={1.01} position={[0, 1.52, -2.74]} />

      {/* Background Prop 1: Low-poly Cafe Window */}
      <group position={[-1.45, 2.38, -2.74]}>
        <ToonMesh geometry={g.winFrame} color="#92400E" />
        <ToonMesh
          geometry={g.winGlass}
          color={isCafe ? "#FEF08A" : "#BAE6FD"}
          emissive={isCafe ? "#FDE047" : "#7DD3FC"}
          emissiveIntensity={0.28}
          outlineScale={1}
          position={[0, 0, 0.05]}
        />
        <ToonMesh geometry={g.winBarH} color="#78350F" outlineScale={1} position={[0, 0, 0.06]} />
        <ToonMesh geometry={g.winBarV} color="#78350F" outlineScale={1} position={[0, 0, 0.06]} />
      </group>

      {/* Background Prop 2: Menu Board / Cafe Poster */}
      <group position={[1.45, 2.42, -2.74]}>
        <ToonMesh geometry={g.menuBoard} color="#92400E" />
        <ToonMesh geometry={g.menuInner} color="#1E293B" outlineScale={1} position={[0, 0, 0.03]} />
        <ToonMesh geometry={g.menuStripe} color="#FDE047" outlineScale={1} position={[0, 0.2, 0.055]} />
        <ToonMesh geometry={g.menuStripe} color="#F8FAFC" outlineScale={1} position={[0, 0.02, 0.055]} scale={[0.9, 0.85, 1]} />
        <ToonMesh geometry={g.menuStripe} color="#F472B6" outlineScale={1} position={[0, -0.16, 0.055]} scale={[0.7, 0.85, 1]} />
      </group>

      {/* Background Prop 3: Wall Shelf + Small Mugs */}
      <group position={[0.05, 1.98, -2.68]}>
        <ToonMesh geometry={g.shelfBoard} color="#78350F" />
        <ToonMesh geometry={g.cup} color="#FEF3C7" position={[-0.28, 0.1, 0]} />
        <ToonMesh geometry={g.cup} color="#FCA5A5" position={[0.22, 0.1, 0]} />
      </group>

      {/* Background Prop 4: Two Hanging Pendant Lamps */}
      {[-0.95, 1.05].map((lx, idx) => (
        <group key={idx} position={[lx, 2.7, -0.75]}>
          <ToonMesh geometry={g.lampCord} color="#1E293B" outlineScale={1} position={[0, 0.75, 0]} />
          <ToonMesh geometry={g.lampShade} color={shadeColor} />
          <ToonMesh
            geometry={g.lampBulb}
            color="#FEF08A"
            emissive="#FDE047"
            emissiveIntensity={0.8}
            outlineScale={1}
            position={[0, -0.12, 0]}
          />
        </group>
      ))}

      {/* Central Table with Coffee Mugs & Saucers */}
      <group position={isCafe ? [0.75, 0, -0.05] : [0, 0, 0]}>
        <FlatShadowDisc position={[0, 0.012, 0]} radius={0.55} opacity={0.22} />
        <ToonMesh geometry={g.tableBase} color="#334155" position={[0, 0.03, 0]} />
        <ToonMesh geometry={g.tableLeg} color="#334155" position={[0, 0.39, 0]} />
        <ToonMesh geometry={g.tableTop} color={tableColor} position={[0, 0.76, 0]} />

        {/* Table Coffee Cups & Sugar Pot */}
        <ToonMesh geometry={g.saucer} color="#FFFFFF" position={[-0.22, 0.81, 0.12]} />
        <ToonMesh geometry={g.cup} color="#FFFBEB" position={[-0.22, 0.87, 0.12]} />
        <ToonMesh geometry={g.saucer} color="#FFFFFF" position={[0.22, 0.81, -0.08]} />
        <ToonMesh geometry={g.cup} color="#BAE6FD" position={[0.22, 0.87, -0.08]} />
        <ToonMesh geometry={g.sugarPot} color="#FCA5A5" position={[0.02, 0.86, -0.22]} />
      </group>

      {!isCafe ? (
        <>
          <LowPolyChair position={[leftChairX, 0, -0.06]} rotationY={-0.18} seatColor={chairColor} geos={g} />
          <LowPolyChair position={[rightChairX, 0, -0.06]} rotationY={Math.PI + 0.18} seatColor={chairColor} geos={g} />
        </>
      ) : (
        <>
          <LowPolyChair position={[0.05, 0, -0.05]} rotationY={-Math.PI / 2 - 0.18} seatColor={chairColor} geos={g} />
          <ToonMesh geometry={g.counterBar} color="#78350F" position={[-1.45, 0.48, -1.75]} />
          <ToonMesh geometry={g.espresso} color="#CBD5E1" position={[-1.35, 1.14, -1.75]} />
        </>
      )}

      {/* Decorative low-poly plant */}
      <group position={[2.05, 0, -1.65]}>
        <FlatShadowDisc position={[0, 0.012, 0]} radius={0.28} opacity={0.22} />
        <ToonMesh geometry={g.plantPot} color="#D97706" position={[0, 0.18, 0]} />
        <ToonMesh geometry={g.plantLeaf} color="#16A34A" position={[0, 0.56, 0]} />
      </group>
    </group>
  );
};
