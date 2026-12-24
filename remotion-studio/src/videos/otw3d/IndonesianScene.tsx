import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { untone } from "./post/shade";
import { NOINK } from "./post/ink";
import { LOOK } from "./post/lights";
import {
  getBasicMat,
  getBoxGeo,
  getConeGeo,
  getCylGeo,
  getIcoGeo,
  getSphereGeo,
  getToonMat,
  InstanceTransform,
  populateInstancedMesh,
} from "./shared3d";

const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const SKY_FRAG = /* glsl */ `
uniform vec3 c0, c1, c2, c3, c4;
uniform vec3 g0, g1, g2, g3, g4;
uniform float uGolden;
varying vec3 vDir;
void main() {
  float el = degrees(asin(clamp(normalize(vDir).y, -1.0, 1.0)));
  vec3 dayCol = mix(c0, c1, smoothstep(0.0, 3.0, el));
  dayCol = mix(dayCol, c2, smoothstep(3.0, 8.0, el));
  dayCol = mix(dayCol, c3, smoothstep(8.0, 16.0, el));
  dayCol = mix(dayCol, c4, smoothstep(16.0, 40.0, el));

  vec3 goldCol = mix(g0, g1, smoothstep(0.0, 4.0, el));
  goldCol = mix(goldCol, g2, smoothstep(4.0, 10.0, el));
  goldCol = mix(goldCol, g3, smoothstep(10.0, 20.0, el));
  goldCol = mix(goldCol, g4, smoothstep(20.0, 40.0, el));

  gl_FragColor = vec4(mix(dayCol, goldCol, uGolden), 1.0);
}`;

let cachedSkyMat: THREE.ShaderMaterial | null = null;
export function getSkyMat(): THREE.ShaderMaterial {
  if (!cachedSkyMat) {
    const stops = LOOK.day.sky.c.map((hex) => untone(hex));
    const gStops = LOOK.golden.sky.c.map((hex) => untone(hex));
    cachedSkyMat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        c0: { value: stops[0] },
        c1: { value: stops[1] },
        c2: { value: stops[2] },
        c3: { value: stops[3] },
        c4: { value: stops[4] },
        g0: { value: gStops[0] },
        g1: { value: gStops[1] },
        g2: { value: gStops[2] },
        g3: { value: gStops[3] },
        g4: { value: gStops[4] },
        uGolden: { value: 0 },
      },
    });
  }
  return cachedSkyMat;
}

const ROAD_DASHES: InstanceTransform[] = [-14, -9.5, -5, -0.5, 4, 8.5, 13, 17.5].map((rx) => ({
  pos: [rx, 0.035, 5.4],
}));

const CLOUD_PUFFS: InstanceTransform[] = [
  [-14, 19, -45, 1.3],
  [8, 22, -52, 1.6],
  [24, 17, -40, 1.1],
].flatMap(([cx, cy, cz, cs]) => [
  { pos: [cx, cy, cz] as [number, number, number], scale: cs },
  { pos: [cx - 1.9 * cs, cy - 0.4 * cs, cz + 0.2 * cs] as [number, number, number], scale: 0.68 * cs },
  { pos: [cx + 1.9 * cs, cy - 0.3 * cs, cz - 0.1 * cs] as [number, number, number], scale: 0.73 * cs },
]);

const PILLAR_BASES: InstanceTransform[] = [
  { pos: [-0.45, 0.53, 0.65] },
  { pos: [4.2, 0.53, 0.65] },
];

const PILLAR_SHAFTS: InstanceTransform[] = [
  { pos: [-0.45, 1.93, 0.65] },
  { pos: [4.2, 1.93, 0.65] },
];

// Keramik teras: 8 x 4 grid of ceramic tiles (relative to house group z=-2.2)
const TERAS_TILES: InstanceTransform[] = Array.from({ length: 8 }, (_, ix) =>
  Array.from({ length: 4 }, (_, iz) => ({
    pos: [-0.35 + ix * 0.64, 0.195, 0.78 + iz * 0.64] as [number, number, number],
  }))
).flat();

// Teralis jendela: 3 vertical bars + 2 horizontal bars (around x=3.2, y=1.65, z=0.43)
const TERALIS_V: InstanceTransform[] = [-0.3, 0, 0.3].map((dx) => ({
  pos: [3.2 + dx, 1.65, 0.435],
}));
const TERALIS_H: InstanceTransform[] = [-0.25, 0.25].map((dy) => ({
  pos: [3.2, 1.65 + dy, 0.435],
}));

