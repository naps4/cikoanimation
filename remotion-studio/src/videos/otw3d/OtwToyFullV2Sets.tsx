import React, { useMemo } from "react";
import * as THREE from "three";
import { cloneAssetScene, LoadedAssetRecord } from "./assetLoader";
import { GlbProp } from "./OtwToyFullSets";
import { getBasicMat, getBoxGeo, getCylGeo, getPlaneGeo, getSphereGeo, getToonMat } from "./shared3d";

export const GlbPropV2: React.FC<{
  rec: LoadedAssetRecord;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number] | number;
  clearWindowGlass?: boolean;
}> = React.memo(({ rec, position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, clearWindowGlass = false }) => {
  const obj = useMemo(() => {
    const cloned = cloneAssetScene(rec);
    if (clearWindowGlass) {
      cloned.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          const isGlassMesh = o.name.toLowerCase() === "window" || o.name.toLowerCase().includes("glass");
          if (isGlassMesh) {
            o.castShadow = false;
            o.receiveShadow = false;
          }
          const makeClear = (mat: THREE.Material) => {
            if (mat.name.toLowerCase().includes("glass")) {
              return new THREE.MeshBasicMaterial({
                color: "#FFF1DF",
                transparent: true,
                opacity: 0.14,
                depthWrite: false,
              });
            }
            return mat;
          };
          if (Array.isArray(o.material)) {
            o.material = o.material.map(makeClear);
          } else if (o.material) {
            o.material = makeClear(o.material);
          }
        }
      });
    }
    return cloned;
  }, [rec, clearWindowGlass]);
  const s: [number, number, number] = typeof scale === "number" ? [scale, scale, scale] : scale;
  return <primitive object={obj} position={position} rotation={rotation} scale={s} />;
});
GlbPropV2.displayName = "GlbPropV2";

export const TOY_FULL_V2_ASSETS = [
  "assets/furniture/floorFull.glb",
  "assets/furniture/wall.glb",
  "assets/furniture/wallWindow.glb",
  "assets/furniture/doorway.glb",
  "assets/furniture/bedDouble.glb",
  "assets/furniture/cabinetBedDrawerTable.glb",
  "assets/furniture/lampRoundTable.glb",
  "assets/furniture/desk.glb",
  "assets/furniture/chairDesk.glb",
  "assets/furniture/laptop.glb",
  "assets/furniture/rugRectangle.glb",
  "assets/furniture/pottedPlant.glb",
  "assets/furniture/shower.glb",
  "assets/furniture/bathtub.glb",
  "assets/furniture/toiletSquare.glb",
  "assets/furniture/bathroomSink.glb",
  "assets/furniture/bathroomMirror.glb",
  "assets/furniture/loungeSofa.glb",
  "assets/furniture/bookcaseClosedDoors.glb",
  "assets/moto/motorcycle.glb",
  "assets/roads/road-straight.glb",
  "assets/roads/light-curved.glb",
  "assets/roads/electricity-pole.glb",
  "assets/roads/road-sign-street.glb",
] as const;

export const TOY_FULL_V2_TEXS = ["bg/senja.jpeg"] as const;

let cachedTileTex: THREE.CanvasTexture | null = null;
function getBathTileMat(): THREE.MeshStandardMaterial {
  if (!cachedTileTex) {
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
    cachedTileTex = tex;
  }
  return new THREE.MeshStandardMaterial({ map: cachedTileTex, roughness: 0.55 });
}

