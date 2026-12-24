import React, { useMemo } from "react";
import * as THREE from "three";
import { getSkyMat } from "./IndonesianScene";
import { cloneAssetScene, LoadedAssetRecord } from "./assetLoader";
import { NOINK } from "./post/ink";
import { getBasicMat, getBoxGeo, getCylGeo, getSphereGeo, getToonMat } from "./shared3d";
import { LocationId } from "./V2Sets";

export const TOY_FULL_ASSETS = [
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

export type ToyFullLocationId = LocationId | "outro";

export const GlbProp: React.FC<{
  rec: LoadedAssetRecord;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number] | number;
  noGlassShadow?: boolean;
}> = React.memo(({ rec, position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, noGlassShadow = false }) => {
  const obj = useMemo(() => {
    const cloned = cloneAssetScene(rec);
    if (noGlassShadow) {
      cloned.traverse((o) => {
        if (o instanceof THREE.Mesh && (o.name.toLowerCase().includes("window") || o.name.toLowerCase().includes("glass"))) {
          o.castShadow = false;
        }
      });
    }
    return cloned;
  }, [rec, noGlassShadow]);
  const s: [number, number, number] = typeof scale === "number" ? [scale, scale, scale] : scale;
  return <primitive object={obj} position={position} rotation={rotation} scale={s} />;
});
GlbProp.displayName = "GlbProp";

export const SkyBackdropDome: React.FC = React.memo(() => {
  const geo = useMemo(() => getSphereGeo(360, 20, 14), []);
  const mat = useMemo(() => getSkyMat(), []);
  return <mesh geometry={geo} material={mat} onUpdate={(o) => o.layers.set(NOINK)} />;
});
SkyBackdropDome.displayName = "SkyBackdropDome";

// ---------------- 1. TERAS RUMAH (Scene 1: Kenney Furniture + Kenney Road) ----------------
export const TerasKenneySet: React.FC<{
  visible: boolean;
  bundle: Record<string, LoadedAssetRecord>;
}> = React.memo(({ visible, bundle }) => {
  const roofGeo = useMemo(() => getBoxGeo(7.0, 0.16, 3.2), []);
  const roofMat = useMemo(() => getToonMat("#C85C3A", "tkRoof"), []);
  const floorTiles = useMemo(
    () => [
      [-3.2, 0, -0.2],
      [-1.0, 0, -0.2],
      [1.2, 0, -0.2],
      [-3.2, 0, 2.0],
      [-1.0, 0, 2.0],
      [1.2, 0, 2.0],
    ] as [number, number, number][],
    []
  );
  const FLOOR_Y = 0.11;

  return (
    <group visible={visible}>
      {/* Road in foreground (Kenney Roads, asphalt y=0.08, sidewalk y=0.16 at z~+3.6..-3.6) */}
      {[-8, 0, 8].map((rx) => (
        <GlbProp
          key={rx}
          rec={bundle["assets/roads/road-straight.glb"]}
          position={[rx, 0, 4.4]}
          rotation={[0, Math.PI / 2, 0]}
          scale={8.0}
        />
      ))}
      <GlbProp rec={bundle["assets/roads/light-curved.glb"]} position={[-4.5, 0.16, 1.0]} scale={6.0} />
      <GlbProp rec={bundle["assets/roads/electricity-pole.glb"]} position={[4.5, 0.16, 1.0]} scale={6.0} />

      {/* Porch floor & wall facade built from Kenney Furniture Kit */}
      {floorTiles.map((p, i) => (
        <GlbProp key={i} rec={bundle["assets/furniture/floorFull.glb"]} position={p} scale={2.2} />
      ))}
      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[-3.2, FLOOR_Y, -1.8]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/doorway.glb"]} position={[-1.0, FLOOR_Y, -1.8]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/wallWindow.glb"]} position={[1.2, FLOOR_Y, -1.8]} scale={2.2} />
      <mesh geometry={roofGeo} material={roofMat} castShadow position={[0.2, 3.02, -0.5]} rotation={[0.16, 0, 0]} />

      {/* Porch chair, side table, plants */}
      <GlbProp rec={bundle["assets/furniture/chairDesk.glb"]} position={[-1.75, FLOOR_Y, -0.6]} rotation={[0, 0.4, 0]} scale={2.1} />
      <GlbProp rec={bundle["assets/furniture/cabinetBedDrawerTable.glb"]} position={[-2.35, FLOOR_Y, -1.1]} scale={2.1} />
      <GlbProp rec={bundle["assets/furniture/pottedPlant.glb"]} position={[-2.6, FLOOR_Y, 0.6]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/pottedPlant.glb"]} position={[2.6, FLOOR_Y, 0.6]} scale={2.2} />
    </group>
  );
});
TerasKenneySet.displayName = "TerasKenneySet";

