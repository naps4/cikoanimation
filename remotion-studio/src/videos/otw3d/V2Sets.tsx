import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { getSkyMat } from "./IndonesianScene";
import { NOINK } from "./post/ink";
import { LOOK } from "./post/lights";
import { untone } from "./post/shade";
import {
  getBasicMat,
  getBoxGeo,
  getConeGeo,
  getCylGeo,
  getIcoGeo,
  getPlaneGeo,
  getSphereGeo,
  getToonMat,
  InstanceTransform,
  populateInstancedMesh,
} from "./shared3d";

export type LocationId =
  | "teras"
  | "pie"
  | "bathroom"
  | "bedroom"
  | "road"
  | "phone9"
  | "sofa"
  | "wardrobe";

const CLOUD_PUFFS: InstanceTransform[] = [
  [-14, 19, -45, 1.3],
  [8, 22, -52, 1.6],
  [24, 17, -40, 1.1],
  [38, 20, -48, 1.4],
].flatMap(([cx, cy, cz, cs]) => [
  { pos: [cx, cy, cz] as [number, number, number], scale: cs },
  { pos: [cx - 1.9 * cs, cy - 0.4 * cs, cz + 0.2 * cs] as [number, number, number], scale: 0.68 * cs },
  { pos: [cx + 1.9 * cs, cy - 0.3 * cs, cz - 0.1 * cs] as [number, number, number], scale: 0.73 * cs },
]);

/** Shared sky dome and puffy low-poly clouds (layers NOINK). */
export const V2SkyAndClouds: React.FC = React.memo(() => {
  const skyGeo = useMemo(() => getSphereGeo(420, 20, 14), []);
  const skyMat = useMemo(() => getSkyMat(), []);
  const cloudGeo = useMemo(() => getIcoGeo(2.2, 1), []);
  const cloudMat = useMemo(() => getBasicMat(untone(LOOK.day.cloud.lit), false, "v2cloud"), []);
  const cloudRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    populateInstancedMesh(cloudRef.current, CLOUD_PUFFS);
    if (cloudRef.current) cloudRef.current.layers.set(NOINK);
  }, []);

  const setNoInk = (o: THREE.Object3D | null) => {
    if (o) o.layers.set(NOINK);
  };

  return (
    <group>
      <mesh ref={setNoInk} geometry={skyGeo} material={skyMat} />
      <instancedMesh ref={cloudRef} args={[cloudGeo, cloudMat, CLOUD_PUFFS.length]} />
    </group>
  );
});
V2SkyAndClouds.displayName = "V2SkyAndClouds";

// ---------------- 1. TERAS RUMAH INDONESIA (Scene 1) ----------------
const TERAS_TILES: InstanceTransform[] = Array.from({ length: 8 }, (_, ix) =>
  Array.from({ length: 4 }, (_, iz) => ({
    pos: [-1.8 + ix * 0.64, 0.195, -0.9 + iz * 0.64] as [number, number, number],
  }))
).flat();

const TERALIS_V: InstanceTransform[] = [-0.3, 0, 0.3].map((dx) => ({ pos: [2.05 + dx, 1.65, -1.26] }));
const TERALIS_H: InstanceTransform[] = [-0.25, 0.25].map((dy) => ({ pos: [2.05, 1.65 + dy, -1.26] }));
const SANDALS: InstanceTransform[] = [
  { pos: [0.3, 0.225, -0.9], rot: [0, 0.1, 0] },
  { pos: [0.5, 0.225, -0.88], rot: [0, -0.08, 0] },
];
const POTS: InstanceTransform[] = [
  { pos: [-2.1, 0.37, 0.9], scale: 1.0 },
  { pos: [2.8, 0.37, 0.9], scale: 1.05 },
  { pos: [2.4, 0.33, 1.25], scale: 0.85 },
];
const POT_LEAVES: InstanceTransform[] = [
  { pos: [-2.1, 0.7, 0.9], scale: 1.0 },
  { pos: [2.8, 0.72, 0.9], scale: 1.05 },
  { pos: [2.4, 0.62, 1.25], scale: 0.85 },
];
const TERAS_ROAD_DASHES: InstanceTransform[] = [-12, -8, -4, 0, 4, 8, 12].map((rx) => ({
  pos: [rx, 0.035, 5.2],
}));

