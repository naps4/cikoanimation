import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import {
  getBasicMat,
  getBoxGeo,
  getCylGeo,
  getPlaneGeo,
  getSphereGeo,
  getToonMat,
  InstanceTransform,
  populateInstancedMesh,
} from "./shared3d";

function makeCanvasTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void
): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext("2d")!;
  draw(ctx);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const textMatCache = new Map<string, THREE.MeshBasicMaterial>();
function getChatScreenMat(sender: string, msg: string, time: string): THREE.MeshBasicMaterial {
  const key = `chat|${sender}|${msg}|${time}`;
  let m = textMatCache.get(key);
  if (!m) {
    const tex = makeCanvasTex(512, 860, (ctx) => {
      // WhatsApp-style dark chat background
      ctx.fillStyle = "#0F172A";
      ctx.fillRect(0, 0, 512, 860);

      // Top status & WA header
      ctx.fillStyle = "#075E54";
      ctx.fillRect(0, 0, 512, 130);
      ctx.fillStyle = "#25D366";
      ctx.beginPath();
      ctx.arc(64, 72, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 34px sans-serif";
      ctx.fillText(sender, 114, 72);
      ctx.font = "22px sans-serif";
      ctx.fillStyle = "#CCFBF1";
      ctx.fillText("online", 114, 106);

      // Earlier chat bubble
      ctx.fillStyle = "#1E293B";
      ctx.fillRect(36, 185, 310, 88);
      ctx.fillStyle = "#E2E8F0";
      ctx.font = "28px sans-serif";
      ctx.fillText("Udah sampe mana bro?", 56, 238);

      // Highlighted Incoming Notification Card
      ctx.fillStyle = "#FEF08A";
      ctx.fillRect(28, 330, 456, 235);
      ctx.strokeStyle = "#18181B";
      ctx.lineWidth = 8;
      ctx.strokeRect(28, 330, 456, 235);

      ctx.fillStyle = "#16A34A";
      ctx.fillRect(52, 354, 175, 42);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 22px sans-serif";
      ctx.fillText("CHAT MASUK", 68, 383);

      ctx.fillStyle = "#18181B";
      ctx.font = "bold 50px sans-serif";
      const words = msg.split(" ");
      let line = "";
      let y = 458;
      for (const w of words) {
        const test = line ? `${line} ${w}` : w;
        if (ctx.measureText(test).width > 400) {
          ctx.fillText(line, 52, y);
          line = w;
          y += 56;
        } else {
          line = test;
        }
      }
      if (line) ctx.fillText(line, 52, y);

      ctx.fillStyle = "#64748B";
      ctx.font = "24px sans-serif";
      ctx.fillText(`${time} ✓✓`, 360, 540);
    });
    m = new THREE.MeshBasicMaterial({ map: tex });
    textMatCache.set(key, m);
  }
  return m;
}

function getPieLabelMat(pct: string, label: string, accent: string): THREE.MeshBasicMaterial {
  const key = `pie|${pct}|${label}|${accent}`;
  let m = textMatCache.get(key);
  if (!m) {
    const tex = makeCanvasTex(512, 220, (ctx) => {
      ctx.fillStyle = "#FFFDF7";
      ctx.fillRect(0, 0, 512, 220);
      ctx.strokeStyle = "#18181B";
      ctx.lineWidth = 14;
      ctx.strokeRect(7, 7, 498, 206);

      ctx.fillStyle = accent;
      ctx.fillRect(28, 28, 175, 164);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 68px sans-serif";
      ctx.fillText(pct, 42, 132);

      ctx.fillStyle = "#18181B";
      ctx.font = "bold 40px sans-serif";
      const lines = label.split("\n");
      lines.forEach((ln, i) => ctx.fillText(ln, 224, 96 + i * 52));
    });
    m = new THREE.MeshBasicMaterial({ map: tex });
    textMatCache.set(key, m);
  }
  return m;
}

function getMuseumLabelMat(): THREE.MeshBasicMaterial {
  const key = "museum_label";
  let m = textMatCache.get(key);
  if (!m) {
    const tex = makeCanvasTex(512, 140, (ctx) => {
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
    });
    m = new THREE.MeshBasicMaterial({ map: tex });
    textMatCache.set(key, m);
  }
  return m;
}

/** Close-up 3D Smartphone Prop displaying WhatsApp notification screen. */
export const PhoneChat3D: React.FC<{
  phoneRef: React.RefObject<THREE.Group | null>;
  sender: string;
  msg: string;
  time: string;
}> = React.memo(({ phoneRef, sender, msg, time }) => {
  const bodyGeo = useMemo(() => getBoxGeo(0.84, 1.46, 0.08), []);
  const screenGeo = useMemo(() => getPlaneGeo(0.74, 1.3), []);
  const bodyMat = useMemo(() => getToonMat("#18181B", "heroPhoneBody"), []);
  const screenMat = useMemo(() => getChatScreenMat(sender, msg, time), [sender, msg, time]);

  return (
    <group ref={phoneRef} visible={false}>
      <mesh geometry={bodyGeo} material={bodyMat} castShadow />
      <mesh geometry={screenGeo} material={screenMat} position={[0, 0, 0.043]} />
    </group>
  );
});
PhoneChat3D.displayName = "PhoneChat3D";

/** 3D Pie Chart Board showing 80% / 15% / 5% breakdown with optional active-slice pop-out & dimming. */
export const PieChart3D: React.FC<{
  pieRef: React.RefObject<THREE.Group | null>;
  slice80Ref: React.RefObject<THREE.Mesh | null>;
  slice15Ref: React.RefObject<THREE.Mesh | null>;
  slice5Ref: React.RefObject<THREE.Mesh | null>;
  labelBoardRef: React.RefObject<THREE.Mesh | null>;
  activeSlice?: "80" | "15" | "5" | null;
}> = React.memo(({ pieRef, slice80Ref, slice15Ref, slice5Ref, labelBoardRef, activeSlice = null }) => {
  const geos = useMemo(() => {
    const mkSlice = (start: number, len: number) =>
      new THREE.CylinderGeometry(0.95, 0.95, 0.24, 24, 1, false, start, len);
    return {
      s80: mkSlice(0, Math.PI * 2 * 0.8),
      s15: mkSlice(Math.PI * 2 * 0.8, Math.PI * 2 * 0.15),
      s5: mkSlice(Math.PI * 2 * 0.95, Math.PI * 2 * 0.05),
      board: getBoxGeo(2.2, 0.95, 0.08),
      face: getPlaneGeo(2.12, 0.88),
    };
  }, []);

  const mats = useMemo(
    () => ({
      m80: getToonMat("#EF4444", "pie80"),
      m15: getToonMat("#8B5CF6", "pie15"),
      m5: getToonMat("#FACC15", "pie5"),
      dim80: getToonMat("#4D3D3D", "pie80Dim2"),
      dim15: getToonMat("#474454", "pie15Dim2"),
      dim5: getToonMat("#525042", "pie5Dim2"),
      boardBack: getToonMat("#18181B", "pieBoardBack"),
      lbl80: getPieLabelMat("80%", "Kamar\nMandi", "#EF4444"),
    }),
    []
  );

  const m80 = activeSlice && activeSlice !== "80" ? mats.dim80 : mats.m80;
  const m15 = activeSlice && activeSlice !== "15" ? mats.dim15 : mats.m15;
  const m5 = activeSlice && activeSlice !== "5" ? mats.dim5 : mats.m5;

  return (
    <group ref={pieRef} position={[0.1, 1.85, 1.8]} scale={0.72} visible={false}>
      <group rotation={[Math.PI / 2 - 0.15, 0, 0]}>
        <mesh ref={slice80Ref} geometry={geos.s80} material={m80} castShadow />
        <mesh ref={slice15Ref} geometry={geos.s15} material={m15} castShadow />
        <mesh ref={slice5Ref} geometry={geos.s5} material={m5} castShadow />
      </group>
      <group position={[0, 1.48, 0.05]}>
        <mesh geometry={geos.board} material={mats.boardBack} castShadow />
        <mesh ref={labelBoardRef} geometry={geos.face} material={mats.lbl80} position={[0, 0, 0.044]} />
      </group>
    </group>
  );
});
PieChart3D.displayName = "PieChart3D";

export { getPieLabelMat };

const BATH_TILES: InstanceTransform[] = Array.from({ length: 5 }, (_, ix) =>
  Array.from({ length: 4 }, (_, iz) => ({
    pos: [-1.2 + ix * 0.6, 0.19, -0.9 + iz * 0.6] as [number, number, number],
  }))
).flat();

/** 3D Indonesian Bathroom (Kamar Mandi) with ember, keran, handuk & wet phone shelf at x = -9.5. */
export const Bathroom3D: React.FC<{ waterDropRef: React.RefObject<THREE.Mesh | null> }> = React.memo(
  ({ waterDropRef }) => {
    const geos = useMemo(
      () => ({
        floor: getBoxGeo(3.6, 0.16, 3.4),
        tile: getBoxGeo(0.54, 0.02, 0.54),
        backWall: getBoxGeo(3.6, 3.0, 0.2),
        sideWall: getBoxGeo(0.2, 3.0, 3.4),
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
        grout: getToonMat("#94A3B8", "bathGrout"),
        tile: getToonMat("#E0F2FE", "bathTile"),
        wall: getToonMat("#BAE6FD", "bathWall"),
        bucket: getToonMat("#2563EB", "bathBucket"),
        water: getBasicMat("#38BDF8", true, "bathWater"),
        chrome: getToonMat("#CBD5E1", "bathChrome"),
        towel: getToonMat("#F97316", "bathTowel"),
        wood: getToonMat("#78350F", "bathShelf"),
        phone: getToonMat("#1E293B", "bathPhone"),
      }),
      []
    );

    const tileRef = useRef<THREE.InstancedMesh>(null);
    useLayoutEffect(() => {
      populateInstancedMesh(tileRef.current, BATH_TILES);
    }, []);

    return (
      <group position={[-9.5, 0, -2.2]}>
        <mesh geometry={geos.floor} material={mats.grout} receiveShadow position={[0, 0.08, 0]} />
        <instancedMesh ref={tileRef} args={[geos.tile, mats.tile, BATH_TILES.length]} receiveShadow />
        <mesh geometry={geos.backWall} material={mats.wall} castShadow receiveShadow position={[0, 1.5, -1.6]} />
        <mesh geometry={geos.sideWall} material={mats.wall} castShadow receiveShadow position={[-1.7, 1.5, 0]} />
        <mesh geometry={geos.sideWall} material={mats.wall} castShadow receiveShadow position={[1.7, 1.5, 0]} />

        {/* Ember Air + Keran */}
        <group position={[-0.75, 0.2, -0.9]}>
          <mesh geometry={geos.bucket} material={mats.bucket} castShadow position={[0, 0.26, 0]} />
          <mesh geometry={geos.water} material={mats.water} position={[0, 0.44, 0]} />
          <mesh geometry={geos.pipe} material={mats.chrome} castShadow position={[0, 0.95, -0.45]} rotation={[Math.PI / 2, 0, 0]} />
          <mesh ref={waterDropRef} geometry={geos.drop} material={mats.water} position={[0, 0.72, -0.32]} />
        </group>

        {/* Gantungan Handuk */}
        <group position={[1.05, 1.55, -1.42]}>
          <mesh geometry={geos.towelBar} material={mats.chrome} rotation={[0, 0, Math.PI / 2]} />
          <mesh geometry={geos.towel} material={mats.towel} castShadow position={[0, -0.38, 0.04]} />
        </group>

        {/* Rak + HP Basah */}
        <group position={[1.25, 1.05, -0.4]}>
          <mesh geometry={geos.shelf} material={mats.wood} castShadow />
          <mesh geometry={geos.phone} material={mats.phone} castShadow position={[0, 0.04, 0]} />
        </group>
      </group>
    );
  }
);
Bathroom3D.displayName = "Bathroom3D";

/** Golden 3D Museum Frame surrounding Dimas & scooter for Scene 8 ("Barang Antik"). */
export const MuseumFrame3D: React.FC<{ frameRef: React.RefObject<THREE.Group | null> }> = React.memo(({ frameRef }) => {
  const geos = useMemo(
    () => ({
      vBar: getBoxGeo(0.24, 3.1, 0.24),
      hBar: getBoxGeo(2.8, 0.24, 0.24),
      plaque: getBoxGeo(2.2, 0.6, 0.08),
      plaqueFace: getPlaneGeo(2.1, 0.54),
      pedestal: getBoxGeo(2.5, 0.14, 1.8),
    }),
    []
  );
  const mats = useMemo(
    () => ({
      gold: getToonMat("#FACC15", "museumGold"),
      plaqueBack: getToonMat("#18181B", "museumBack"),
      plaqueFace: getMuseumLabelMat(),
      pedestal: getToonMat("#E2E8F0", "museumPedestal"),
    }),
    []
  );

  return (
    <group ref={frameRef} position={[2.25, 0.08, 2.55]} rotation={[0, 0.38, 0]} visible={false}>
      <mesh geometry={geos.pedestal} material={mats.pedestal} receiveShadow position={[0, 0.05, 0]} />
      <mesh geometry={geos.vBar} material={mats.gold} castShadow position={[-1.3, 1.55, 0.65]} />
      <mesh geometry={geos.vBar} material={mats.gold} castShadow position={[1.3, 1.55, 0.65]} />
      <mesh geometry={geos.hBar} material={mats.gold} castShadow position={[0, 3.0, 0.65]} />
      <mesh geometry={geos.hBar} material={mats.gold} castShadow position={[0, 0.12, 0.65]} />
      <group position={[0, 3.45, 0.68]}>
        <mesh geometry={geos.plaque} material={mats.plaqueBack} castShadow />
        <mesh geometry={geos.plaqueFace} material={mats.plaqueFace} position={[0, 0, 0.045]} />
      </group>
    </group>
  );
});
MuseumFrame3D.displayName = "MuseumFrame3D";

const HANGING_SHIRTS: InstanceTransform[] = [
  { pos: [-0.36, 1.55, 0] },
  { pos: [0, 1.55, 0] },
  { pos: [0.36, 1.55, 0] },
];

/** Sofa Ruang Tamu + Lemari Baju Terbuka for Scene 9 at x = +10.5. */
export const LivingSofaAndWardrobe3D: React.FC = React.memo(() => {
  const geos = useMemo(
    () => ({
      floor: getBoxGeo(7.6, 0.16, 4.4),
      wall: getBoxGeo(7.6, 3.2, 0.2),
      sofaBase: getBoxGeo(2.3, 0.42, 1.05),
      sofaBack: getBoxGeo(2.3, 0.72, 0.24),
      sofaArm: getBoxGeo(0.24, 0.56, 1.05),
      pillow: getBoxGeo(0.45, 0.24, 0.36),
      wardrobeBox: getBoxGeo(1.7, 2.35, 0.75),
      wardrobeDoor: getBoxGeo(0.82, 2.3, 0.06),
      rod: getCylGeo(0.025, 0.025, 1.5, 8),
      shirt: getBoxGeo(0.24, 0.55, 0.12),
    }),
    []
  );
  const mats = useMemo(
    () => ({
      floor: getToonMat("#E7DEC8", "s9Floor"),
      wall: getToonMat("#F5F0E6", "s9Wall"),
      sofa: getToonMat("#4E6351", "s9Sofa"),
      pillow: getToonMat("#FACC15", "s9Pillow"),
      wood: getToonMat("#78350F", "s9Wood"),
      woodIn: getToonMat("#451A03", "s9WoodIn"),
      chrome: getToonMat("#CBD5E1", "s9Rod"),
      shirt: getToonMat("#38BDF8", "s9HangShirt"),
    }),
    []
  );

  const shirtRef = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    populateInstancedMesh(shirtRef.current, HANGING_SHIRTS);
  }, []);

  return (
    <group position={[10.5, 0, -2.2]}>
      <mesh geometry={geos.floor} material={mats.floor} receiveShadow position={[0, 0.08, 0]} />
      <mesh geometry={geos.wall} material={mats.wall} castShadow receiveShadow position={[0, 1.6, -1.9]} />

      {/* Sofa Ruang Tamu (x = -1.7) */}
      <group position={[-1.7, 0.18, -0.5]}>
        <mesh geometry={geos.sofaBase} material={mats.sofa} castShadow receiveShadow position={[0, 0.21, 0]} />
        <mesh geometry={geos.sofaBack} material={mats.sofa} castShadow position={[0, 0.6, -0.4]} />
        <mesh geometry={geos.sofaArm} material={mats.sofa} castShadow position={[-1.03, 0.34, 0]} />
        <mesh geometry={geos.sofaArm} material={mats.sofa} castShadow position={[1.03, 0.34, 0]} />
        <mesh geometry={geos.pillow} material={mats.pillow} castShadow position={[-0.65, 0.5, -0.05]} rotation={[0.1, 0, 0.2]} />
      </group>

      {/* Lemari Baju Terbuka (x = +1.8) */}
      <group position={[1.8, 0.18, -1.1]}>
        <mesh geometry={geos.wardrobeBox} material={mats.woodIn} castShadow position={[0, 1.18, 0]} />
        <mesh geometry={geos.wardrobeDoor} material={mats.wood} castShadow position={[-1.05, 1.18, 0.52]} rotation={[0, -0.75, 0]} />
        <mesh geometry={geos.wardrobeDoor} material={mats.wood} castShadow position={[1.05, 1.18, 0.52]} rotation={[0, 0.75, 0]} />
        <mesh geometry={geos.rod} material={mats.chrome} position={[0, 1.85, 0.05]} rotation={[0, 0, Math.PI / 2]} />
        <instancedMesh ref={shirtRef} args={[geos.shirt, mats.shirt, HANGING_SHIRTS.length]} castShadow />
      </group>
    </group>
  );
});
LivingSofaAndWardrobe3D.displayName = "LivingSofaAndWardrobe3D";