// ---------------- 2. PIE STAGE (Scenes 2, 4a, 7a) ----------------
export const PieKenneySet: React.FC<{ visible: boolean }> = React.memo(({ visible }) => {
  const floorGeo = useMemo(() => getBoxGeo(40, 0.1, 40), []);
  const floorMat = useMemo(() => getToonMat("#DCE7F3", "pkFloor"), []);
  const podGeo = useMemo(() => getCylGeo(2.8, 3.1, 0.18, 24), []);
  const podMat = useMemo(() => getToonMat("#F8FAFC", "pkPod"), []);
  return (
    <group visible={visible}>
      <mesh geometry={floorGeo} material={floorMat} receiveShadow position={[0, -0.05, 0]} />
      <mesh geometry={podGeo} material={podMat} receiveShadow position={[0.25, 0.05, 0.5]} />
    </group>
  );
});
PieKenneySet.displayName = "PieKenneySet";

// ---------------- 3. KAMAR MANDI KENNEY (Scene 3) ----------------
export const BathroomKenneySet: React.FC<{
  visible: boolean;
  bundle: Record<string, LoadedAssetRecord>;
  waterDropRef: React.RefObject<THREE.Mesh | null>;
}> = React.memo(({ visible, bundle, waterDropRef }) => {
  const FLOOR_Y = 0.11;
  const floorTiles = useMemo(
    () => [
      [-2.4, 0, -0.2],
      [-0.2, 0, -0.2],
      [-2.4, 0, 2.0],
      [-0.2, 0, 2.0],
    ] as [number, number, number][],
    []
  );
  const geos = useMemo(
    () => ({
      bucket: getCylGeo(0.28, 0.22, 0.44, 12),
      water: getCylGeo(0.25, 0.25, 0.04, 12),
      drop: getSphereGeo(0.042, 8, 8),
    }),
    []
  );
  const mats = useMemo(
    () => ({
      bucket: getToonMat("#2563EB", "bkBucket"),
      water: getBasicMat("#38BDF8", true, "bkWater"),
    }),
    []
  );

  return (
    <group visible={visible}>
      {floorTiles.map((p, i) => (
        <GlbProp key={i} rec={bundle["assets/furniture/floorFull.glb"]} position={p} scale={2.2} />
      ))}
      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[-2.4, FLOOR_Y, -2.0]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[-0.2, FLOOR_Y, -2.0]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[-2.4, FLOOR_Y, 0.2]} rotation={[0, Math.PI / 2, 0]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[2.0, FLOOR_Y, -2.0]} rotation={[0, -Math.PI / 2, 0]} scale={2.2} />

      {/* Kenney Shower, Toilet, Sink & Mirror */}
      <GlbProp rec={bundle["assets/furniture/shower.glb"]} position={[-2.2, FLOOR_Y, -0.7]} rotation={[0, Math.PI / 2, 0]} scale={1.15} />
      <GlbProp rec={bundle["assets/furniture/toiletSquare.glb"]} position={[1.25, FLOOR_Y, -1.1]} scale={2.0} />
      <GlbProp rec={bundle["assets/furniture/bathroomSink.glb"]} position={[0.1, FLOOR_Y + 0.85, -1.45]} scale={2.0} />
      <GlbProp rec={bundle["assets/furniture/bathroomMirror.glb"]} position={[0.15, FLOOR_Y + 1.35, -1.85]} scale={2.0} />

      {/* Bucket + dripping water */}
      <group position={[-1.05, FLOOR_Y, -0.85]}>
        <mesh geometry={geos.bucket} material={mats.bucket} castShadow position={[0, 0.22, 0]} />
        <mesh geometry={geos.water} material={mats.water} position={[0, 0.4, 0]} />
        <mesh ref={waterDropRef} geometry={geos.drop} material={mats.water} position={[0, 0.78, 0]} />
      </group>
    </group>
  );
});
BathroomKenneySet.displayName = "BathroomKenneySet";