// ---------------- ENCLOSED KAMAR MANDI (Ubin Dinding, Pintu, Bak Mandi, Keran + Air, Ember, Gayung, Wastafel) ----------------
export const BathroomV2Set: React.FC<{
  visible: boolean;
  bundle: Record<string, LoadedAssetRecord>;
  waterStreamRef: React.RefObject<THREE.Mesh | null>;
  waterDropRef: React.RefObject<THREE.Mesh | null>;
  waterRippleRef: React.RefObject<THREE.Mesh | null>;
  restGayungRef: React.RefObject<THREE.Group | null>;
}> = React.memo(({ visible, bundle, waterStreamRef, waterDropRef, waterRippleRef, restGayungRef }) => {
  const FLOOR_Y = 0.11;
  const tileWallMat = useMemo(() => getBathTileMat(), []);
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
      bucket: getCylGeo(0.27, 0.22, 0.44, 14),
      waterPool: getCylGeo(0.24, 0.24, 0.04, 14),
      faucetBase: getCylGeo(0.055, 0.055, 0.06, 10),
      faucetPipe: getCylGeo(0.028, 0.028, 0.36, 10),
      faucetNozzle: getCylGeo(0.024, 0.024, 0.1, 10),
      faucetKnob: getBoxGeo(0.09, 0.03, 0.03),
      waterStream: getCylGeo(0.02, 0.026, 0.56, 10),
      waterDrop: getSphereGeo(0.034, 8, 8),
      ripple: getCylGeo(0.14, 0.14, 0.015, 14),
      gayungCup: getCylGeo(0.1, 0.075, 0.13, 12),
      gayungHandle: getBoxGeo(0.03, 0.16, 0.03),
    }),
    []
  );
  const mats = useMemo(
    () => ({
      ceil: getToonMat("#F1F5F9", "bv2Ceil"),
      ceilLamp: getBasicMat("#FFFBEB", true, "bv2Lamp"),
      bucket: getToonMat("#2563EB", "bv2Bucket"),
      water: new THREE.MeshStandardMaterial({ color: "#38BDF8", transparent: true, opacity: 0.78, roughness: 0.15 }),
      chrome: new THREE.MeshStandardMaterial({ color: "#E2E8F0", metalness: 0.65, roughness: 0.25 }),
      knob: getToonMat("#EF4444", "bv2Knob"),
      gayung: getToonMat("#38BDF8", "bv2Gayung"),
    }),
    []
  );

  return (
    <group visible={visible}>
      {/* Enclosed floor, tiled walls (front wall at z=+4.4 closes box), and ceiling */}
      {floorTiles.map((p, i) => (
        <GlbProp key={i} rec={bundle["assets/furniture/floorFull.glb"]} position={p} scale={2.2} />
      ))}
      <mesh geometry={geos.wallPanelBack} material={tileWallMat} receiveShadow position={[-0.2, 1.54, -2.02]} />
      <mesh geometry={geos.wallPanelBack} material={tileWallMat} receiveShadow position={[-0.2, 1.54, 4.25]} />
      <mesh geometry={geos.wallPanelSide} material={tileWallMat} receiveShadow position={[-2.4, 1.54, 1.1]} />
      <mesh geometry={geos.wallPanelSide} material={tileWallMat} receiveShadow position={[2.02, 1.54, 1.1]} />
      <mesh geometry={geos.ceiling} material={mats.ceil} receiveShadow position={[-0.2, 2.98, 1.1]} />
      <mesh geometry={geos.ceilLamp} material={mats.ceilLamp} position={[-0.2, 2.89, 0.2]} />

      {/* Pintu kamar mandi on back-right wall (clearly visible in shot!) */}
      <GlbProp rec={bundle["assets/furniture/doorway.glb"]} position={[0.98, FLOOR_Y, -1.78]} rotation={[0, 0, 0]} scale={2.1} />

      {/* Bak mandi (bathtub) on left-back side (clearly visible beside bucket!) */}
      <GlbProp rec={bundle["assets/furniture/bathtub.glb"]} position={[-1.42, FLOOR_Y, -0.55]} rotation={[0, Math.PI / 2, 0]} scale={[1.2, 1.32, 1.2]} />

      {/* Shower on far-left back corner */}
      <GlbProp rec={bundle["assets/furniture/shower.glb"]} position={[-2.18, FLOOR_Y, -1.72]} rotation={[0, Math.PI / 2, 0]} scale={1.05} />

      {/* Toilet on right wall & Wastafel + Cermin center-right */}
      <GlbProp rec={bundle["assets/furniture/toiletSquare.glb"]} position={[1.48, FLOOR_Y, -0.55]} rotation={[0, -Math.PI / 2, 0]} scale={1.8} />
      <GlbProp rec={bundle["assets/furniture/bathroomSink.glb"]} position={[0.32, FLOOR_Y + 0.74, -1.48]} scale={1.8} />
      <GlbProp rec={bundle["assets/furniture/bathroomMirror.glb"]} position={[0.35, FLOOR_Y + 1.25, -1.88]} scale={1.8} />

      {/* Keran Air di Dinding + Ember + Air Mengalir + Gayung */}
      <group position={[-0.68, FLOOR_Y, -1.45]}>
        {/* Keran */}
        <group position={[0, 0.96, -0.52]}>
          <mesh geometry={geos.faucetBase} material={mats.chrome} rotation={[Math.PI / 2, 0, 0]} />
          <mesh geometry={geos.faucetPipe} material={mats.chrome} castShadow position={[0, 0, 0.18]} rotation={[Math.PI / 2, 0, 0]} />
          <mesh geometry={geos.faucetNozzle} material={mats.chrome} castShadow position={[0, -0.05, 0.34]} />
          <mesh geometry={geos.faucetKnob} material={mats.knob} position={[0, 0.05, 0.12]} />
        </group>

        {/* Flowing Water Stream & Drops pouring from nozzle (y=0.91, z=-0.18) straight into bucket (y=0.40, z=0) */}
        <mesh ref={waterStreamRef} geometry={geos.waterStream} material={mats.water} position={[0, 0.65, -0.18]} />
        <mesh ref={waterDropRef} geometry={geos.waterDrop} material={mats.water} position={[0, 0.72, -0.18]} />
        <mesh ref={waterRippleRef} geometry={geos.ripple} material={mats.water} position={[0, 0.415, -0.12]} />

        {/* Blue Bucket centered beneath faucet spout */}
        <group position={[0, 0, -0.16]}>
          <mesh geometry={geos.bucket} material={mats.bucket} castShadow position={[0, 0.22, 0]} />
          <mesh geometry={geos.waterPool} material={mats.water} position={[0, 0.4, 0]} />
        </group>

        {/* Resting Gayung beside bucket before Raka picks it up */}
        <group ref={restGayungRef} position={[0.38, 0.07, 0.05]} rotation={[0, -0.4, 0]}>
          <mesh geometry={geos.gayungCup} material={mats.gayung} castShadow />
          <mesh geometry={geos.gayungHandle} material={mats.gayung} castShadow position={[0.12, 0.03, 0]} rotation={[0, 0, Math.PI / 2]} />
        </group>
      </group>
    </group>
  );
});
BathroomV2Set.displayName = "BathroomV2Set";