export const TerasSetV2: React.FC<{ visible: boolean }> = React.memo(({ visible }) => {
  const mats = useMemo(
    () => ({
      grass: getToonMat("#65A84E", "v2grass"),
      asphalt: getToonMat("#3D424B", "v2asphalt"),
      roadLine: getToonMat("#F2EFE6", "v2rline"),
      paving: getToonMat("#C5BEB0", "v2paving"),
      curb: getToonMat("#9E988E", "v2curb"),
      wallCream: getToonMat("#F3E8D2", "v2wallCream"),
      wallTrim: getToonMat("#6D7F6B", "v2wallTrim"),
      wallRoom: getToonMat("#E3EEF5", "v2wallRoom"),
      terracotta: getToonMat("#C85C3A", "v2roof"),
      ridge: getToonMat("#9F4124", "v2ridge"),
      terasTile: getToonMat("#E8DDD0", "v2tile"),
      terasGrout: getToonMat("#B4A592", "v2grout"),
      terasBorder: getToonMat("#8E6E54", "v2border"),
      woodDark: getToonMat("#6E472B", "v2wDark"),
      woodLight: getToonMat("#A87349", "v2wLight"),
      chair: getToonMat("#2F9B8C", "v2chair"),
      tea: getToonMat("#D9822B", "v2tea"),
      fence: getToonMat("#2C323B", "v2fence"),
      sandalBlue: getToonMat("#2563EB", "v2sBlue"),
      sandalStrap: getToonMat("#FFFFFF", "v2sStrap"),
      pot: getToonMat("#B95B3B", "v2pot"),
      leaf: getToonMat("#539C44", "v2leaf"),
      leafLight: getToonMat("#72B853", "v2leafL"),
      trunk: getToonMat("#7A5236", "v2trunk"),
      pole: getToonMat("#69707B", "v2pole"),
    }),
    []
  );

  const geos = useMemo(
    () => ({
      ground: getBoxGeo(80, 0.1, 80),
      asphalt: getBoxGeo(60, 0.04, 4.0),
      roadDash: getBoxGeo(2.0, 0.01, 0.14),
      curb: getBoxGeo(60, 0.08, 0.22),
      paving: getBoxGeo(60, 0.07, 1.8),
      foundation: getBoxGeo(6.4, 0.16, 4.6),
      terasFloor: getBoxGeo(5.4, 0.04, 2.7),
      tile: getBoxGeo(0.58, 0.015, 0.58),
      mainWall: getBoxGeo(6.0, 3.2, 0.24),
      wainscot: getBoxGeo(6.02, 0.72, 0.04),
      pillarBase: getBoxGeo(0.38, 0.7, 0.38),
      pillarShaft: getBoxGeo(0.28, 2.2, 0.28),
      terasRoof: getBoxGeo(6.4, 0.14, 3.0),
      mainRoof: getBoxGeo(6.8, 0.2, 3.4),
      door: getBoxGeo(0.98, 2.1, 0.06),
      doorSide: getBoxGeo(0.08, 2.16, 0.08),
      doorTop: getBoxGeo(1.14, 0.1, 0.08),
      doormat: getBoxGeo(0.78, 0.03, 0.42),
      sandalSole: getBoxGeo(0.11, 0.025, 0.24),
      sandalStrap: getBoxGeo(0.11, 0.03, 0.04),
      winFrame: getBoxGeo(1.15, 1.15, 0.06),
      winPane: getBoxGeo(0.96, 0.96, 0.04),
      winSill: getBoxGeo(1.26, 0.07, 0.16),
      teralisV: getBoxGeo(0.03, 0.96, 0.03),
      teralisH: getBoxGeo(0.96, 0.03, 0.03),
      tableTop: getCylGeo(0.38, 0.38, 0.05, 10),
      tableLeg: getCylGeo(0.06, 0.12, 0.44, 8),
      glass: getCylGeo(0.06, 0.05, 0.14, 8),
      chairSeat: getBoxGeo(0.45, 0.06, 0.45),
      chairBack: getBoxGeo(0.45, 0.5, 0.06),
      pot: getCylGeo(0.2, 0.14, 0.36, 8),
      potLeaf: getIcoGeo(0.28, 1),
      trunk: getCylGeo(0.16, 0.24, 2.2, 7),
      canopy: getIcoGeo(1.15, 1),
      pole: getCylGeo(0.1, 0.13, 6.4, 8),
    }),
    []
  );

  const tilesRef = useRef<THREE.InstancedMesh>(null);
  const tvRef = useRef<THREE.InstancedMesh>(null);
  const thRef = useRef<THREE.InstancedMesh>(null);
  const sSoleRef = useRef<THREE.InstancedMesh>(null);
  const sStrapRef = useRef<THREE.InstancedMesh>(null);
  const potRef = useRef<THREE.InstancedMesh>(null);
  const potLRef = useRef<THREE.InstancedMesh>(null);
  const dashRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    populateInstancedMesh(tilesRef.current, TERAS_TILES);
    populateInstancedMesh(tvRef.current, TERALIS_V);
    populateInstancedMesh(thRef.current, TERALIS_H);
    populateInstancedMesh(sSoleRef.current, SANDALS);
    populateInstancedMesh(
      sStrapRef.current,
      SANDALS.map((s) => ({ pos: [s.pos[0], s.pos[1] + 0.02, s.pos[2] + 0.02], rot: s.rot }))
    );
    populateInstancedMesh(potRef.current, POTS);
    populateInstancedMesh(potLRef.current, POT_LEAVES);
    populateInstancedMesh(dashRef.current, TERAS_ROAD_DASHES);
  }, []);

  return (
    <group visible={visible}>
      <mesh geometry={geos.ground} material={mats.grass} receiveShadow position={[0, -0.05, 0]} />
      <mesh geometry={geos.asphalt} material={mats.asphalt} receiveShadow position={[0, 0.01, 5.2]} />
      <instancedMesh ref={dashRef} args={[geos.roadDash, mats.roadLine, TERAS_ROAD_DASHES.length]} receiveShadow />
      <mesh geometry={geos.curb} material={mats.curb} receiveShadow position={[0, 0.04, 3.1]} />
      <mesh geometry={geos.paving} material={mats.paving} receiveShadow position={[0, 0.04, 2.1]} />

      {/* Solid Front House + Keramik Teras (zero side room leakage) */}
      <mesh geometry={geos.foundation} material={mats.terasBorder} receiveShadow position={[0.45, 0.08, -0.8]} />
      <mesh geometry={geos.terasFloor} material={mats.terasGrout} receiveShadow position={[0.45, 0.17, 0.0]} />
      <instancedMesh ref={tilesRef} args={[geos.tile, mats.terasTile, TERAS_TILES.length]} receiveShadow />

      <mesh geometry={geos.mainWall} material={mats.wallCream} castShadow receiveShadow position={[0.45, 1.75, -1.45]} />
      <mesh geometry={geos.wainscot} material={mats.wallTrim} receiveShadow position={[0.45, 0.52, -1.32]} />

      {/* Pillars */}
      <mesh geometry={geos.pillarBase} material={mats.curb} castShadow position={[-1.95, 0.53, 1.05]} />
      <mesh geometry={geos.pillarShaft} material={mats.wallCream} castShadow position={[-1.95, 1.93, 1.05]} />
      <mesh geometry={geos.pillarBase} material={mats.curb} castShadow position={[2.85, 0.53, 1.05]} />
      <mesh geometry={geos.pillarShaft} material={mats.wallCream} castShadow position={[2.85, 1.93, 1.05]} />

      {/* Roofs */}
      <mesh geometry={geos.terasRoof} material={mats.terracotta} castShadow position={[0.45, 3.05, 0.1]} rotation={[0.2, 0, 0]} />
      <mesh geometry={geos.mainRoof} material={mats.ridge} castShadow position={[0.45, 3.85, -1.8]} rotation={[0.38, 0, 0]} />

      {/* Door, Keset, Sandal Jepit */}
      <mesh geometry={geos.door} material={mats.woodDark} castShadow position={[0.4, 1.24, -1.31]} />
      <mesh geometry={geos.doorSide} material={mats.woodLight} castShadow position={[-0.12, 1.24, -1.3]} />
      <mesh geometry={geos.doorSide} material={mats.woodLight} castShadow position={[0.92, 1.24, -1.3]} />
      <mesh geometry={geos.doorTop} material={mats.woodLight} castShadow position={[0.4, 2.33, -1.3]} />
      <mesh geometry={geos.doormat} material={mats.pot} receiveShadow position={[0.4, 0.2, -0.9]} />
      <instancedMesh ref={sSoleRef} args={[geos.sandalSole, mats.sandalBlue, SANDALS.length]} castShadow />
      <instancedMesh ref={sStrapRef} args={[geos.sandalStrap, mats.sandalStrap, SANDALS.length]} />

      {/* Window + Teralis */}
      <mesh geometry={geos.winFrame} material={mats.woodDark} castShadow position={[2.05, 1.65, -1.31]} />
      <mesh geometry={geos.winPane} material={mats.wallRoom} position={[2.05, 1.65, -1.29]} />
      <mesh geometry={geos.winSill} material={mats.woodLight} castShadow position={[2.05, 1.05, -1.28]} />
      <instancedMesh ref={tvRef} args={[geos.teralisV, mats.fence, TERALIS_V.length]} />
      <instancedMesh ref={thRef} args={[geos.teralisH, mats.fence, TERALIS_H.length]} />

      {/* Kursi & Meja Teras */}
      <group position={[-1.05, 0.19, -0.35]}>
        <mesh geometry={geos.tableTop} material={mats.woodLight} castShadow position={[0, 0.45, 0]} />
        <mesh geometry={geos.tableLeg} material={mats.woodDark} castShadow position={[0, 0.22, 0]} />
        <mesh geometry={geos.glass} material={mats.tea} castShadow position={[0.08, 0.54, 0.05]} />
        <group position={[-0.65, 0, 0.15]} rotation={[0, 0.45, 0]}>
          <mesh geometry={geos.chairSeat} material={mats.chair} castShadow position={[0, 0.36, 0]} />
          <mesh geometry={geos.chairBack} material={mats.chair} castShadow position={[0, 0.62, -0.2]} />
        </group>
      </group>

      {/* Pots, Tree, Pole */}
      <instancedMesh ref={potRef} args={[geos.pot, mats.pot, POTS.length]} castShadow />
      <instancedMesh ref={potLRef} args={[geos.potLeaf, mats.leafLight, POT_LEAVES.length]} castShadow />
      <group position={[4.1, 0, 0.6]}>
        <mesh geometry={geos.trunk} material={mats.trunk} castShadow position={[0, 1.1, 0]} />
        <mesh geometry={geos.canopy} material={mats.leaf} castShadow position={[0, 2.5, 0]} />
      </group>
      <mesh geometry={geos.pole} material={mats.pole} castShadow position={[-4.2, 3.2, 1.8]} />
    </group>
  );
});
TerasSetV2.displayName = "TerasSetV2";