const CHAIR_LEGS: InstanceTransform[] = [
  { pos: [-0.18, 0.18, -0.18] },
  { pos: [0.18, 0.18, -0.18] },
  { pos: [-0.18, 0.18, 0.18] },
  { pos: [0.18, 0.18, 0.18] },
];

// Pagar besi berjeruji di pinggir halaman (jelas terbaca sebagai pagar, bukan balok polos)
const FENCE_POSTS: InstanceTransform[] = [-4.2, -2.2, -0.3].map((fx) => ({
  pos: [fx, 0.52, 3.85],
}));
const FENCE_BARS: InstanceTransform[] = Array.from({ length: 10 }, (_, i) => ({
  pos: [-4.0 + i * 0.4, 0.55, 3.85],
}));
// 4 Pot tanaman di teras & pinggir rumah
const POTS: InstanceTransform[] = [
  { pos: [4.1, 0.37, -1.25], scale: 1.05 },
  { pos: [3.7, 0.33, -0.85], scale: 0.85 },
  { pos: [-0.3, 0.37, -1.25], scale: 1.0 },
  { pos: [0.22, 0.33, -1.35], scale: 0.82 },
];

const POT_LEAVES: InstanceTransform[] = [
  { pos: [4.1, 0.72, -1.25], scale: 1.05 },
  { pos: [3.7, 0.62, -0.85], scale: 0.85 },
  { pos: [-0.3, 0.7, -1.25], scale: 1.0 },
  { pos: [0.22, 0.62, -1.35], scale: 0.82 },
];

// Sandal jepit di atas keset depan pintu (x=1.45, y=0.225, z=0.75 relative to house)
const SANDALS: InstanceTransform[] = [
  { pos: [1.32, 0.23, 0.75], rot: [0, 0.12, 0] },
  { pos: [1.52, 0.23, 0.77], rot: [0, -0.08, 0] },
];

const NEIGHBOR_BODIES: InstanceTransform[] = [
  { pos: [-19.5, 1.6, -3.5] },
  { pos: [20.5, 1.6, -3.2] },
];

const NEIGHBOR_ROOFS: InstanceTransform[] = [
  { pos: [-19.5, 3.8, -3.5], rot: [0, Math.PI / 4, 0] },
  { pos: [20.5, 3.8, -3.2], rot: [0, Math.PI / 4, 0] },
];

const MOTO_TIRES: InstanceTransform[] = [
  { pos: [-0.56, 0.24, 0], rot: [Math.PI / 2, 0, 0] },
  { pos: [0.6, 0.24, 0], rot: [Math.PI / 2, 0, 0] },
];

const MOTO_RIMS: InstanceTransform[] = [
  { pos: [-0.56, 0.24, 0], rot: [Math.PI / 2, 0, 0] },
  { pos: [0.6, 0.24, 0], rot: [Math.PI / 2, 0, 0] },
];

const MOTO_GRIPS: InstanceTransform[] = [
  { pos: [0.35, 0.96, 0.28] },
  { pos: [0.35, 0.96, -0.28] },
];

const MOTO_MIRROR_STALKS: InstanceTransform[] = [
  { pos: [0.35, 1.05, 0.26], rot: [0.3, 0, 0] },
  { pos: [0.35, 1.05, -0.26], rot: [-0.3, 0, 0] },
];

const MOTO_MIRROR_HEADS: InstanceTransform[] = [
  { pos: [0.35, 1.15, 0.3], rot: [0, Math.PI / 2, 0] },
  { pos: [0.35, 1.15, -0.3], rot: [0, Math.PI / 2, 0] },
];

export interface IndonesianSceneProps {
  clockHandRef?: React.RefObject<THREE.Mesh | null>;
}

/**
 * Low-poly Indonesian neighborhood with keramik teras, jendela berteralis,
 * pot tanaman, sandal jepit, motor matic detail, and kamar tidur cutaway.
 * Built with cached geometries, shared materials, and InstancedMesh batches.
 */