// ---------------- ENCLOSED KAMAR TIDUR (Lantai, 4 Dinding, Plafon, Jendela senja.jpeg + Matahari + Tirai) ----------------
export const BedroomV2Set: React.FC<{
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
      frameTop: getBoxGeo(1.18, 0.08, 0.1),
      frameSide: getBoxGeo(0.08, 1.68, 0.1),
    }),
    []
  );
  const mats = useMemo(
    () => ({
      ceil: getToonMat("#F3EFE6", "bd2Ceil"),
      ceilLamp: getBasicMat("#FFFDF2", true, "bd2Lamp"),
      senja: new THREE.MeshBasicMaterial({ map: senjaTex }),
      sun: new THREE.MeshBasicMaterial({ color: "#FF8A1D" }),
      glow: new THREE.MeshBasicMaterial({ color: "#FDBA74", transparent: true, opacity: 0.45, depthWrite: false }),
      curtain: getToonMat("#D97757", "bd2Curtain"),
      wood: getToonMat("#7C4D2B", "bd2Frame"),
      rod: new THREE.MeshStandardMaterial({ color: "#94A3B8", metalness: 0.5, roughness: 0.3 }),
    }),
    [senjaTex]
  );

  return (
    <group visible={visible}>
      {/* Complete Floor */}
      {floorTiles.map((p, i) => (
        <GlbProp key={i} rec={bundle["assets/furniture/floorFull.glb"]} position={p} scale={2.2} />
      ))}

      {/* Back Wall with Window at [-0.8..+1.4] */}
      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[-3.0, FLOOR_Y, -2.35]} scale={2.2} />
      <GlbPropV2 rec={bundle["assets/furniture/wallWindow.glb"]} position={[-0.8, FLOOR_Y, -2.35]} scale={2.2} clearWindowGlass />
      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[1.4, FLOOR_Y, -2.35]} scale={2.2} />

      {/* Left Wall */}
      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[-3.0, FLOOR_Y, -0.15]} rotation={[0, Math.PI / 2, 0]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[-3.0, FLOOR_Y, 2.05]} rotation={[0, Math.PI / 2, 0]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[-3.0, FLOOR_Y, 4.25]} rotation={[0, Math.PI / 2, 0]} scale={2.2} />

      {/* Right Wall */}
      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[3.6, FLOOR_Y, -2.35]} rotation={[0, -Math.PI / 2, 0]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[3.6, FLOOR_Y, -0.15]} rotation={[0, -Math.PI / 2, 0]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[3.6, FLOOR_Y, 2.05]} rotation={[0, -Math.PI / 2, 0]} scale={2.2} />

      {/* Front Wall (behind camera z=+4.25) */}
      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[-3.0, FLOOR_Y, 4.25]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[-0.8, FLOOR_Y, 4.25]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[1.4, FLOOR_Y, 4.25]} scale={2.2} />

      {/* Full Enclosed Ceiling (Plafon) + Ceiling Lamp */}
      <mesh geometry={geos.ceiling} material={mats.ceil} receiveShadow position={[0.3, 2.98, 0.95]} />
      <mesh geometry={geos.ceilLamp} material={mats.ceilLamp} position={[0.0, 2.89, 0.35]} />

      {/* Window Scenic Backdrop (public/bg/senja.jpeg) + Separate Sun (layer 0 so main camera renders them!) */}
      <mesh geometry={geos.senjaPlane} material={mats.senja} position={[0.3, 1.68, -3.15]} />
      <mesh ref={sunOrbRef} geometry={geos.sun} material={mats.sun} position={[0.3, 2.05, -2.75]} />
      <mesh ref={sunGlowRef} geometry={geos.glow} material={mats.glow} position={[0.3, 2.05, -2.75]} />

      {/* Interior Window Frame & Curtains (bingkai dan tirai) around window opening x=[-0.12..+0.72, y=0.95..2.45] */}
      <group position={[0.3, 1.7, -2.28]}>
        <mesh geometry={geos.rod} material={mats.rod} castShadow position={[0, 0.88, 0.04]} rotation={[0, 0, Math.PI / 2]} />
        <mesh geometry={geos.rodKnob} material={mats.rod} position={[-0.94, 0.88, 0.04]} />
        <mesh geometry={geos.rodKnob} material={mats.rod} position={[0.94, 0.88, 0.04]} />
        {/* Left & Right Curtains */}
        <mesh geometry={geos.curtain} material={mats.curtain} castShadow position={[-0.64, 0.05, 0.03]} scale={[0.9, 1, 0.55]} />
        <mesh geometry={geos.curtain} material={mats.curtain} castShadow position={[-0.44, 0.05, 0.03]} scale={[0.7, 1, 0.5]} />
        <mesh geometry={geos.curtain} material={mats.curtain} castShadow position={[0.64, 0.05, 0.03]} scale={[0.9, 1, 0.55]} />
        <mesh geometry={geos.curtain} material={mats.curtain} castShadow position={[0.44, 0.05, 0.03]} scale={[0.7, 1, 0.5]} />
      </group>

      {/* Furniture (Bed, Nightstand, Lamp, Desk, Laptop, Chair, Plant, Rug) */}
      <GlbProp rec={bundle["assets/furniture/bedDouble.glb"]} position={[-2.35, FLOOR_Y, 0.15]} scale={[2.0, 1.12, 2.0]} />
      <GlbProp rec={bundle["assets/furniture/cabinetBedDrawerTable.glb"]} position={[-0.05, FLOOR_Y, -1.85]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/lampRoundTable.glb"]} position={[0.1, FLOOR_Y + 0.578, -1.94]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/desk.glb"]} position={[1.35, FLOOR_Y, -1.35]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/laptop.glb"]} position={[1.73, FLOOR_Y + 0.75, -1.55]} rotation={[0, -0.25, 0]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/chairDesk.glb"]} position={[1.8, FLOOR_Y, -0.35]} rotation={[0, 2.75, 0]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/pottedPlant.glb"]} position={[-2.55, FLOOR_Y, 0.95]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/rugRectangle.glb"]} position={[-2.35, FLOOR_Y, 2.05]} scale={[2.0, 1.8, 2.0]} />

      {/* Orange Directional Window Light casting elongating shadows from window onto bed & rug */}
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
BedroomV2Set.displayName = "BedroomV2Set";