// ---------------- 2. CLEAN PIE STAGE (Scenes 2, 4a, 7a) ----------------
export const PieStageSetV2: React.FC<{ visible: boolean }> = React.memo(({ visible }) => {
  const floorGeo = useMemo(() => getBoxGeo(40, 0.1, 40), []);
  const floorMat = useMemo(() => getToonMat("#DCE7F3", "v2pieFloor"), []);
  const podiumGeo = useMemo(() => getCylGeo(2.8, 3.1, 0.18, 24), []);
  const podiumMat = useMemo(() => getToonMat("#F8FAFC", "v2piePodium"), []);
  const rimGeo = useMemo(() => getCylGeo(2.95, 2.95, 0.08, 24), []);
  const rimMat = useMemo(() => getToonMat("#93C5FD", "v2pieRim"), []);

  return (
    <group visible={visible}>
      <mesh geometry={floorGeo} material={floorMat} receiveShadow position={[0, -0.05, 0]} />
      <mesh geometry={podiumGeo} material={podiumMat} receiveShadow position={[0.3, 0.05, 0.5]} />
      <mesh geometry={rimGeo} material={rimMat} position={[0.3, 0.02, 0.5]} />
    </group>
  );
});
PieStageSetV2.displayName = "PieStageSetV2";

// ---------------- 3. BEDROOM WITH REAL WINDOW (Scenes 4b, 5, 6) ----------------
export const BedroomSetV2: React.FC<{
  visible: boolean;
  clockHandRef?: React.RefObject<THREE.Mesh | null>;
}> = React.memo(({ visible, clockHandRef }) => {
  const geos = useMemo(
    () => ({
      floor: getBoxGeo(5.6, 0.18, 5.2),
      rug: getBoxGeo(2.8, 0.02, 2.0),
      leftWall: getBoxGeo(0.24, 3.4, 5.2),
      rightWall: getBoxGeo(0.24, 3.4, 5.2),
      backBot: getBoxGeo(5.6, 1.05, 0.24),
      backTop: getBoxGeo(5.6, 0.9, 0.24),
      backLeft: getBoxGeo(2.8, 1.45, 0.24),
      backRight: getBoxGeo(1.1, 1.45, 0.24),
      winFrame: getBoxGeo(1.75, 1.48, 0.08),
      winBarV: getBoxGeo(0.035, 1.42, 0.05),
      winBarH: getBoxGeo(1.7, 0.035, 0.05),
      bedBase: getBoxGeo(1.9, 0.36, 2.4),
      bedMattress: getBoxGeo(1.82, 0.24, 2.28),
      blanket: getBoxGeo(1.84, 0.12, 1.35),
      pillow: getBoxGeo(0.84, 0.16, 0.46),
      nightstand: getBoxGeo(0.6, 0.64, 0.6),
      alarm: getCylGeo(0.12, 0.12, 0.08, 12),
      clockFace: getCylGeo(0.26, 0.26, 0.06, 14),
      clockHand: getBoxGeo(0.025, 0.16, 0.02),
    }),
    []
  );
  const mats = useMemo(
    () => ({
      floor: getToonMat("#E8DDD0", "v2bedFloor"),
      rug: getToonMat("#93C5FD", "v2bedRug"),
      wall: getToonMat("#E3EEF5", "v2bedWall"),
      woodDark: getToonMat("#6E472B", "v2bWDark"),
      woodLight: getToonMat("#A87349", "v2bWLight"),
      bedSheet: getToonMat("#4B8AC9", "v2sheet"),
      blanket: getToonMat("#E87461", "v2blanket"),
      pillow: getToonMat("#FAF8F2", "v2pillow"),
      alarm: getToonMat("#D93829", "v2alarm"),
      fence: getToonMat("#2C323B", "v2clockH"),
    }),
    []
  );

  return (
    <group visible={visible}>
      {/* Floor (top y = 0.18) & Rug (top y = 0.195) */}
      <mesh geometry={geos.floor} material={mats.floor} receiveShadow position={[0, 0.09, 0]} />
      <mesh geometry={geos.rug} material={mats.rug} receiveShadow position={[0, 0.185, 1.05]} />

      {/* Side Walls & Back Wall with Open Window [x: 0.05..1.75, y: 1.05..2.50] */}
      <mesh geometry={geos.leftWall} material={mats.wall} receiveShadow position={[-2.68, 1.7, 0]} />
      <mesh geometry={geos.rightWall} material={mats.wall} receiveShadow position={[2.68, 1.7, 0]} />
      <mesh geometry={geos.backBot} material={mats.wall} receiveShadow position={[0, 0.525, -2.45]} />
      <mesh geometry={geos.backTop} material={mats.wall} receiveShadow position={[0, 2.95, -2.45]} />
      <mesh geometry={geos.backLeft} material={mats.wall} receiveShadow position={[-1.4, 1.775, -2.45]} />
      <mesh geometry={geos.backRight} material={mats.wall} receiveShadow position={[2.25, 1.775, -2.45]} />

      {/* Window Frame & Teralis (lets Sky Dome show Day -> Golden Sunset!) */}
      <group position={[0.85, 1.775, -2.45]}>
        <mesh geometry={geos.winBarH} material={mats.woodDark} position={[0, 0.72, 0]} />
        <mesh geometry={geos.winBarH} material={mats.woodDark} position={[0, -0.72, 0]} />
        <mesh geometry={geos.winBarV} material={mats.woodDark} position={[-0.85, 0, 0]} />
        <mesh geometry={geos.winBarV} material={mats.woodDark} position={[0.85, 0, 0]} />
        <mesh geometry={geos.winBarV} material={mats.fence} position={[-0.28, 0, 0]} />
        <mesh geometry={geos.winBarV} material={mats.fence} position={[0.28, 0, 0]} />
      </group>

      {/* Bed at [-0.55, 0.18, -1.05] -> mattress top = 0.78, blanket top = 0.81, front edge z = +0.15 */}
      <group position={[-0.55, 0.18, -1.05]}>
        <mesh geometry={geos.bedBase} material={mats.woodDark} castShadow receiveShadow position={[0, 0.18, 0]} />
        <mesh geometry={geos.bedMattress} material={mats.bedSheet} castShadow receiveShadow position={[0, 0.48, 0]} />
        <mesh geometry={geos.blanket} material={mats.blanket} castShadow receiveShadow position={[0, 0.57, 0.4]} />
        <mesh geometry={geos.pillow} material={mats.pillow} castShadow position={[0, 0.64, -0.82]} rotation={[0.06, 0, 0]} />
      </group>

      {/* Nightstand & Alarm Clock */}
      <group position={[1.05, 0.18, -1.7]}>
        <mesh geometry={geos.nightstand} material={mats.woodLight} castShadow position={[0, 0.32, 0]} />
        <mesh geometry={geos.alarm} material={mats.alarm} castShadow position={[0, 0.72, 0]} />
      </group>

      {/* Wall Clock (high left wall, clear of head) */}
      <group position={[-1.4, 2.35, -2.3]}>
        <mesh geometry={geos.clockFace} material={mats.pillow} castShadow rotation={[Math.PI / 2, 0, 0]} />
        <mesh ref={clockHandRef} geometry={geos.clockHand} material={mats.fence} position={[0, 0.06, 0.04]} />
      </group>
    </group>
  );
});
BedroomSetV2.displayName = "BedroomSetV2";

