import React, { useMemo } from "react";
import * as THREE from "three";
import { LoadedAssetRecord } from "./assetLoader";
import { getSkyMat } from "./IndonesianScene";
import { GlbProp } from "./OtwToyFullSets";
import { GlbPropV2 } from "./OtwToyFullV2Sets";
import { getBasicMat, getBoxGeo, getCylGeo, getSphereGeo, getToonMat, getTorusGeo } from "./shared3d";

export const TOY_FULL_V3_ASSETS = [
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
  "assets/roads/road-straight.glb",
  "assets/roads/light-curved.glb",
  "assets/roads/electricity-pole.glb",
  "assets/roads/road-sign-street.glb",
  "assets/suburban/building-type-a.glb",
  "assets/suburban/building-type-b.glb",
  "assets/suburban/building-type-c.glb",
  "assets/suburban/building-type-d.glb",
  "assets/suburban/building-type-f.glb",
  "assets/suburban/building-type-h.glb",
  "assets/suburban/building-type-j.glb",
  "assets/suburban/tree-large.glb",
  "assets/suburban/tree-small.glb",
  "assets/suburban/driveway-short.glb",
  "assets/suburban/fence-low.glb",
  "assets/suburban/planter.glb",
] as const;

export const TOY_FULL_V3_TEXS = ["bg/senja.jpeg"] as const;

export const SCOOTER_WHEEL_RADIUS = 0.24;

export const SkyBackdropV3: React.FC = React.memo(() => {
  const geo = useMemo(() => getSphereGeo(360, 20, 14), []);
  const mat = useMemo(() => getSkyMat(), []);
  return <mesh geometry={geo} material={mat} />;
});
SkyBackdropV3.displayName = "SkyBackdropV3";