// ---------------- 4. KAMAR TIDUR KENNEY + MATAHARI & CAHAYA JENDELA SENJA (Scenes 4b, 5, 6) ----------------
export const BedroomKenneySet: React.FC<{
  visible: boolean;
  bundle: Record<string, LoadedAssetRecord>;
  sunOrbRef: React.RefObject<THREE.Mesh | null>;
  sunGlowRef: React.RefObject<THREE.Mesh | null>;
  windowLightRef: React.RefObject<THREE.DirectionalLight | null>;
}> = React.memo(({ visible, bundle, sunOrbRef, sunGlowRef, windowLightRef }) => {
  const FLOOR_Y = 0.11;
  const floorTiles = useMemo(
    () => [
      [-3.4, 0, -1],
      [-1.2, 0, -1],
      [1.0, 0, -1],
      [-3.4, 0, 1.2],
      [-1.2, 0, 1.2],
      [1.0, 0, 1.2],
      [-3.4, 0, 3.4],
      [-1.2, 0, 3.4],
      [1.0, 0, 3.4],
    ] as [number, number, number][],
    []
  );
  const sunGeo = useMemo(() => getSphereGeo(1.1, 18, 14), []);
  const glowGeo = useMemo(() => getSphereGeo(1.8, 16, 12), []);
  const sunMat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#FF7A18" }), []);
  const glowMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: "#FDBA74", transparent: true, opacity: 0.38, depthWrite: false }),
    []
  );

  return (
    <group visible={visible}>
      {floorTiles.map((p, i) => (
        <GlbProp key={i} rec={bundle["assets/furniture/floorFull.glb"]} position={p} scale={2.2} />
      ))}

      {/* Back Walls + Open Window (window glass does not block incoming sunset light!) */}
      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[-3.0, FLOOR_Y, -2.35]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/wallWindow.glb"]} position={[-0.8, FLOOR_Y, -2.35]} scale={2.2} noGlassShadow />
      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[1.4, FLOOR_Y, -2.35]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[-3.0, FLOOR_Y, -0.15]} rotation={[0, Math.PI / 2, 0]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[-3.0, FLOOR_Y, 2.05]} rotation={[0, Math.PI / 2, 0]} scale={2.2} />

      {/* Double Bed [2.0, 1.12, 2.0] => mattress top = 0.401m, flush with seated feet on 0.128m rug! */}
      <GlbProp rec={bundle["assets/furniture/bedDouble.glb"]} position={[-2.35, FLOOR_Y, 0.15]} scale={[2.0, 1.12, 2.0]} />

      {/* Nightstand, Lamp, Desk, Laptop, Chair, Plant */}
      <GlbProp rec={bundle["assets/furniture/cabinetBedDrawerTable.glb"]} position={[-0.05, FLOOR_Y, -1.85]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/lampRoundTable.glb"]} position={[0.1, FLOOR_Y + 0.578, -1.94]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/desk.glb"]} position={[1.0, FLOOR_Y, -1.35]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/laptop.glb"]} position={[1.38, FLOOR_Y + 0.75, -1.55]} rotation={[0, -0.25, 0]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/chairDesk.glb"]} position={[1.55, FLOOR_Y, -0.35]} rotation={[0, 2.75, 0]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/pottedPlant.glb"]} position={[-2.55, FLOOR_Y, 0.95]} scale={2.2} />

      {/* Rug [2.0, 1.8, 2.0] => top y = 0.128m */}
      <GlbProp rec={bundle["assets/furniture/rugRectangle.glb"]} position={[-2.35, FLOOR_Y, 2.05]} scale={[2.0, 1.8, 2.0]} />

      {/* Setting Sun Orb + Corona visible directly through bedroom window */}
      <mesh ref={sunOrbRef} geometry={sunGeo} material={sunMat} position={[-1.55, 2.2, -14]} onUpdate={(o) => o.layers.set(NOINK)} />
      <mesh ref={sunGlowRef} geometry={glowGeo} material={glowMat} position={[-1.55, 2.2, -14]} onUpdate={(o) => o.layers.set(NOINK)} />

      {/* Directional Window Light streaming inward & casting elongating orange shadows across bed/floor */}
      <directionalLight
        ref={windowLightRef}
        position={[0.15, 2.6, -8.0]}
        intensity={0.4}
        color="#FF7A18"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
        shadow-camera-near={1}
        shadow-camera-far={22}
        shadow-bias={-0.0005}
      />
    </group>
  );
});
BedroomKenneySet.displayName = "BedroomKenneySet";