// ---------------- 4. JALAN RAYA SET (Scene 7b & 8 — USER POINT 5) ----------------
const HW_DASHES: InstanceTransform[] = Array.from({ length: 18 }, (_, i) => ({
  pos: [-16 + i * 4.0, 0.036, 0.3] as [number, number, number],
}));
const HW_HOUSE_BODIES: InstanceTransform[] = Array.from({ length: 7 }, (_, i) => ({
  pos: [-10 + i * 9.5, 1.6, -7.8] as [number, number, number],
}));
const HW_HOUSE_ROOFS: InstanceTransform[] = Array.from({ length: 7 }, (_, i) => ({
  pos: [-10 + i * 9.5, 3.85, -7.8] as [number, number, number],
  rot: [0, Math.PI / 4, 0] as [number, number, number],
}));
const HW_TREES_TRUNK: InstanceTransform[] = Array.from({ length: 6 }, (_, i) => ({
  pos: [-5.5 + i * 9.5, 1.1, -5.1] as [number, number, number],
}));
const HW_TREES_TOP: InstanceTransform[] = Array.from({ length: 6 }, (_, i) => ({
  pos: [-5.5 + i * 9.5, 2.5, -5.1] as [number, number, number],
}));
const HW_POLES: InstanceTransform[] = Array.from({ length: 6 }, (_, i) => ({
  pos: [-8 + i * 11, 3.1, -3.55] as [number, number, number],
}));