// ---------------- MOTOR MATIC 3D BUATAN KODE (Roda Depan & Belakang Terpisah + Berputar Presisi) ----------------
export const CodeScooter3D: React.FC<{
  motoRef: React.RefObject<THREE.Group | null>;
  frontWheelRef: React.RefObject<THREE.Group | null>;
  rearWheelRef: React.RefObject<THREE.Group | null>;
  steerRef?: React.RefObject<THREE.Group | null>;
  leftWristRef?: React.RefObject<THREE.Group | null>;
  rightWristRef?: React.RefObject<THREE.Group | null>;
  windRef?: React.RefObject<THREE.Group | null>;
  showRiderHands?: boolean;
}> = React.memo(({ motoRef, frontWheelRef, rearWheelRef, steerRef, leftWristRef, rightWristRef, windRef, showRiderHands = false }) => {
  const geos = useMemo(
    () => ({
      tire: getTorusGeo(0.18, 0.06, 10, 22),
      rim: getCylGeo(0.145, 0.145, 0.085, 16),
      hub: getCylGeo(0.042, 0.042, 0.11, 12),
      brake: getCylGeo(0.108, 0.108, 0.018, 16),
      spoke: getBoxGeo(0.255, 0.024, 0.092),
      deck: getBoxGeo(0.58, 0.06, 0.44),
      underFrame: getBoxGeo(0.86, 0.08, 0.26),
      rearCowl: getBoxGeo(0.58, 0.23, 0.4),
      rearTailTrim: getBoxGeo(0.14, 0.16, 0.32),
      seat: getBoxGeo(0.62, 0.12, 0.35),
      frontShield: getBoxGeo(0.22, 0.64, 0.36),
      frontStripe: getBoxGeo(0.23, 0.42, 0.14),
      fender: getCylGeo(0.27, 0.27, 0.16, 12, ),
      forkTube: getCylGeo(0.026, 0.026, 0.48, 10),
      stem: getCylGeo(0.032, 0.032, 0.34, 10),
      handlebar: getCylGeo(0.024, 0.024, 0.68, 10),
      grip: getCylGeo(0.034, 0.034, 0.15, 10),
      headlight: getCylGeo(0.085, 0.075, 0.08, 14),
      taillight: getBoxGeo(0.06, 0.1, 0.18),
      visor: getBoxGeo(0.05, 0.2, 0.26),
      exhaust: getCylGeo(0.046, 0.038, 0.56, 12),
      plate: getBoxGeo(0.03, 0.11, 0.2),
      mirrorStalk: getCylGeo(0.014, 0.014, 0.18, 8),
      mirrorHead: getBoxGeo(0.04, 0.07, 0.11),
      gripPalm: getSphereGeo(0.042, 10, 8),
      gripFingerProx: getCylGeo(0.0105, 0.0095, 0.044, 8),
      gripFingerDist: getCylGeo(0.0095, 0.0082, 0.038, 8),
      gripThumb: getCylGeo(0.0115, 0.0095, 0.046, 8),
      windStreak: getCylGeo(0.006, 0.002, 0.56, 6),
    }),
    []
  );

  const mats = useMemo(
    () => ({
      tire: getToonMat("#1E2024", "csTire"),
      rim: getToonMat("#E2E8F0", "csRim"),
      spoke: getToonMat("#475569", "csSpoke"),
      brake: getToonMat("#94A3B8", "csBrake"),
      redBody: getToonMat("#DC2626", "csRed"),
      creamAccent: getToonMat("#FEF3C7", "csCream"),
      blackTrim: getToonMat("#18181B", "csBlack"),
      chrome: new THREE.MeshStandardMaterial({ color: "#E2E8F0", metalness: 0.72, roughness: 0.22 }),
      visor: new THREE.MeshStandardMaterial({ color: "#1E293B", transparent: true, opacity: 0.78, roughness: 0.15 }),
      headlight: getBasicMat("#FEF08A", true, "csHeadlight"),
      taillight: getBasicMat("#EF4444", true, "csTaillight"),
      plate: getBasicMat("#F8FAFC", true, "csPlate"),
      gripSkin: getToonMat("#FFD8B4", "csGripSkin"),
      wind: new THREE.MeshBasicMaterial({ color: "#F8FAFC", transparent: true, opacity: 0.45, depthWrite: false }),
    }),
    []
  );

  const renderWheel = (wRef: React.RefObject<THREE.Group | null>, pos: [number, number, number]) => (
    <group ref={wRef} position={pos}>
      <mesh geometry={geos.tire} material={mats.tire} castShadow />
      <mesh geometry={geos.rim} material={mats.rim} rotation={[Math.PI / 2, 0, 0]} />
      <mesh geometry={geos.hub} material={mats.chrome} rotation={[Math.PI / 2, 0, 0]} />
      <mesh geometry={geos.brake} material={mats.brake} position={[0, 0, 0.048]} rotation={[Math.PI / 2, 0, 0]} />
      {/* 3 cross spokes so rotational speed is unmistakably visible */}
      <mesh geometry={geos.spoke} material={mats.spoke} />
      <mesh geometry={geos.spoke} material={mats.spoke} rotation={[0, 0, Math.PI / 3]} />
      <mesh geometry={geos.spoke} material={mats.spoke} rotation={[0, 0, (2 * Math.PI) / 3]} />
    </group>
  );

  return (
    <group ref={motoRef} position={[0, 0.08, 0]}>
      {/* Separate Front & Rear Rotating Wheels */}
      {renderWheel(frontWheelRef, [0.58, SCOOTER_WHEEL_RADIUS, 0])}
      {renderWheel(rearWheelRef, [-0.56, SCOOTER_WHEEL_RADIUS, 0])}

      {/* Chassis, Floorboard, Rear Body (raised wheel arch so rear spoked wheel shows clearly!), Seat & Exhaust */}
      <mesh geometry={geos.underFrame} material={mats.blackTrim} castShadow position={[0.04, 0.23, 0]} />
      <mesh geometry={geos.deck} material={mats.blackTrim} castShadow receiveShadow position={[0.06, 0.275, 0]} />
      <mesh geometry={geos.rearCowl} material={mats.redBody} castShadow receiveShadow position={[-0.28, 0.545, 0]} />
      <mesh geometry={geos.rearTailTrim} material={mats.creamAccent} castShadow position={[-0.58, 0.54, 0]} rotation={[0, 0, 0.2]} />
      <mesh geometry={geos.seat} material={mats.blackTrim} castShadow receiveShadow position={[-0.24, 0.7, 0]} />
      <mesh geometry={geos.taillight} material={mats.taillight} position={[-0.66, 0.58, 0]} />
      <mesh geometry={geos.plate} material={mats.plate} position={[-0.68, 0.43, 0]} rotation={[0, 0, -0.15]} />
      <mesh geometry={geos.exhaust} material={mats.chrome} castShadow position={[-0.36, 0.28, 0.22]} rotation={[0, 0, Math.PI / 2 - 0.14]} />

      {/* Front Steering Assembly (Shield, Fender, Fork, Handlebars, Headlight, Mirrors) */}
      <group ref={steerRef}>
        <mesh geometry={geos.frontShield} material={mats.redBody} castShadow receiveShadow position={[0.41, 0.61, 0]} rotation={[0, 0, 0.24]} />
        <mesh geometry={geos.frontStripe} material={mats.creamAccent} castShadow position={[0.425, 0.63, 0]} rotation={[0, 0, 0.24]} />
        <mesh geometry={geos.fender} material={mats.redBody} castShadow position={[0.57, 0.36, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.46]} />
        <mesh geometry={geos.forkTube} material={mats.chrome} castShadow position={[0.5, 0.47, -0.1]} rotation={[0, 0, -0.3]} />
        <mesh geometry={geos.forkTube} material={mats.chrome} castShadow position={[0.5, 0.47, 0.1]} rotation={[0, 0, -0.3]} />
        <mesh geometry={geos.stem} material={mats.redBody} castShadow position={[0.36, 0.87, 0]} rotation={[0, 0, 0.2]} />
        <mesh geometry={geos.headlight} material={mats.headlight} position={[0.53, 0.72, 0]} rotation={[0, 0, -Math.PI / 2 + 0.15]} />
        <mesh geometry={geos.visor} material={mats.visor} castShadow position={[0.41, 1.07, 0]} rotation={[0, 0, 0.25]} />

        {/* Handlebars + Left & Right Grips + Mirrors + Parent-Child Gripping Rider Palms */}
        <group position={[0.315, 0.99, 0]}>
          <mesh geometry={geos.handlebar} material={mats.chrome} castShadow rotation={[Math.PI / 2, 0, 0]} />
          <mesh geometry={geos.grip} material={mats.blackTrim} castShadow position={[0, 0, -0.3]} rotation={[Math.PI / 2, 0, 0]} />
          <mesh geometry={geos.grip} material={mats.blackTrim} castShadow position={[0, 0, 0.3]} rotation={[Math.PI / 2, 0, 0]} />
          <mesh geometry={geos.mirrorStalk} material={mats.blackTrim} position={[0, 0.09, -0.24]} rotation={[-0.25, 0, 0]} />
          <mesh geometry={geos.mirrorStalk} material={mats.blackTrim} position={[0, 0.09, 0.24]} rotation={[0.25, 0, 0]} />
          <mesh geometry={geos.mirrorHead} material={mats.blackTrim} castShadow position={[-0.02, 0.18, -0.27]} />
          <mesh geometry={geos.mirrorHead} material={mats.blackTrim} castShadow position={[-0.02, 0.18, 0.27]} />

          {showRiderHands && (
            <>
              {[
                { z: 0.265, thumbDir: -1, wRef: leftWristRef },
                { z: -0.265, thumbDir: 1, wRef: rightWristRef },
              ].map((side) => (
                <group key={side.z} position={[0, 0, side.z]}>
                  {/* Palm resting flush on top-back of grip cylinder without penetrating core */}
                  <mesh
                    geometry={geos.gripPalm}
                    material={mats.gripSkin}
                    castShadow
                    position={[-0.048, 0.028, 0]}
                    rotation={[0, 0, -0.52]}
                    scale={[0.82, 0.62, 1.04]}
                  />
                  {/* Four curled fingers wrapping over top and front of grip bar */}
                  {[-0.027, -0.009, 0.009, 0.027].map((fz) => (
                    <React.Fragment key={fz}>
                      <mesh
                        geometry={geos.gripFingerProx}
                        material={mats.gripSkin}
                        castShadow
                        position={[0.0, 0.043, fz]}
                        rotation={[0, 0, -1.42]}
                      />
                      <mesh
                        geometry={geos.gripFingerDist}
                        material={mats.gripSkin}
                        castShadow
                        position={[0.036, 0.022, fz]}
                        rotation={[0, 0, -2.55]}
                      />
                    </React.Fragment>
                  ))}
                  {/* Opposable thumb wrapping underneath/inward */}
                  <mesh
                    geometry={geos.gripThumb}
                    material={mats.gripSkin}
                    castShadow
                    position={[-0.014, -0.034, side.thumbDir * 0.034]}
                    rotation={[side.thumbDir * 0.3, 0, -1.85]}
                  />
                  {/* Wrist target anchor for rider's forearm IK */}
                  <group ref={side.wRef} position={[-0.056, 0.034, 0]} />
                </group>
              ))}
            </>
          )}
        </group>
      </group>

      {/* Aerodynamic wind speed streaks (efek angin) trailing scooter */}
      {showRiderHands && (
        <group ref={windRef}>
          {[
            [0.45, 1.48, 0.42],
            [-0.25, 1.24, 0.52],
            [-0.55, 0.88, 0.48],
            [0.2, 1.38, -0.45],
            [-0.45, 0.96, -0.42],
            [-0.75, 0.62, 0.36],
          ].map((wp, idx) => (
            <mesh
              key={idx}
              geometry={geos.windStreak}
              material={mats.wind}
              position={[wp[0], wp[1], wp[2]]}
              rotation={[0, 0, Math.PI / 2]}
            />
          ))}
        </group>
      )}
    </group>
  );
});
CodeScooter3D.displayName = "CodeScooter3D";

