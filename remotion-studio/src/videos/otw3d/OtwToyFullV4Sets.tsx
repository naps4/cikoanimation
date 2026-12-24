import React, { useMemo } from "react";
import * as THREE from "three";
import { LoadedAssetRecord } from "./assetLoader";
import { GlbProp } from "./OtwToyFullSets";
import { GlbPropV2 } from "./OtwToyFullV2Sets";
import { CodeScooter3D } from "./OtwToyFullV3Sets";
import { getBasicMat, getBoxGeo, getCylGeo, getPlaneGeo, getSphereGeo, getToonMat, getTorusGeo } from "./shared3d";

let cachedTileTexV4: THREE.CanvasTexture | null = null;
function getBathTileMatV4(): THREE.MeshStandardMaterial {
  if (!cachedTileTexV4) {
    const cv = document.createElement("canvas");
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext("2d")!;
    ctx.fillStyle = "#E0F2FE";
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "#94A3B8";
    ctx.lineWidth = 6;
    for (let i = 0; i <= 256; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(5, 3);
    tex.colorSpace = THREE.SRGBColorSpace;
    cachedTileTexV4 = tex;
  }
  return new THREE.MeshStandardMaterial({ map: cachedTileTexV4, roughness: 0.55 });
}

// ---------------- ENCLOSED KAMAR MANDI V4 (Zero-Clipping, Concentric Dripping Faucet + Water Ripples in Bucket) ----------------
export const BathroomV4Set: React.FC<{
  visible: boolean;
  bundle: Record<string, LoadedAssetRecord>;
  waterPoolRef: React.RefObject<THREE.Mesh | null>;
  waterDropRef: React.RefObject<THREE.Mesh | null>;
  waterRippleRef: React.RefObject<THREE.Mesh | null>;
  waterRipple2Ref: React.RefObject<THREE.Mesh | null>;
  restGayungRef: React.RefObject<THREE.Group | null>;
}> = React.memo(({ visible, bundle, waterPoolRef, waterDropRef, waterRippleRef, waterRipple2Ref, restGayungRef }) => {
  const FLOOR_Y = 0.11;
  const tileWallMat = useMemo(() => getBathTileMatV4(), []);
  const floorTiles = useMemo(
    () => [
      [-2.4, 0, -0.2],
      [-0.2, 0, -0.2],
      [-2.4, 0, 2.0],
      [-0.2, 0, 2.0],
      [-2.4, 0, 4.2],
      [-0.2, 0, 4.2],
    ] as [number, number, number][],
    []
  );
  const geos = useMemo(
    () => ({
      wallPanelBack: getBoxGeo(4.8, 2.86, 0.06),
      wallPanelSide: getBoxGeo(0.06, 2.86, 6.6),
      ceiling: getBoxGeo(5.2, 0.14, 6.8),
      ceilLamp: getCylGeo(0.24, 0.24, 0.06, 14),
      bucketOuter: getCylGeo(0.27, 0.22, 0.44, 18),
      bucketRim: getTorusGeo(0.265, 0.018, 8, 22),
      waterPool: getCylGeo(0.246, 0.22, 0.06, 18),
      faucetBase: getCylGeo(0.055, 0.055, 0.06, 10),
      faucetPipe: getCylGeo(0.028, 0.028, 0.36, 10),
      faucetNozzle: getCylGeo(0.024, 0.024, 0.1, 10),
      faucetKnob: getBoxGeo(0.09, 0.03, 0.03),
      waterDripTip: getSphereGeo(0.024, 10, 10),
      waterDrop: getSphereGeo(0.032, 10, 10),
      rippleRing: getTorusGeo(0.11, 0.014, 8, 24),
      gayungCup: getCylGeo(0.1, 0.075, 0.13, 12),
      gayungHandle: getBoxGeo(0.03, 0.16, 0.03),
    }),
    []
  );
  const mats = useMemo(
    () => ({
      ceil: getToonMat("#F1F5F9", "bv4Ceil"),
      ceilLamp: getBasicMat("#FFFBEB", true, "bv4Lamp"),
      bucket: getToonMat("#2563EB", "bv4Bucket"),
      bucketRim: getToonMat("#1D4ED8", "bv4Rim"),
      water: new THREE.MeshStandardMaterial({ color: "#0EA5E9", transparent: true, opacity: 0.88, roughness: 0.1 }),
      ripple: new THREE.MeshBasicMaterial({ color: "#E0F2FE", transparent: true, opacity: 0.92, depthWrite: false }),
      chrome: new THREE.MeshStandardMaterial({ color: "#E2E8F0", metalness: 0.65, roughness: 0.25 }),
      knob: getToonMat("#EF4444", "bv4Knob"),
      gayung: getToonMat("#38BDF8", "bv4Gayung"),
    }),
    []
  );

  return (
    <group visible={visible}>
      {floorTiles.map((p, i) => (
        <GlbProp key={i} rec={bundle["assets/furniture/floorFull.glb"]} position={p} scale={2.2} />
      ))}
      <mesh geometry={geos.wallPanelBack} material={tileWallMat} receiveShadow position={[-0.2, 1.54, -2.02]} />
      <mesh geometry={geos.wallPanelBack} material={tileWallMat} receiveShadow position={[-0.2, 1.54, 4.25]} />
      <mesh geometry={geos.wallPanelSide} material={tileWallMat} receiveShadow position={[-2.4, 1.54, 1.1]} />
      <mesh geometry={geos.wallPanelSide} material={tileWallMat} receiveShadow position={[2.02, 1.54, 1.1]} />
      <mesh geometry={geos.ceiling} material={mats.ceil} receiveShadow position={[-0.2, 2.98, 1.1]} />
      <mesh geometry={geos.ceilLamp} material={mats.ceilLamp} position={[-0.2, 2.89, 0.2]} />

      {/* Pintu (5cm clear of right wall & 3cm clear of back wall) */}
      <GlbProp rec={bundle["assets/furniture/doorway.glb"]} position={[0.94, FLOOR_Y, -1.78]} rotation={[0, 0, 0]} scale={2.05} />

      {/* Shower strictly inside back-left tiled walls (x=-2.34..-1.29, z=-1.87..-0.82) */}
      <GlbProp rec={bundle["assets/furniture/shower.glb"]} position={[-2.34, FLOOR_Y, -0.82]} rotation={[0, 0, 0]} scale={0.82} />

      {/* Bak mandi cleanly spaced forward of shower along left wall */}
      <GlbProp rec={bundle["assets/furniture/bathtub.glb"]} position={[-1.56, FLOOR_Y, 0.65]} rotation={[0, Math.PI / 2, 0]} scale={[1.18, 1.28, 1.18]} />

      {/* Toilet strictly inside right wall (back at x=1.95, 4cm clear of 1.99 inner face) */}
      <GlbProp rec={bundle["assets/furniture/toiletSquare.glb"]} position={[1.25, FLOOR_Y, -0.55]} rotation={[0, -Math.PI / 2, 0]} scale={1.8} />

      {/* Wastafel pedestal flush on FLOOR_Y (min.y=-0.4 * 1.8 -> posY = FLOOR_Y + 0.72) & clear of back wall */}
      <GlbProp rec={bundle["assets/furniture/bathroomSink.glb"]} position={[0.3, FLOOR_Y + 0.72, -1.43]} scale={1.8} />
      <GlbProp rec={bundle["assets/furniture/bathroomMirror.glb"]} position={[0.33, FLOOR_Y + 1.26, -1.86]} scale={1.8} />

      {/* Keran Air (flush on back wall z=-1.97) + Ember berisi air + Tetesan Air + Riak Permukaan + Gayung */}
      <group position={[-0.68, FLOOR_Y, -1.45]}>
        <group position={[0, 0.94, -0.52]}>
          <mesh geometry={geos.faucetBase} material={mats.chrome} rotation={[Math.PI / 2, 0, 0]} />
          <mesh geometry={geos.faucetPipe} material={mats.chrome} castShadow position={[0, 0, 0.18]} rotation={[Math.PI / 2, 0, 0]} />
          <mesh geometry={geos.faucetNozzle} material={mats.chrome} castShadow position={[0, -0.05, 0.34]} />
          <mesh geometry={geos.faucetKnob} material={mats.knob} position={[0, 0.05, 0.12]} />
          {/* Bead of water forming at spout tip [0, -0.10, 0.34] -> local group [0, 0.84, -0.18] */}
          <mesh geometry={geos.waterDripTip} material={mats.water} position={[0, -0.1, 0.34]} />
        </group>

        {/* Bucket centered beneath faucet spout at [0, 0, -0.18], flush on floor */}
        <group position={[0, 0, -0.18]}>
          <mesh geometry={geos.bucketOuter} material={mats.bucket} castShadow receiveShadow position={[0, 0.22, 0]} />
          <mesh geometry={geos.bucketRim} material={mats.bucketRim} castShadow position={[0, 0.44, 0]} rotation={[Math.PI / 2, 0, 0]} />
          <mesh ref={waterPoolRef} geometry={geos.waterPool} material={mats.water} position={[0, 0.37, 0]} />
        </group>

        {/* Falling water drop & twin expanding concentric ripple rings centered at x=0, z=-0.18 */}
        <mesh ref={waterDropRef} geometry={geos.waterDrop} material={mats.water} position={[0, 0.72, -0.18]} scale={[0.85, 1.35, 0.85]} />
        <mesh ref={waterRippleRef} geometry={geos.rippleRing} material={mats.ripple} position={[0, 0.415, -0.18]} rotation={[Math.PI / 2, 0, 0]} />
        <mesh ref={waterRipple2Ref} geometry={geos.rippleRing} material={mats.ripple} position={[0, 0.416, -0.18]} rotation={[Math.PI / 2, 0, 0]} />

        {/* Resting Gayung with 6cm clearance from bucket & 7mm above floor */}
        <group ref={restGayungRef} position={[0.42, 0.072, 0.06]} rotation={[0, -0.45, 0]}>
          <mesh geometry={geos.gayungCup} material={mats.gayung} castShadow />
          <mesh geometry={geos.gayungHandle} material={mats.gayung} castShadow position={[0.12, 0.03, 0]} rotation={[0, 0, Math.PI / 2]} />
        </group>
      </group>
    </group>
  );
});
BathroomV4Set.displayName = "BathroomV4Set";

// ---------------- ENCLOSED KAMAR TIDUR V4 (Zero-Clipping Laptop/Lamp + Window senja.jpeg) ----------------
export const BedroomV4Set: React.FC<{
  visible: boolean;
  bundle: Record<string, LoadedAssetRecord>;
  senjaTex: THREE.Texture;
  sunOrbRef: React.RefObject<THREE.Mesh | null>;
  sunGlowRef: React.RefObject<THREE.Mesh | null>;
  windowLightRef: React.RefObject<THREE.DirectionalLight | null>;
}> = React.memo(({ visible, bundle, senjaTex, sunOrbRef, sunGlowRef, windowLightRef }) => {
  const FLOOR_Y = 0.11;
  const floorTiles = useMemo(
    () => [
      [-3.4, 0, -0.2],
      [-1.2, 0, -0.2],
      [1.0, 0, -0.2],
      [3.2, 0, -0.2],
      [-3.4, 0, 2.0],
      [-1.2, 0, 2.0],
      [1.0, 0, 2.0],
      [3.2, 0, 2.0],
      [-3.4, 0, 4.2],
      [-1.2, 0, 4.2],
      [1.0, 0, 4.2],
      [3.2, 0, 4.2],
    ] as [number, number, number][],
    []
  );
  const geos = useMemo(
    () => ({
      ceiling: getBoxGeo(7.6, 0.14, 7.2),
      ceilLamp: getCylGeo(0.28, 0.28, 0.07, 16),
      senjaPlane: getPlaneGeo(2.0, 2.4),
      sun: getSphereGeo(0.28, 18, 14),
      glow: getSphereGeo(0.48, 16, 12),
      rod: getCylGeo(0.025, 0.025, 1.85, 10),
      rodKnob: getSphereGeo(0.045, 8, 8),
      curtain: getCylGeo(0.16, 0.2, 1.65, 10),
    }),
    []
  );
  const mats = useMemo(
    () => ({
      ceil: getToonMat("#F3EFE6", "bd4Ceil"),
      ceilLamp: getBasicMat("#FFFDF2", true, "bd4Lamp"),
      senja: new THREE.MeshBasicMaterial({ map: senjaTex }),
      sun: new THREE.MeshBasicMaterial({ color: "#FF8A1D" }),
      glow: new THREE.MeshBasicMaterial({ color: "#FDBA74", transparent: true, opacity: 0.45, depthWrite: false }),
      curtain: getToonMat("#D97757", "bd4Curtain"),
      rod: new THREE.MeshStandardMaterial({ color: "#94A3B8", metalness: 0.5, roughness: 0.3 }),
    }),
    [senjaTex]
  );

  return (
    <group visible={visible}>
      {floorTiles.map((p, i) => (
        <GlbProp key={i} rec={bundle["assets/furniture/floorFull.glb"]} position={p} scale={2.2} />
      ))}

      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[-3.0, FLOOR_Y, -2.35]} scale={2.2} />
      <GlbPropV2 rec={bundle["assets/furniture/wallWindow.glb"]} position={[-0.8, FLOOR_Y, -2.35]} scale={2.2} clearWindowGlass />
      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[1.4, FLOOR_Y, -2.35]} scale={2.2} />

      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[-3.0, FLOOR_Y, -0.15]} rotation={[0, Math.PI / 2, 0]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[-3.0, FLOOR_Y, 2.05]} rotation={[0, Math.PI / 2, 0]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[-3.0, FLOOR_Y, 4.25]} rotation={[0, Math.PI / 2, 0]} scale={2.2} />

      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[3.6, FLOOR_Y, -2.35]} rotation={[0, -Math.PI / 2, 0]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[3.6, FLOOR_Y, -0.15]} rotation={[0, -Math.PI / 2, 0]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[3.6, FLOOR_Y, 2.05]} rotation={[0, -Math.PI / 2, 0]} scale={2.2} />

      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[-3.0, FLOOR_Y, 4.25]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[-0.8, FLOOR_Y, 4.25]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[1.4, FLOOR_Y, 4.25]} scale={2.2} />

      <mesh geometry={geos.ceiling} material={mats.ceil} receiveShadow position={[0.3, 2.98, 0.95]} />
      <mesh geometry={geos.ceilLamp} material={mats.ceilLamp} position={[0.0, 2.89, 0.35]} />

      <mesh geometry={geos.senjaPlane} material={mats.senja} position={[0.3, 1.68, -3.15]} />
      <mesh ref={sunOrbRef} geometry={geos.sun} material={mats.sun} position={[0.3, 2.05, -2.75]} />
      <mesh ref={sunGlowRef} geometry={geos.glow} material={mats.glow} position={[0.3, 2.05, -2.75]} />

      <group position={[0.3, 1.7, -2.28]}>
        <mesh geometry={geos.rod} material={mats.rod} castShadow position={[0, 0.88, 0.04]} rotation={[0, 0, Math.PI / 2]} />
        <mesh geometry={geos.rodKnob} material={mats.rod} position={[-0.94, 0.88, 0.04]} />
        <mesh geometry={geos.rodKnob} material={mats.rod} position={[0.94, 0.88, 0.04]} />
        <mesh geometry={geos.curtain} material={mats.curtain} castShadow position={[-0.64, 0.05, 0.03]} scale={[0.9, 1, 0.55]} />
        <mesh geometry={geos.curtain} material={mats.curtain} castShadow position={[-0.44, 0.05, 0.03]} scale={[0.7, 1, 0.5]} />
        <mesh geometry={geos.curtain} material={mats.curtain} castShadow position={[0.64, 0.05, 0.03]} scale={[0.9, 1, 0.55]} />
        <mesh geometry={geos.curtain} material={mats.curtain} castShadow position={[0.44, 0.05, 0.03]} scale={[0.7, 1, 0.5]} />
      </group>

      {/* Furniture: lamp & laptop raised accurately to cabinet top (0.692m) and desk top (0.959m) with +4mm clearance */}
      <GlbProp rec={bundle["assets/furniture/bedDouble.glb"]} position={[-2.35, FLOOR_Y, 0.15]} scale={[2.0, 1.12, 2.0]} />
      <GlbProp rec={bundle["assets/furniture/cabinetBedDrawerTable.glb"]} position={[-0.05, FLOOR_Y, -1.85]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/lampRoundTable.glb"]} position={[0.1, FLOOR_Y + 0.583, -1.94]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/desk.glb"]} position={[1.35, FLOOR_Y, -1.35]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/laptop.glb"]} position={[1.73, FLOOR_Y + 0.849, -1.55]} rotation={[0, -0.25, 0]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/chairDesk.glb"]} position={[1.8, FLOOR_Y, -0.35]} rotation={[0, 2.75, 0]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/pottedPlant.glb"]} position={[-2.55, FLOOR_Y, 0.95]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/rugRectangle.glb"]} position={[-2.35, FLOOR_Y, 2.05]} scale={[2.0, 1.8, 2.0]} />

      <directionalLight
        ref={windowLightRef}
        position={[0.35, 2.2, -5.8]}
        intensity={0.4}
        color="#FF7E24"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-radius={4}
        shadow-camera-left={-3.6}
        shadow-camera-right={3.6}
        shadow-camera-top={3.6}
        shadow-camera-bottom={-3.6}
        shadow-camera-near={1}
        shadow-camera-far={16}
        shadow-normalBias={0.048}
        shadow-bias={-0.0008}
      />
    </group>
  );
});
BedroomV4Set.displayName = "BedroomV4Set";