export const RoadHighwaySetV2: React.FC<{ visible: boolean }> = React.memo(({ visible }) => {
  const mats = useMemo(
    () => ({
      grass: getToonMat("#65A84E", "hwGrass"),
      asphalt: getToonMat("#374151", "hwAsphalt"),
      line: getToonMat("#F8FAFC", "hwLine"),
      curb: getToonMat("#CBD5E1", "hwCurb"),
      sidewalk: getToonMat("#D6D3D1", "hwWalk"),
      house: getToonMat("#F3E8D2", "hwHouse"),
      roof: getToonMat("#C85C3A", "hwRoof"),
      trunk: getToonMat("#7A5236", "hwTrunk"),
      leaf: getToonMat("#539C44", "hwLeaf"),
      pole: getToonMat("#64748B", "hwPole"),
    }),
    []
  );

  const geos = useMemo(
    () => ({
      grass: getBoxGeo(110, 0.1, 45),
      asphalt: getBoxGeo(95, 0.04, 6.2),
      dash: getBoxGeo(2.1, 0.012, 0.16),
      edgeLine: getBoxGeo(95, 0.012, 0.12),
      curb: getBoxGeo(95, 0.12, 0.24),
      sidewalk: getBoxGeo(95, 0.1, 2.0),
      hBody: getBoxGeo(5.8, 3.2, 4.4),
      hRoof: getConeGeo(4.4, 1.6, 4),
      trunk: getCylGeo(0.16, 0.22, 2.2, 7),
      canopy: getIcoGeo(1.1, 1),
      pole: getCylGeo(0.09, 0.12, 6.2, 8),
    }),
    []
  );

  const dashRef = useRef<THREE.InstancedMesh>(null);
  const hBodyRef = useRef<THREE.InstancedMesh>(null);
  const hRoofRef = useRef<THREE.InstancedMesh>(null);
  const tTrunkRef = useRef<THREE.InstancedMesh>(null);
  const tTopRef = useRef<THREE.InstancedMesh>(null);
  const poleRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    populateInstancedMesh(dashRef.current, HW_DASHES);
    populateInstancedMesh(hBodyRef.current, HW_HOUSE_BODIES);
    populateInstancedMesh(hRoofRef.current, HW_HOUSE_ROOFS);
    populateInstancedMesh(tTrunkRef.current, HW_TREES_TRUNK);
    populateInstancedMesh(tTopRef.current, HW_TREES_TOP);
    populateInstancedMesh(poleRef.current, HW_POLES);
  }, []);

  return (
    <group visible={visible}>
      {/* Ground */}
      <mesh geometry={geos.grass} material={mats.grass} receiveShadow position={[18, -0.05, -6]} />

      {/* 2-Lane Asphalt Highway (top y = 0.03) */}
      <mesh geometry={geos.asphalt} material={mats.asphalt} receiveShadow position={[18, 0.01, 0.3]} />
      <instancedMesh ref={dashRef} args={[geos.dash, mats.line, HW_DASHES.length]} receiveShadow />
      <mesh geometry={geos.edgeLine} material={mats.line} receiveShadow position={[18, 0.035, -2.55]} />
      <mesh geometry={geos.edgeLine} material={mats.line} receiveShadow position={[18, 0.035, 3.15]} />

      {/* Trotoar (Curb + Sidewalk) on far side & near border */}
      <mesh geometry={geos.curb} material={mats.curb} receiveShadow position={[18, 0.06, -2.92]} />
      <mesh geometry={geos.sidewalk} material={mats.sidewalk} receiveShadow position={[18, 0.05, -4.0]} />
      <mesh geometry={geos.curb} material={mats.curb} receiveShadow position={[18, 0.06, 3.52]} />
      <mesh geometry={geos.sidewalk} material={mats.sidewalk} receiveShadow position={[18, 0.05, 4.6]} />

      {/* Background Indonesian Houses, Trees & Street Poles behind far Trotoar */}
      <instancedMesh ref={hBodyRef} args={[geos.hBody, mats.house, HW_HOUSE_BODIES.length]} castShadow receiveShadow />
      <instancedMesh ref={hRoofRef} args={[geos.hRoof, mats.roof, HW_HOUSE_ROOFS.length]} castShadow />
      <instancedMesh ref={tTrunkRef} args={[geos.trunk, mats.trunk, HW_TREES_TRUNK.length]} castShadow />
      <instancedMesh ref={tTopRef} args={[geos.canopy, mats.leaf, HW_TREES_TOP.length]} castShadow />
      <instancedMesh ref={poleRef} args={[geos.pole, mats.pole, HW_POLES.length]} castShadow />
    </group>
  );
});
RoadHighwaySetV2.displayName = "RoadHighwaySetV2";