// ---------------- 5. JALAN RAYA KENNEY + MOTOR POLY (Scenes 7b & 8) ----------------
export const RoadKenneySet: React.FC<{
  visible: boolean;
  bundle: Record<string, LoadedAssetRecord>;
  motoRef: React.RefObject<THREE.Group | null>;
}> = React.memo(({ visible, bundle, motoRef }) => {
  const S_ROAD = 8.0;
  const SIDEWALK_Y = 0.16;
  const roadXs = useMemo(() => [-8, 0, 8, 16, 24], []);
  const bgWallXs = useMemo(() => [-10, -8, -6, -4, -2, 0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24], []);

  return (
    <group visible={visible}>
      {roadXs.map((rx, idx) => (
        <React.Fragment key={rx}>
          <GlbProp
            rec={bundle["assets/roads/road-straight.glb"]}
            position={[rx, 0, 0]}
            rotation={[0, Math.PI / 2, 0]}
            scale={S_ROAD}
          />
          {idx % 2 === 1 && (
            <GlbProp rec={bundle["assets/roads/light-curved.glb"]} position={[rx, SIDEWALK_Y, -3.65]} scale={6.0} />
          )}
          {idx % 2 === 0 && (
            <GlbProp rec={bundle["assets/roads/electricity-pole.glb"]} position={[rx + 2.2, SIDEWALK_Y, -3.85]} scale={6.0} />
          )}
        </React.Fragment>
      ))}
      <GlbProp rec={bundle["assets/roads/road-sign-street.glb"]} position={[3.2, SIDEWALK_Y, -3.4]} scale={6.0} />
      <GlbProp rec={bundle["assets/roads/road-sign-street.glb"]} position={[14.0, SIDEWALK_Y, -3.4]} scale={6.0} />

      {bgWallXs.map((bx, i) => (
        <GlbProp
          key={bx}
          rec={
            i % 3 === 1
              ? bundle["assets/furniture/wallWindow.glb"]
              : i % 5 === 0
              ? bundle["assets/furniture/doorway.glb"]
              : bundle["assets/furniture/wall.glb"]
          }
          position={[bx, SIDEWALK_Y, -5.2]}
          scale={2.2}
        />
      ))}

      {/* Poly by Google Motorcycle moving cleanly along road asphalt */}
      <group ref={motoRef} position={[0, 0.08, 0]} rotation={[0, -Math.PI / 2, 0]} scale={0.014}>
        <GlbProp rec={bundle["assets/moto/motorcycle.glb"]} />
      </group>
    </group>
  );
});
RoadKenneySet.displayName = "RoadKenneySet";

// ---------------- 6. SOFA RUANG TAMU KENNEY (Scene 9b) ----------------
export const SofaKenneySet: React.FC<{
  visible: boolean;
  bundle: Record<string, LoadedAssetRecord>;
}> = React.memo(({ visible, bundle }) => {
  const FLOOR_Y = 0.11;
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
      <GlbProp rec={bundle["assets/furniture/wallWindow.glb"]} position={[-0.2, FLOOR_Y, -2.0]} scale={2.2} />
      {/* loungeSofa width=0.98 * 2.5 = 2.45m, seat top ~0.34m above floor */}
      <GlbProp rec={bundle["assets/furniture/loungeSofa.glb"]} position={[-1.2, FLOOR_Y, -0.75]} scale={[2.5, 1.35, 2.2]} />
      <GlbProp rec={bundle["assets/furniture/rugRectangle.glb"]} position={[-1.55, FLOOR_Y, 1.3]} scale={[2.0, 1.8, 1.8]} />
      <GlbProp rec={bundle["assets/furniture/pottedPlant.glb"]} position={[1.5, FLOOR_Y, -1.35]} scale={2.2} />
    </group>
  );
});
SofaKenneySet.displayName = "SofaKenneySet";

// ---------------- 7. LEMARI KAMAR TEMAN KENNEY (Scene 9c) ----------------
export const WardrobeKenneySet: React.FC<{
  visible: boolean;
  bundle: Record<string, LoadedAssetRecord>;
}> = React.memo(({ visible, bundle }) => {
  const FLOOR_Y = 0.11;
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
      <GlbProp rec={bundle["assets/furniture/bookcaseClosedDoors.glb"]} position={[-0.7, FLOOR_Y, -1.25]} scale={2.6} />
      <GlbProp rec={bundle["assets/furniture/cabinetBedDrawerTable.glb"]} position={[0.75, FLOOR_Y, -1.35]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/rugRectangle.glb"]} position={[-1.55, FLOOR_Y, 1.3]} scale={[2.0, 1.8, 1.8]} />
    </group>
  );
});
WardrobeKenneySet.displayName = "WardrobeKenneySet";