// ---------------- 1. TERAS RUMAH UTUH KENNEY SUBURBAN (Scene 1: Pagi) ----------------
export const TerasV3Set: React.FC<{
  visible: boolean;
  bundle: Record<string, LoadedAssetRecord>;
}> = React.memo(({ visible, bundle }) => {
  const LAWN_Y = 0.16;
  const lawnGeo = useMemo(() => getBoxGeo(48, 0.16, 26), []);
  const lawnMat = useMemo(() => getToonMat("#6A994E", "tv3Lawn"), []);

  return (
    <group visible={visible}>
      {/* Neighborhood Road & Sidewalk */}
      {[-8, 0, 8, 16].map((rx) => (
        <GlbProp
          key={rx}
          rec={bundle["assets/roads/road-straight.glb"]}
          position={[rx, 0, 5.2]}
          rotation={[0, Math.PI / 2, 0]}
          scale={8.0}
        />
      ))}

      {/* Flush Green Lawn / Ground Pad for Houses & Yard (top exactly y = 0.16m) */}
      <mesh geometry={lawnGeo} material={lawnMat} receiveShadow position={[0, LAWN_Y - 0.085, -11.5]} />

      {/* Streetlight & Pole cleanly along sidewalk edge */}
      <GlbProp rec={bundle["assets/roads/light-curved.glb"]} position={[-4.5, LAWN_Y, 1.45]} scale={5.6} />
      <GlbProp rec={bundle["assets/roads/electricity-pole.glb"]} position={[4.5, LAWN_Y, 1.45]} scale={5.6} />

      {/* Whole Hero House (type-a fits 100% width+roof inside 9:16 frame!) & Neighbors */}
      <GlbProp rec={bundle["assets/suburban/building-type-a.glb"]} position={[0, LAWN_Y, -3.2]} scale={4.1} />
      <GlbProp rec={bundle["assets/suburban/building-type-b.glb"]} position={[-7.2, LAWN_Y, -3.5]} scale={4.1} />
      <GlbProp rec={bundle["assets/suburban/building-type-c.glb"]} position={[7.2, LAWN_Y, -3.5]} scale={4.1} />

      {/* Paved Driveway & Yard Planters/Fences/Trees (well spaced outside house footprint & sidewalk!) */}
      <GlbProp rec={bundle["assets/suburban/driveway-short.glb"]} position={[0.0, LAWN_Y + 0.004, -0.35]} scale={6.8} />
      <GlbProp rec={bundle["assets/suburban/planter.glb"]} position={[-2.0, LAWN_Y, -0.55]} scale={3.0} />
      <GlbProp rec={bundle["assets/suburban/planter.glb"]} position={[2.0, LAWN_Y, -0.55]} scale={3.0} />
      <GlbProp rec={bundle["assets/suburban/tree-large.glb"]} position={[-3.9, LAWN_Y, -2.0]} scale={4.4} />
      <GlbProp rec={bundle["assets/suburban/tree-small.glb"]} position={[3.9, LAWN_Y, -1.9]} scale={4.4} />
      <GlbProp rec={bundle["assets/suburban/fence-low.glb"]} position={[-3.3, LAWN_Y, 0.2]} scale={1.8} />
      <GlbProp rec={bundle["assets/suburban/fence-low.glb"]} position={[3.3, LAWN_Y, 0.2]} scale={1.8} />
    </group>
  );
});
TerasV3Set.displayName = "TerasV3Set";