// ---------------- 5. HERO SCOOTER V2 + FLOATING MUSEUM FRAME (Zero Ground Slab Clip!) ----------------
export const HeroScooterV2: React.FC<{
  scooterRef: React.RefObject<THREE.Group | null>;
  frontWheelRef: React.RefObject<THREE.Group | null>;
  rearWheelRef: React.RefObject<THREE.Group | null>;
}> = React.memo(({ scooterRef, frontWheelRef, rearWheelRef }) => {
  const geos = useMemo(
    () => ({
      tire: getCylGeo(0.24, 0.24, 0.14, 14),
      rim: getCylGeo(0.13, 0.13, 0.15, 10),
      deck: getBoxGeo(0.92, 0.12, 0.34),
      rear: getBoxGeo(0.68, 0.32, 0.34),
      seat: getBoxGeo(0.66, 0.12, 0.3),
      shield: getBoxGeo(0.24, 0.64, 0.32),
      visor: getBoxGeo(0.06, 0.2, 0.26),
      lamp: getCylGeo(0.09, 0.09, 0.06, 10),
      tail: getBoxGeo(0.05, 0.12, 0.2),
      exhaust: getCylGeo(0.05, 0.04, 0.62, 8),
      bar: getBoxGeo(0.14, 0.1, 0.56),
      grip: getCylGeo(0.032, 0.032, 0.16, 8),
      stalk: getCylGeo(0.015, 0.015, 0.2, 6),
      mirror: getCylGeo(0.07, 0.07, 0.03, 10),
    }),
    []
  );
  const mats = useMemo(
    () => ({
      black: getToonMat("#1F2329", "v2scBlack"),
      red: getToonMat("#D93829", "v2scRed"),
      silver: getToonMat("#CBD5E1", "v2scSilver"),
      lamp: getBasicMat("#FFF6C4", true, "v2scLamp"),
      tail: getBasicMat("#EF4444", true, "v2scTail"),
    }),
    []
  );

  return (
    <group ref={scooterRef} visible={false}>
      <group ref={rearWheelRef} position={[-0.56, 0.24, 0]}>
        <mesh geometry={geos.tire} material={mats.black} castShadow rotation={[Math.PI / 2, 0, 0]} />
        <mesh geometry={geos.rim} material={mats.silver} rotation={[Math.PI / 2, 0, 0]} />
      </group>
      <group ref={frontWheelRef} position={[0.6, 0.24, 0]}>
        <mesh geometry={geos.tire} material={mats.black} castShadow rotation={[Math.PI / 2, 0, 0]} />
        <mesh geometry={geos.rim} material={mats.silver} rotation={[Math.PI / 2, 0, 0]} />
      </group>
      <mesh geometry={geos.deck} material={mats.black} castShadow position={[0, 0.28, 0]} />
      <mesh geometry={geos.rear} material={mats.red} castShadow position={[-0.36, 0.52, 0]} />
      <mesh geometry={geos.seat} material={mats.black} castShadow position={[-0.25, 0.72, 0]} />
      <mesh geometry={geos.shield} material={mats.red} castShadow position={[0.42, 0.62, 0]} rotation={[0, 0, 0.24]} />
      <mesh geometry={geos.visor} material={mats.black} castShadow position={[0.4, 1.02, 0]} rotation={[0, 0, 0.28]} />
      <mesh geometry={geos.lamp} material={mats.lamp} position={[0.55, 0.68, 0]} rotation={[0, Math.PI / 2, 0]} />
      <mesh geometry={geos.tail} material={mats.tail} position={[-0.71, 0.56, 0]} />
      <mesh geometry={geos.exhaust} material={mats.silver} castShadow position={[-0.38, 0.24, 0.22]} rotation={[0, 0, 1.4]} />
      <mesh geometry={geos.bar} material={mats.red} castShadow position={[0.35, 0.96, 0]} />
      <mesh geometry={geos.grip} material={mats.black} position={[0.35, 0.96, 0.28]} rotation={[Math.PI / 2, 0, 0]} />
      <mesh geometry={geos.grip} material={mats.black} position={[0.35, 0.96, -0.28]} rotation={[Math.PI / 2, 0, 0]} />
      <mesh geometry={geos.stalk} material={mats.black} position={[0.35, 1.06, 0.24]} rotation={[0.28, 0, 0]} />
      <mesh geometry={geos.stalk} material={mats.black} position={[0.35, 1.06, -0.24]} rotation={[-0.28, 0, 0]} />
      <mesh geometry={geos.mirror} material={mats.black} position={[0.35, 1.15, 0.28]} rotation={[0, Math.PI / 2, 0]} />
      <mesh geometry={geos.mirror} material={mats.black} position={[0.35, 1.15, -0.28]} rotation={[0, Math.PI / 2, 0]} />
    </group>
  );
});
HeroScooterV2.displayName = "HeroScooterV2";

function getAntikPlaqueMat(): THREE.MeshBasicMaterial {
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 140;
  const ctx = cv.getContext("2d")!;
  ctx.fillStyle = "#FACC15";
  ctx.fillRect(0, 0, 512, 140);
  ctx.strokeStyle = "#18181B";
  ctx.lineWidth = 12;
  ctx.strokeRect(6, 6, 500, 128);
  ctx.fillStyle = "#18181B";
  ctx.font = "bold 36px sans-serif";
  ctx.fillText("BARANG ANTIK • LANGKA 5%", 26, 64);
  ctx.font = "bold 28px sans-serif";
  ctx.fillText("Beneran Udah di Atas Motor!", 48, 108);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: tex });
}