// ---------------- JALAN RAYA V4 (Clean Sign Spacing, Zero Tree/Sign/House Intersection) ----------------
export const RoadV4Set: React.FC<{
  visible: boolean;
  bundle: Record<string, LoadedAssetRecord>;
  motoRef: React.RefObject<THREE.Group | null>;
  frontWheelRef: React.RefObject<THREE.Group | null>;
  rearWheelRef: React.RefObject<THREE.Group | null>;
  steerRef: React.RefObject<THREE.Group | null>;
  leftWristRef?: React.RefObject<THREE.Group | null>;
  rightWristRef?: React.RefObject<THREE.Group | null>;
  windRef?: React.RefObject<THREE.Group | null>;
  showRiderHands?: boolean;
}> = React.memo(({ visible, bundle, motoRef, frontWheelRef, rearWheelRef, steerRef, leftWristRef, rightWristRef, windRef, showRiderHands = false }) => {
  const SIDEWALK_Y = 0.16;
  const roadXs = useMemo(() => [-8, 0, 8, 16, 24, 32], []);
  const lawnGeo = useMemo(() => getBoxGeo(72, 0.16, 24), []);
  const lawnMat = useMemo(() => getToonMat("#6A994E", "rv4Lawn"), []);

  const houseConfigs = useMemo(
    () => [
      { x: -7.5, asset: "assets/suburban/building-type-a.glb", scale: 4.3 },
      { x: 0.2, asset: "assets/suburban/building-type-c.glb", scale: 4.3 },
      { x: 8.0, asset: "assets/suburban/building-type-f.glb", scale: 4.3 },
      { x: 15.8, asset: "assets/suburban/building-type-h.glb", scale: 4.3 },
      { x: 23.6, asset: "assets/suburban/building-type-j.glb", scale: 4.3 },
      { x: 31.4, asset: "assets/suburban/building-type-b.glb", scale: 4.3 },
    ],
    []
  );

  return (
    <group visible={visible}>
      <mesh geometry={lawnGeo} material={lawnMat} receiveShadow position={[12, SIDEWALK_Y - 0.085, -15.8]} />

      {roadXs.map((rx, idx) => (
        <React.Fragment key={rx}>
          <GlbProp
            rec={bundle["assets/roads/road-straight.glb"]}
            position={[rx, 0, 0]}
            rotation={[0, Math.PI / 2, 0]}
            scale={8.0}
          />
          <GlbProp rec={bundle["assets/roads/light-curved.glb"]} position={[rx - 2.6, SIDEWALK_Y, -3.55]} scale={5.6} />
          <GlbProp
            rec={bundle[idx % 2 === 0 ? "assets/suburban/tree-large.glb" : "assets/suburban/tree-small.glb"]}
            position={[rx + 3.8, SIDEWALK_Y, -4.45]}
            scale={idx % 2 === 0 ? 4.8 : 4.6}
          />
          <GlbProp rec={bundle["assets/suburban/fence-low.glb"]} position={[rx + 3.8, SIDEWALK_Y, -5.8]} scale={2.0} />
        </React.Fragment>
      ))}

      {/* Street signs clear of trees & streetlights */}
      <GlbProp rec={bundle["assets/roads/road-sign-street.glb"]} position={[1.8, SIDEWALK_Y, -3.4]} scale={5.6} />
      <GlbProp rec={bundle["assets/roads/road-sign-street.glb"]} position={[9.8, SIDEWALK_Y, -3.4]} scale={5.6} />

      {houseConfigs.map((h) => (
        <React.Fragment key={h.x}>
          <GlbProp rec={bundle[h.asset]} position={[h.x, SIDEWALK_Y, -8.4]} scale={h.scale} />
          <GlbProp rec={bundle["assets/suburban/driveway-short.glb"]} position={[h.x, SIDEWALK_Y + 0.004, -4.85]} scale={6.5} />
        </React.Fragment>
      ))}

      <CodeScooter3D
        motoRef={motoRef}
        frontWheelRef={frontWheelRef}
        rearWheelRef={rearWheelRef}
        steerRef={steerRef}
        leftWristRef={leftWristRef}
        rightWristRef={rightWristRef}
        windRef={windRef}
        showRiderHands={showRiderHands}
      />
    </group>
  );
});
RoadV4Set.displayName = "RoadV4Set";