// ---------------- 5. JALAN RAYA KENNEY + TROTOAR + LAMPU + POHON + RUMAH UTUH SUBURBAN + MOTOR RODA BERPUTAR ----------------
export const RoadV3Set: React.FC<{
  visible: boolean;
  bundle: Record<string, LoadedAssetRecord>;
  motoRef: React.RefObject<THREE.Group | null>;
  frontWheelRef: React.RefObject<THREE.Group | null>;
  rearWheelRef: React.RefObject<THREE.Group | null>;
  steerRef: React.RefObject<THREE.Group | null>;
}> = React.memo(({ visible, bundle, motoRef, frontWheelRef, rearWheelRef, steerRef }) => {
  const SIDEWALK_Y = 0.16;
  const roadXs = useMemo(() => [-8, 0, 8, 16, 24, 32], []);
  const lawnGeo = useMemo(() => getBoxGeo(72, 0.16, 24), []);
  const lawnMat = useMemo(() => getToonMat("#6A994E", "rv3Lawn"), []);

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
      {/* Lawn ground behind sidewalk (flush y = 0.16m so houses & trees sit grounded!) */}
      <mesh geometry={lawnGeo} material={lawnMat} receiveShadow position={[12, SIDEWALK_Y - 0.085, -15.8]} />

      {/* Kenney Road Tiles (asphalt + integrated trotoar curbs) */}
      {roadXs.map((rx, idx) => (
        <React.Fragment key={rx}>
          <GlbProp
            rec={bundle["assets/roads/road-straight.glb"]}
            position={[rx, 0, 0]}
            rotation={[0, Math.PI / 2, 0]}
            scale={8.0}
          />
          {/* Streetlights (lampu jalan) cleanly along sidewalk without obstructing houses */}
          <GlbProp rec={bundle["assets/roads/light-curved.glb"]} position={[rx - 2.6, SIDEWALK_Y, -3.55]} scale={5.6} />
          <GlbProp
            rec={bundle[idx % 2 === 0 ? "assets/suburban/tree-large.glb" : "assets/suburban/tree-small.glb"]}
            position={[rx + 3.8, SIDEWALK_Y, -4.45]}
            scale={idx % 2 === 0 ? 4.8 : 4.6}
          />
          <GlbProp rec={bundle["assets/suburban/fence-low.glb"]} position={[rx + 3.8, SIDEWALK_Y, -5.8]} scale={2.0} />
        </React.Fragment>
      ))}

      <GlbProp rec={bundle["assets/roads/road-sign-street.glb"]} position={[3.2, SIDEWALK_Y, -3.4]} scale={5.6} />
      <GlbProp rec={bundle["assets/roads/road-sign-street.glb"]} position={[13.6, SIDEWALK_Y, -3.4]} scale={5.6} />

      {/* Whole Suburban Houses (roof to ground cleanly behind sidewalk at z = -8.4) */}
      {houseConfigs.map((h) => (
        <React.Fragment key={h.x}>
          <GlbProp rec={bundle[h.asset]} position={[h.x, SIDEWALK_Y, -8.4]} scale={h.scale} />
          <GlbProp rec={bundle["assets/suburban/driveway-short.glb"]} position={[h.x, SIDEWALK_Y + 0.004, -4.85]} scale={6.5} />
        </React.Fragment>
      ))}

      {/* Code-Built Indonesian Motor Matic with Separate Rotating Wheels */}
      <CodeScooter3D motoRef={motoRef} frontWheelRef={frontWheelRef} rearWheelRef={rearWheelRef} steerRef={steerRef} />
    </group>
  );
});
RoadV3Set.displayName = "RoadV3Set";