export const MuseumFrameV2: React.FC<{ frameRef: React.RefObject<THREE.Group | null> }> = React.memo(({ frameRef }) => {
  const geos = useMemo(
    () => ({
      vBar: getBoxGeo(0.22, 2.55, 0.22),
      hBar: getBoxGeo(3.2, 0.22, 0.22),
      plaque: getBoxGeo(2.35, 0.62, 0.08),
      plaqueFace: getPlaneGeo(2.24, 0.56),
    }),
    []
  );
  const mats = useMemo(
    () => ({
      gold: getToonMat("#FACC15", "v2mGold"),
      back: getToonMat("#18181B", "v2mBack"),
      face: getAntikPlaqueMat(),
    }),
    []
  );

  // Floats cleanly AROUND the rider & scooter (no floor slab clipping tires!)
  return (
    <group ref={frameRef} visible={false}>
      <mesh geometry={geos.vBar} material={mats.gold} castShadow position={[-1.49, 1.32, 0.85]} scale={[1, 0.86, 1]} />
      <mesh geometry={geos.vBar} material={mats.gold} castShadow position={[1.49, 1.32, 0.85]} scale={[1, 0.86, 1]} />
      <mesh geometry={geos.hBar} material={mats.gold} castShadow position={[0, 2.35, 0.85]} />
      <mesh geometry={geos.hBar} material={mats.gold} castShadow position={[0, 0.25, 0.85]} />
      <group position={[0, 2.8, 0.88]}>
        <mesh geometry={geos.plaque} material={mats.back} castShadow />
        <mesh geometry={geos.plaqueFace} material={mats.face} position={[0, 0, 0.045]} />
      </group>
    </group>
  );
});
MuseumFrameV2.displayName = "MuseumFrameV2";

// ---------------- 6. ISOLATED PHONE9, SOFA & WARDROBE SETS (Scene 9) ----------------
export const PhoneBackdropV2: React.FC<{ visible: boolean }> = React.memo(({ visible }) => {
  const geo = useMemo(() => getBoxGeo(20, 20, 0.2), []);
  const mat = useMemo(() => getToonMat("#E2E8F0", "v2phBg"), []);
  return (
    <group visible={visible}>
      <mesh geometry={geo} material={mat} position={[0, 2, -3]} />
    </group>
  );
});
PhoneBackdropV2.displayName = "PhoneBackdropV2";

export const SofaRoomSetV2: React.FC<{ visible: boolean }> = React.memo(({ visible }) => {
  const geos = useMemo(
    () => ({
      floor: getBoxGeo(5.6, 0.18, 4.8),
      wall: getBoxGeo(5.6, 3.4, 0.24),
      rug: getBoxGeo(3.0, 0.02, 2.2),
      sofaBase: getBoxGeo(2.8, 0.42, 1.1),
      sofaBack: getBoxGeo(2.8, 0.72, 0.24),
      sofaArm: getBoxGeo(0.24, 0.56, 1.1),
      pillow: getBoxGeo(0.52, 0.2, 0.44),
    }),
    []
  );
  const mats = useMemo(
    () => ({
      floor: getToonMat("#E7DEC8", "v2sfFloor"),
      wall: getToonMat("#F5F0E6", "v2sfWall"),
      rug: getToonMat("#FED7AA", "v2sfRug"),
      sofa: getToonMat("#4E6351", "v2sfSofa"),
      pillow: getToonMat("#FACC15", "v2sfPil"),
    }),
    []
  );
  return (
    <group visible={visible}>
      <mesh geometry={geos.floor} material={mats.floor} receiveShadow position={[0, 0.09, 0]} />
      <mesh geometry={geos.rug} material={mats.rug} receiveShadow position={[0, 0.185, 0.35]} />
      <mesh geometry={geos.wall} material={mats.wall} receiveShadow position={[0, 1.7, -2.2]} />
      <group position={[0, 0.18, -1.2]}>
        <mesh geometry={geos.sofaBase} material={mats.sofa} castShadow receiveShadow position={[0, 0.21, 0]} />
        <mesh geometry={geos.sofaBack} material={mats.sofa} castShadow position={[0, 0.6, -0.43]} />
        <mesh geometry={geos.sofaArm} material={mats.sofa} castShadow position={[-1.28, 0.34, 0]} />
        <mesh geometry={geos.sofaArm} material={mats.sofa} castShadow position={[1.28, 0.34, 0]} />
        <mesh geometry={geos.pillow} material={mats.pillow} castShadow position={[-0.82, 0.46, 0.02]} rotation={[0.05, 0, 0.1]} />
      </group>
    </group>
  );
});
SofaRoomSetV2.displayName = "SofaRoomSetV2";

const HANGING_SHIRTS: InstanceTransform[] = [
  { pos: [-0.36, 1.55, 0] },
  { pos: [0, 1.55, 0] },
  { pos: [0.36, 1.55, 0] },
];