// ---------------- WARDROBE V4 (Lamp +4mm clean on cabinet) ----------------
export const WardrobeV4Set: React.FC<{
  visible: boolean;
  bundle: Record<string, LoadedAssetRecord>;
}> = React.memo(({ visible, bundle }) => {
  const FLOOR_Y = 0.11;
  const ceilGeo = useMemo(() => getBoxGeo(5.2, 0.14, 5.2), []);
  const ceilMat = useMemo(() => getToonMat("#CBD5E1", "wv4Ceil"), []);
  return (
    <group visible={visible}>
      {[
        [-2.4, 0, -0.2],
        [-0.2, 0, -0.2],
        [-2.4, 0, 2.0],
        [-0.2, 0, 2.0],
      ].map((p, i) => (
        <GlbProp key={i} rec={bundle["assets/furniture/floorFull.glb"]} position={p as [number, number, number]} scale={2.2} />
      ))}
      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[-2.4, FLOOR_Y, -2.0]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[-0.2, FLOOR_Y, -2.0]} scale={2.2} />
      <mesh geometry={ceilGeo} material={ceilMat} receiveShadow position={[-0.2, 2.98, 0.2]} />
      <GlbProp rec={bundle["assets/furniture/bookcaseClosedDoors.glb"]} position={[-0.7, FLOOR_Y, -1.25]} scale={2.6} />
      <GlbProp rec={bundle["assets/furniture/cabinetBedDrawerTable.glb"]} position={[0.75, FLOOR_Y, -1.35]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/lampRoundTable.glb"]} position={[0.92, FLOOR_Y + 0.583, -1.4]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/rugRectangle.glb"]} position={[-1.55, FLOOR_Y, 1.3]} scale={[2.0, 1.8, 1.8]} />
    </group>
  );
});
WardrobeV4Set.displayName = "WardrobeV4Set";