// ---------------- 6. SOFA RUANG TAMU MALAM (Scene 9b: Malam) ----------------
export const SofaV3Set: React.FC<{
  visible: boolean;
  bundle: Record<string, LoadedAssetRecord>;
}> = React.memo(({ visible, bundle }) => {
  const FLOOR_Y = 0.11;
  const nightSkyGeo = useMemo(() => getBoxGeo(4.8, 3.2, 0.08), []);
  const nightSkyMat = useMemo(() => getBasicMat("#0F172A", true, "sv3Night"), []);
  const ceilGeo = useMemo(() => getBoxGeo(5.2, 0.14, 5.2), []);
  const ceilMat = useMemo(() => getToonMat("#CBD5E1", "sv3Ceil"), []);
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
      <GlbPropV2 rec={bundle["assets/furniture/wallWindow.glb"]} position={[-0.2, FLOOR_Y, -2.0]} scale={2.2} clearWindowGlass />
      <mesh geometry={nightSkyGeo} material={nightSkyMat} position={[0.2, 1.55, -2.45]} />
      <mesh geometry={ceilGeo} material={ceilMat} receiveShadow position={[-0.2, 2.98, 0.2]} />
      <GlbProp rec={bundle["assets/furniture/loungeSofa.glb"]} position={[-1.2, FLOOR_Y, -0.75]} scale={[2.5, 1.35, 2.2]} />
      <GlbProp rec={bundle["assets/furniture/rugRectangle.glb"]} position={[-1.55, FLOOR_Y, 1.3]} scale={[2.0, 1.8, 1.8]} />
      <GlbProp rec={bundle["assets/furniture/pottedPlant.glb"]} position={[1.5, FLOOR_Y, -1.35]} scale={2.2} />
    </group>
  );
});
SofaV3Set.displayName = "SofaV3Set";

// ---------------- 7. LEMARI KAMAR TEMAN MALAM (Scene 9c: Malam) ----------------
export const WardrobeV3Set: React.FC<{
  visible: boolean;
  bundle: Record<string, LoadedAssetRecord>;
}> = React.memo(({ visible, bundle }) => {
  const FLOOR_Y = 0.11;
  const ceilGeo = useMemo(() => getBoxGeo(5.2, 0.14, 5.2), []);
  const ceilMat = useMemo(() => getToonMat("#CBD5E1", "wv3Ceil"), []);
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
      <GlbProp rec={bundle["assets/furniture/lampRoundTable.glb"]} position={[0.92, FLOOR_Y + 0.578, -1.4]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/rugRectangle.glb"]} position={[-1.55, FLOOR_Y, 1.3]} scale={[2.0, 1.8, 1.8]} />
    </group>
  );
});
WardrobeV3Set.displayName = "WardrobeV3Set";