export const WardrobeRoomSetV2: React.FC<{ visible: boolean }> = React.memo(({ visible }) => {
  const geos = useMemo(
    () => ({
      floor: getBoxGeo(5.2, 0.18, 4.6),
      wall: getBoxGeo(5.2, 3.4, 0.24),
      box: getBoxGeo(1.7, 2.35, 0.75),
      door: getBoxGeo(0.82, 2.3, 0.06),
      rod: getCylGeo(0.025, 0.025, 1.5, 8),
      shirt: getBoxGeo(0.24, 0.55, 0.12),
    }),
    []
  );
  const mats = useMemo(
    () => ({
      floor: getToonMat("#E7DEC8", "v2wdFloor"),
      wall: getToonMat("#F5F0E6", "v2wdWall"),
      wood: getToonMat("#78350F", "v2wdWood"),
      woodIn: getToonMat("#451A03", "v2wdIn"),
      chrome: getToonMat("#CBD5E1", "v2wdRod"),
      shirt: getToonMat("#38BDF8", "v2wdSh"),
    }),
    []
  );
  const shirtRef = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    populateInstancedMesh(shirtRef.current, HANGING_SHIRTS);
  }, []);

  return (
    <group visible={visible}>
      <mesh geometry={geos.floor} material={mats.floor} receiveShadow position={[0, 0.09, 0]} />
      <mesh geometry={geos.wall} material={mats.wall} receiveShadow position={[0, 1.7, -2.1]} />
      <group position={[0.15, 0.18, -1.45]}>
        <mesh geometry={geos.box} material={mats.woodIn} castShadow position={[0, 1.18, 0]} />
        <mesh geometry={geos.door} material={mats.wood} castShadow position={[-1.05, 1.18, 0.52]} rotation={[0, -0.75, 0]} />
        <mesh geometry={geos.door} material={mats.wood} castShadow position={[1.05, 1.18, 0.52]} rotation={[0, 0.75, 0]} />
        <mesh geometry={geos.rod} material={mats.chrome} position={[0, 1.85, 0.05]} rotation={[0, 0, Math.PI / 2]} />
        <instancedMesh ref={shirtRef} args={[geos.shirt, mats.shirt, HANGING_SHIRTS.length]} castShadow />
      </group>
    </group>
  );
});
WardrobeRoomSetV2.displayName = "WardrobeRoomSetV2";

export const BathroomSetV2: React.FC<{
  visible: boolean;
  waterDropRef: React.RefObject<THREE.Mesh | null>;
}> = React.memo(({ visible, waterDropRef }) => {
  const BATH_TILES: InstanceTransform[] = useMemo(
    () =>
      Array.from({ length: 6 }, (_, ix) =>
        Array.from({ length: 5 }, (_, iz) => ({
          pos: [-1.5 + ix * 0.6, 0.19, -1.2 + iz * 0.6] as [number, number, number],
        }))
      ).flat(),
    []
  );
  const geos = useMemo(
    () => ({
      floor: getBoxGeo(4.4, 0.18, 4.0),
      tile: getBoxGeo(0.54, 0.02, 0.54),
      backWall: getBoxGeo(4.4, 3.2, 0.2),
      sideWall: getBoxGeo(0.2, 3.2, 4.0),
      bucket: getCylGeo(0.32, 0.26, 0.52, 12),
      water: getCylGeo(0.29, 0.29, 0.04, 12),
      pipe: getCylGeo(0.035, 0.035, 0.26, 8),
      drop: getSphereGeo(0.045, 8, 8),
      towelBar: getCylGeo(0.025, 0.025, 0.9, 8),
      towel: getBoxGeo(0.65, 0.78, 0.06),
      shelf: getBoxGeo(0.75, 0.05, 0.28),
      phone: getBoxGeo(0.12, 0.03, 0.22),
    }),
    []
  );
  const mats = useMemo(
    () => ({
      grout: getToonMat("#94A3B8", "v2bGrout"),
      tile: getToonMat("#E0F2FE", "v2bTile"),
      wall: getToonMat("#BAE6FD", "v2bWall"),
      bucket: getToonMat("#2563EB", "v2bBucket"),
      water: getBasicMat("#38BDF8", true, "v2bWater"),
      chrome: getToonMat("#CBD5E1", "v2bChrome"),
      towel: getToonMat("#F97316", "v2bTowel"),
      wood: getToonMat("#78350F", "v2bWood"),
      phone: getToonMat("#1E293B", "v2bPhone"),
    }),
    []
  );
  const tileRef = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    populateInstancedMesh(tileRef.current, BATH_TILES);
  }, [BATH_TILES]);

  return (
    <group visible={visible}>
      <mesh geometry={geos.floor} material={mats.grout} receiveShadow position={[0, 0.09, 0]} />
      <instancedMesh ref={tileRef} args={[geos.tile, mats.tile, BATH_TILES.length]} receiveShadow />
      <mesh geometry={geos.backWall} material={mats.wall} receiveShadow position={[0, 1.6, -1.9]} />
      <mesh geometry={geos.sideWall} material={mats.wall} receiveShadow position={[-2.1, 1.6, 0]} />
      <mesh geometry={geos.sideWall} material={mats.wall} receiveShadow position={[2.1, 1.6, 0]} />
      <group position={[-1.05, 0.2, -1.05]}>
        <mesh geometry={geos.bucket} material={mats.bucket} castShadow position={[0, 0.26, 0]} />
        <mesh geometry={geos.water} material={mats.water} position={[0, 0.44, 0]} />
        <mesh geometry={geos.pipe} material={mats.chrome} castShadow position={[0, 0.95, -0.45]} rotation={[Math.PI / 2, 0, 0]} />
        <mesh ref={waterDropRef} geometry={geos.drop} material={mats.water} position={[0, 0.72, -0.32]} />
      </group>
      <group position={[1.05, 1.55, -1.72]}>
        <mesh geometry={geos.towelBar} material={mats.chrome} rotation={[0, 0, Math.PI / 2]} />
        <mesh geometry={geos.towel} material={mats.towel} castShadow position={[0, -0.38, 0.04]} />
      </group>
      <group position={[1.35, 1.05, -0.6]}>
        <mesh geometry={geos.shelf} material={mats.wood} castShadow />
        <mesh geometry={geos.phone} material={mats.phone} castShadow position={[0, 0.04, 0]} />
      </group>
    </group>
  );
});
BathroomSetV2.displayName = "BathroomSetV2";