export const IndonesianScene: React.FC<IndonesianSceneProps> = React.memo(({ clockHandRef }) => {
  const mats = useMemo(
    () => ({
      sky: getSkyMat(),
      cloud: getBasicMat(untone(LOOK.day.cloud.lit), false, "cloud"),
      grass: getToonMat("#65A84E", "grass"),
      asphalt: getToonMat("#3D424B", "asphalt"),
      roadLine: getToonMat("#F2EFE6", "roadLine"),
      paving: getToonMat("#C5BEB0", "paving"),
      curb: getToonMat("#9E988E", "curb"),
      wallCream: getToonMat("#F3E8D2", "wallCream"),
      wallTrim: getToonMat("#6D7F6B", "wallTrim"),
      wallRoom: getToonMat("#E3EEF5", "wallRoom"),
      terracotta: getToonMat("#C85C3A", "roof"),
      roofRidge: getToonMat("#9F4124", "ridge"),
      terasTile: getToonMat("#E8DDD0", "terasTile"),
      terasGrout: getToonMat("#B4A592", "terasGrout"),
      terasBorder: getToonMat("#8E6E54", "terasBorder"),
      woodDark: getToonMat("#6E472B", "woodDark"),
      woodLight: getToonMat("#A87349", "woodLight"),
      bedSheet: getToonMat("#4B8AC9", "bedSheet"),
      pillow: getToonMat("#FAF8F2", "pillow"),
      blanket: getToonMat("#E87461", "blanket"),
      plasticChair: getToonMat("#2F9B8C", "chair"),
      teaGlass: getToonMat("#D9822B", "tea"),
      fence: getToonMat("#2C323B", "fence"),
      sandalBlue: getToonMat("#2563EB", "sandalBlue"),
      sandalStrap: getToonMat("#FFFFFF", "sandalStrap"),
      leaf: getToonMat("#539C44", "leaf"),
      leafLight: getToonMat("#72B853", "leafL"),
      trunk: getToonMat("#7A5236", "trunk"),
      pot: getToonMat("#B95B3B", "pot"),
      motoRed: getToonMat("#D93829", "motoRed"),
      motoBlack: getToonMat("#1F2329", "motoBlack"),
      motoSilver: getToonMat("#C8CFD8", "motoSilver"),
      motoPlate: getToonMat("#F4F4F5", "motoPlate"),
      headlight: getBasicMat("#FFF6C4", true, "headlight"),
      taillight: getBasicMat("#EF4444", true, "taillight"),
      pole: getToonMat("#69707B", "pole"),
      neighbor: getToonMat("#EAD3B8", "neighbor"),
      neighborRoof: getToonMat("#B85033", "nroof"),
    }),
    []
  );

  const geos = useMemo(
    () => ({
      sky: getSphereGeo(420, 20, 14),
      cloudPuff: getIcoGeo(2.2, 1),
      ground: getBoxGeo(120, 0.1, 120),
      asphalt: getBoxGeo(80, 0.04, 4.4),
      roadDash: getBoxGeo(2.1, 0.01, 0.14),
      curb: getBoxGeo(80, 0.08, 0.22),
      paving: getBoxGeo(80, 0.07, 1.35),
      foundation: getBoxGeo(9.2, 0.16, 6.2),
      terasFloor: getBoxGeo(5.2, 0.04, 2.6),
      terasTileItem: getBoxGeo(0.58, 0.015, 0.58),
      pillarBase: getBoxGeo(0.38, 0.7, 0.38),
      pillarShaft: getBoxGeo(0.28, 2.2, 0.28),
      terasRoof: getBoxGeo(5.6, 0.14, 2.7),
      tableTop: getCylGeo(0.38, 0.38, 0.05, 10),
      tableLeg: getCylGeo(0.06, 0.12, 0.44, 8),
      glass: getCylGeo(0.06, 0.05, 0.14, 8),
      chairSeat: getBoxGeo(0.45, 0.06, 0.45),
      chairBack: getBoxGeo(0.45, 0.5, 0.06),
      chairLeg: getCylGeo(0.03, 0.025, 0.36, 6),
      mainWall: getBoxGeo(5.2, 3.2, 0.24),
      wainscot: getBoxGeo(5.22, 0.72, 0.04),
      door: getBoxGeo(0.98, 2.1, 0.06),
      doorFrameSide: getBoxGeo(0.08, 2.16, 0.08),
      doorFrameTop: getBoxGeo(1.14, 0.1, 0.08),
      doormat: getBoxGeo(0.78, 0.03, 0.42),
      sandalSole: getBoxGeo(0.11, 0.025, 0.24),
      sandalStrap: getBoxGeo(0.11, 0.03, 0.04),
      winFrame: getBoxGeo(1.15, 1.15, 0.06),
      winPane: getBoxGeo(0.96, 0.96, 0.04),
      winSill: getBoxGeo(1.26, 0.07, 0.16),
      teralisV: getBoxGeo(0.03, 0.96, 0.03),
      teralisH: getBoxGeo(0.96, 0.03, 0.03),
      roomFloor: getBoxGeo(3.6, 0.04, 4.2),
      roomBackWall: getBoxGeo(3.6, 3.1, 0.22),
      roomSideWall: getBoxGeo(0.22, 3.1, 4.2),
      roomSill: getBoxGeo(3.6, 0.7, 0.2),
      roomPost: getBoxGeo(0.18, 3.0, 0.22),
      bedBase: getBoxGeo(2.05, 0.36, 2.4),
      bedMattress: getBoxGeo(1.95, 0.24, 2.28),
      blanket: getBoxGeo(1.98, 0.14, 1.4),
      pillow: getBoxGeo(0.72, 0.16, 0.44),
      bolster: getCylGeo(0.13, 0.13, 0.95, 10),
      nightstand: getBoxGeo(0.55, 0.64, 0.55),
      alarm: getCylGeo(0.11, 0.11, 0.08, 12),
      clockFace: getCylGeo(0.26, 0.26, 0.06, 14),
      clockHand: getBoxGeo(0.025, 0.16, 0.02),
      roofSlope: getBoxGeo(9.8, 0.18, 3.5),
      roofRidge: getBoxGeo(9.9, 0.2, 0.28),
      fencePost: getBoxGeo(0.14, 0.9, 0.14),
      fenceBar: getBoxGeo(0.04, 0.72, 0.04),
      fenceRail: getBoxGeo(4.1, 0.06, 0.06),
      motoTire: getCylGeo(0.24, 0.24, 0.14, 12),
      motoRim: getCylGeo(0.13, 0.13, 0.15, 10),
      motoDeck: getBoxGeo(0.92, 0.14, 0.36),
      motoRear: getBoxGeo(0.68, 0.32, 0.38),
      motoSeat: getBoxGeo(0.64, 0.12, 0.32),
      motoShield: getBoxGeo(0.26, 0.64, 0.34),
      motoVisor: getBoxGeo(0.06, 0.22, 0.26),
      motoLamp: getCylGeo(0.09, 0.09, 0.06, 10),
      motoTail: getBoxGeo(0.05, 0.12, 0.2),
      motoExhaust: getCylGeo(0.05, 0.04, 0.62, 8),
      motoKickstand: getCylGeo(0.018, 0.018, 0.34, 6),
      motoBar: getBoxGeo(0.16, 0.12, 0.44),
      motoGrip: getBoxGeo(0.06, 0.06, 0.2),
      motoStalk: getCylGeo(0.015, 0.015, 0.2, 6),
      motoMirror: getCylGeo(0.07, 0.07, 0.03, 10),
      motoPlate: getBoxGeo(0.02, 0.11, 0.21),
      treeTrunk: getCylGeo(0.16, 0.24, 2.2, 7),
      treeCanopyBig: getIcoGeo(1.15, 1),
      treeCanopySmall: getIcoGeo(0.82, 1),
      pot: getCylGeo(0.2, 0.14, 0.36, 8),
      potLeaf: getIcoGeo(0.28, 1),
      pole: getCylGeo(0.1, 0.13, 6.4, 8),
      poleArm: getBoxGeo(1.2, 0.08, 0.08),
      neighborBody: getBoxGeo(7.2, 3.2, 5.2),
      neighborRoof: getConeGeo(5.4, 1.8, 4),
    }),
    []
  );

  const roadDashRef = useRef<THREE.InstancedMesh>(null);
  const cloudRef = useRef<THREE.InstancedMesh>(null);
  const pillarBaseRef = useRef<THREE.InstancedMesh>(null);
  const pillarShaftRef = useRef<THREE.InstancedMesh>(null);
  const terasTilesRef = useRef<THREE.InstancedMesh>(null);
  const teralisVRef = useRef<THREE.InstancedMesh>(null);
  const teralisHRef = useRef<THREE.InstancedMesh>(null);
  const chairLegRef = useRef<THREE.InstancedMesh>(null);
  const potRef = useRef<THREE.InstancedMesh>(null);
  const potLeafRef = useRef<THREE.InstancedMesh>(null);
  const fencePostRef = useRef<THREE.InstancedMesh>(null);
  const fenceBarRef = useRef<THREE.InstancedMesh>(null);
  const sandalSoleRef = useRef<THREE.InstancedMesh>(null);
  const sandalStrapRef = useRef<THREE.InstancedMesh>(null);
  const neighborBodyRef = useRef<THREE.InstancedMesh>(null);
  const neighborRoofRef = useRef<THREE.InstancedMesh>(null);
  const motoTireRef = useRef<THREE.InstancedMesh>(null);
  const motoRimRef = useRef<THREE.InstancedMesh>(null);
  const motoGripRef = useRef<THREE.InstancedMesh>(null);
  const motoStalkRef = useRef<THREE.InstancedMesh>(null);
  const motoMirrorRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    populateInstancedMesh(roadDashRef.current, ROAD_DASHES);
    populateInstancedMesh(cloudRef.current, CLOUD_PUFFS);
    if (cloudRef.current) cloudRef.current.layers.set(NOINK);
    populateInstancedMesh(pillarBaseRef.current, PILLAR_BASES);
    populateInstancedMesh(pillarShaftRef.current, PILLAR_SHAFTS);
    populateInstancedMesh(terasTilesRef.current, TERAS_TILES);
    populateInstancedMesh(teralisVRef.current, TERALIS_V);
    populateInstancedMesh(teralisHRef.current, TERALIS_H);
    populateInstancedMesh(chairLegRef.current, CHAIR_LEGS);
    populateInstancedMesh(potRef.current, POTS);
    populateInstancedMesh(potLeafRef.current, POT_LEAVES);
    populateInstancedMesh(fencePostRef.current, FENCE_POSTS);
    populateInstancedMesh(fenceBarRef.current, FENCE_BARS);
    populateInstancedMesh(sandalSoleRef.current, SANDALS);
    populateInstancedMesh(
      sandalStrapRef.current,
      SANDALS.map((s) => ({ pos: [s.pos[0], s.pos[1] + 0.02, s.pos[2] + 0.02], rot: s.rot }))
    );
    populateInstancedMesh(neighborBodyRef.current, NEIGHBOR_BODIES);
    populateInstancedMesh(neighborRoofRef.current, NEIGHBOR_ROOFS);
    populateInstancedMesh(motoTireRef.current, MOTO_TIRES);
    populateInstancedMesh(motoRimRef.current, MOTO_RIMS);
    populateInstancedMesh(motoGripRef.current, MOTO_GRIPS);
    populateInstancedMesh(motoStalkRef.current, MOTO_MIRROR_STALKS);
    populateInstancedMesh(motoMirrorRef.current, MOTO_MIRROR_HEADS);
  }, []);

  const setNoInk = (obj: THREE.Object3D | null) => {
    if (obj) obj.layers.set(NOINK);
  };

  return (
    <group>
      {/* Tropical Sky Dome (NOINK) */}
      <mesh ref={setNoInk} geometry={geos.sky} material={mats.sky} />

      {/* Low-poly Puffy Clouds (Instanced + NOINK) */}
      <instancedMesh ref={cloudRef} args={[geos.cloudPuff, mats.cloud, CLOUD_PUFFS.length]} />

      {/* Ground / Grass Base */}
      <mesh geometry={geos.ground} material={mats.grass} receiveShadow position={[0, -0.05, 0]} />

      {/* Jalan Aspal Indonesia & White Dashed Markings (Instanced) */}
      <mesh geometry={geos.asphalt} material={mats.asphalt} receiveShadow position={[0, 0.01, 5.4]} />
      <instancedMesh ref={roadDashRef} args={[geos.roadDash, mats.roadLine, ROAD_DASHES.length]} receiveShadow />
      <mesh geometry={geos.curb} material={mats.curb} receiveShadow position={[0, 0.04, 3.12]} />
      <mesh geometry={geos.paving} material={mats.paving} receiveShadow position={[0, 0.04, 2.35]} />

      {/* RUMAH INDONESIA + TERAS + KERAMIK + TERALIS + SANDAL + KAMAR */}
      <group position={[0, 0, -2.2]}>
        <mesh geometry={geos.foundation} material={mats.terasBorder} receiveShadow position={[0.4, 0.08, 0]} />

        {/* Teras Grout Base & Instanced Keramik Teras Grid */}
        <mesh geometry={geos.terasFloor} material={mats.terasGrout} receiveShadow position={[1.9, 0.17, 1.75]} />
        <instancedMesh
          ref={terasTilesRef}
          args={[geos.terasTileItem, mats.terasTile, TERAS_TILES.length]}
          receiveShadow
        />

        <instancedMesh
          ref={pillarBaseRef}
          args={[geos.pillarBase, mats.curb, PILLAR_BASES.length]}
          castShadow
          receiveShadow
        />
        <instancedMesh
          ref={pillarShaftRef}
          args={[geos.pillarShaft, mats.wallCream, PILLAR_SHAFTS.length]}
          castShadow
          receiveShadow
        />

        {/* Teras Roof Overhang */}
        <mesh
          geometry={geos.terasRoof}
          material={mats.terracotta}
          castShadow
          receiveShadow
          position={[1.9, 3.05, 1.9]}
          rotation={[0.22, 0, 0]}
        />

        {/* Kursi & Meja Teras + Gelas Es Teh */}
        <group position={[3.0, 0.19, 1.35]}>
          <mesh geometry={geos.tableTop} material={mats.woodLight} castShadow receiveShadow position={[0, 0.45, 0]} />
          <mesh geometry={geos.tableLeg} material={mats.woodDark} castShadow position={[0, 0.22, 0]} />
          <mesh geometry={geos.glass} material={mats.teaGlass} castShadow position={[0.08, 0.54, 0.05]} />
          <group position={[0.75, 0, 0.15]} rotation={[0, -0.5, 0]}>
            <mesh geometry={geos.chairSeat} material={mats.plasticChair} castShadow position={[0, 0.36, 0]} />
            <mesh geometry={geos.chairBack} material={mats.plasticChair} castShadow position={[0, 0.62, -0.2]} />
            <instancedMesh
              ref={chairLegRef}
              args={[geos.chairLeg, mats.plasticChair, CHAIR_LEGS.length]}
              castShadow
            />
          </group>
        </group>

        {/* Main Front Living-Room Wall, Door, Sandal Jepit & Window with Teralis */}
        <mesh geometry={geos.mainWall} material={mats.wallCream} castShadow receiveShadow position={[2.0, 1.75, 0.25]} />
        <mesh geometry={geos.wainscot} material={mats.wallTrim} receiveShadow position={[2.0, 0.52, 0.38]} />
        <mesh geometry={geos.door} material={mats.woodDark} castShadow position={[1.45, 1.24, 0.39]} />
        <mesh geometry={geos.doorFrameSide} material={mats.woodLight} castShadow position={[0.93, 1.24, 0.4]} />
        <mesh geometry={geos.doorFrameSide} material={mats.woodLight} castShadow position={[1.97, 1.24, 0.4]} />
        <mesh geometry={geos.doorFrameTop} material={mats.woodLight} castShadow position={[1.45, 2.33, 0.4]} />
        <mesh geometry={geos.doormat} material={mats.pot} receiveShadow position={[1.45, 0.205, 0.75]} />

        {/* Sandal Jepit di atas keset */}
        <instancedMesh ref={sandalSoleRef} args={[geos.sandalSole, mats.sandalBlue, SANDALS.length]} castShadow />
        <instancedMesh ref={sandalStrapRef} args={[geos.sandalStrap, mats.sandalStrap, SANDALS.length]} />

        {/* Jendela Berteralis */}
        <mesh geometry={geos.winFrame} material={mats.woodDark} castShadow position={[3.2, 1.65, 0.39]} />
        <mesh geometry={geos.winPane} material={mats.wallRoom} position={[3.2, 1.65, 0.41]} />
        <mesh geometry={geos.winSill} material={mats.woodLight} castShadow position={[3.2, 1.05, 0.42]} />
        <instancedMesh ref={teralisVRef} args={[geos.teralisV, mats.fence, TERALIS_V.length]} />
        <instancedMesh ref={teralisHRef} args={[geos.teralisH, mats.fence, TERALIS_H.length]} />

        {/* KAMAR TIDUR CUTAWAY */}
        <group position={[-2.4, 0.16, -0.4]}>
          <mesh geometry={geos.roomFloor} material={mats.terasTile} receiveShadow position={[0, 0.02, 0]} />
          <mesh geometry={geos.roomBackWall} material={mats.wallRoom} castShadow receiveShadow position={[0, 1.55, -2.0]} />
          <mesh geometry={geos.roomSideWall} material={mats.wallRoom} castShadow receiveShadow position={[-1.7, 1.55, 0]} />
          <mesh geometry={geos.roomSill} material={mats.wallCream} castShadow receiveShadow position={[0, 0.35, 2.0]} />
          <mesh geometry={geos.roomPost} material={mats.woodDark} castShadow position={[-1.65, 1.6, 2.0]} />
          <mesh geometry={geos.roomPost} material={mats.woodDark} castShadow position={[1.7, 1.6, 2.0]} />

          {/* Kasur + Selimut + Bantal + Guling */}
          <group position={[-0.35, 0.04, -0.45]}>
            <mesh geometry={geos.bedBase} material={mats.woodDark} castShadow receiveShadow position={[0, 0.22, 0]} />
            <mesh geometry={geos.bedMattress} material={mats.bedSheet} castShadow receiveShadow position={[0, 0.48, 0]} />
            <mesh geometry={geos.blanket} material={mats.blanket} castShadow receiveShadow position={[0, 0.56, 0.38]} />
            <mesh geometry={geos.pillow} material={mats.pillow} castShadow position={[-0.38, 0.68, -0.82]} rotation={[0.15, 0, 0]} />
            <mesh
              geometry={geos.bolster}
              material={mats.pillow}
              castShadow
              position={[0.42, 0.68, -0.2]}
              rotation={[Math.PI / 2, 0, 0.1]}
            />
          </group>

          {/* Meja Nakas & Jam Weker */}
          <group position={[1.15, 0.04, -1.35]}>
            <mesh geometry={geos.nightstand} material={mats.woodLight} castShadow position={[0, 0.32, 0]} />
            <mesh geometry={geos.alarm} material={mats.motoRed} castShadow position={[0, 0.75, 0]} />
          </group>

          {/* Wall Clock */}
          <group position={[0.2, 2.25, -1.85]}>
            <mesh geometry={geos.clockFace} material={mats.pillow} castShadow rotation={[Math.PI / 2, 0, 0]} />
            <mesh
              ref={clockHandRef}
              geometry={geos.clockHand}
              material={mats.fence}
              position={[0, 0.06, 0.04]}
              rotation={[0, 0, -(15 / 60) * Math.PI * 2]}
            />
          </group>
        </group>

        {/* Main Terracotta Pitched Roof */}
        <group position={[0.2, 3.35, -0.4]}>
          <mesh
            geometry={geos.roofSlope}
            material={mats.terracotta}
            castShadow
            receiveShadow
            position={[0, 0.65, 1.35]}
            rotation={[0.46, 0, 0]}
          />
          <mesh
            geometry={geos.roofSlope}
            material={mats.terracotta}
            castShadow
            receiveShadow
            position={[0, 0.65, -1.35]}
            rotation={[-0.46, 0, 0]}
          />
          <mesh geometry={geos.roofRidge} material={mats.roofRidge} castShadow position={[0, 1.42, 0]} />
        </group>

        {/* Pagar Besi Berjeruji Halaman */}
        <instancedMesh ref={fencePostRef} args={[geos.fencePost, mats.wallCream, FENCE_POSTS.length]} castShadow receiveShadow />
        <instancedMesh ref={fenceBarRef} args={[geos.fenceBar, mats.fence, FENCE_BARS.length]} castShadow />
        <mesh geometry={geos.fenceRail} material={mats.fence} castShadow position={[-2.2, 0.88, 3.85]} />
        <mesh geometry={geos.fenceRail} material={mats.fence} castShadow position={[-2.2, 0.24, 3.85]} />

        {/* Pot Tanaman (4 pots Instanced) */}
        <instancedMesh ref={potRef} args={[geos.pot, mats.pot, POTS.length]} castShadow />
        <instancedMesh ref={potLeafRef} args={[geos.potLeaf, mats.leafLight, POT_LEAVES.length]} castShadow />
      </group>

      {/* MOTOR MATIC INDONESIA (Knalpot, Standar, Taillight, Visor, Plat Putih) */}
      <group position={[2.25, 0.08, 2.55]} rotation={[0, -1.15, 0]}>
        <instancedMesh ref={motoTireRef} args={[geos.motoTire, mats.motoBlack, MOTO_TIRES.length]} castShadow />
        <instancedMesh ref={motoRimRef} args={[geos.motoRim, mats.motoSilver, MOTO_RIMS.length]} />
        <mesh geometry={geos.motoDeck} material={mats.motoBlack} castShadow position={[0, 0.28, 0]} />
        <mesh geometry={geos.motoRear} material={mats.motoRed} castShadow position={[-0.36, 0.52, 0]} />
        <mesh geometry={geos.motoSeat} material={mats.motoBlack} castShadow position={[-0.25, 0.72, 0]} />
        <mesh geometry={geos.motoShield} material={mats.motoRed} castShadow position={[0.42, 0.62, 0]} rotation={[0, 0, 0.25]} />
        <mesh geometry={geos.motoVisor} material={mats.motoBlack} castShadow position={[0.4, 1.04, 0]} rotation={[0, 0, 0.3]} />
        <mesh geometry={geos.motoLamp} material={mats.headlight} position={[0.56, 0.68, 0]} rotation={[0, Math.PI / 2, 0]} />
        <mesh geometry={geos.motoTail} material={mats.taillight} position={[-0.71, 0.56, 0]} />
        <mesh geometry={geos.motoExhaust} material={mats.motoSilver} castShadow position={[-0.38, 0.24, 0.24]} rotation={[0, 0, 1.4]} />
        <mesh geometry={geos.motoKickstand} material={mats.motoBlack} castShadow position={[-0.08, 0.16, -0.2]} rotation={[0.45, 0, 0.2]} />
        <mesh geometry={geos.motoBar} material={mats.motoRed} castShadow position={[0.35, 0.96, 0]} />
        <instancedMesh ref={motoGripRef} args={[geos.motoGrip, mats.motoBlack, MOTO_GRIPS.length]} castShadow />
        <instancedMesh ref={motoStalkRef} args={[geos.motoStalk, mats.motoBlack, MOTO_MIRROR_STALKS.length]} castShadow />
        <instancedMesh ref={motoMirrorRef} args={[geos.motoMirror, mats.motoBlack, MOTO_MIRROR_HEADS.length]} castShadow />
        <mesh geometry={geos.motoPlate} material={mats.motoBlack} position={[0.555, 0.46, 0]} />
      </group>

      {/* Low-Poly Indonesian Mango Tree */}
      <group position={[5.6, 0, 1.1]}>
        <mesh geometry={geos.treeTrunk} material={mats.trunk} castShadow position={[0, 1.1, 0]} />
        <mesh geometry={geos.treeCanopyBig} material={mats.leaf} castShadow position={[0, 2.5, 0]} />
        <mesh geometry={geos.treeCanopySmall} material={mats.leafLight} castShadow position={[-0.65, 2.25, 0.4]} />
        <mesh geometry={geos.treeCanopySmall} material={mats.leaf} castShadow position={[0.6, 2.35, -0.3]} />
      </group>

      {/* Tiang Listrik Indonesia */}
      <group position={[-5.4, 0, 2.8]}>
        <mesh geometry={geos.pole} material={mats.pole} castShadow position={[0, 3.2, 0]} />
        <mesh geometry={geos.poleArm} material={mats.pole} castShadow position={[0, 5.8, 0]} />
      </group>

      {/* Neighboring Indonesian Houses (Instanced) */}
      <instancedMesh
        ref={neighborBodyRef}
        args={[geos.neighborBody, mats.neighbor, NEIGHBOR_BODIES.length]}
        castShadow
        receiveShadow
      />
      <instancedMesh
        ref={neighborRoofRef}
        args={[geos.neighborRoof, mats.neighborRoof, NEIGHBOR_ROOFS.length]}
        castShadow
      />
    </group>
  );
});
IndonesianScene.displayName = "IndonesianScene";
