import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, interpolate, spring } from "remotion";
import { LoadedAssetRecord } from "./assetLoader";
import { GlbProp } from "./OtwToyFullSets";
import { GlbPropV2 } from "./OtwToyFullV2Sets";
import { getBasicMat, getBoxGeo, getCylGeo, getToonMat } from "./shared3d";
import { loadFont as loadSans } from "@remotion/google-fonts/PlusJakartaSans";
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";

const { fontFamily: sansFont } = loadSans("normal", { weights: ["800"], subsets: ["latin"] });
const { fontFamily: monoFont } = loadMono("normal", { weights: ["700"], subsets: ["latin"] });

export const EP2_FLOOR_Y = 0.11;
export const EP2_CHAIR_SEAT_TOP_Y = 0.345;
export const EP2_CHAIR_SIT_WORLD_Y = EP2_CHAIR_SEAT_TOP_Y + 0.018 - 0.3358; // 0.0272m
export const EP2_STAND_WORLD_Y = 0.115;

// ---------------- LOKASI 1: MEJA NONGKRONG (Scene 2, 7, 8) ----------------
export const NongkrongSet: React.FC<{
  visible: boolean;
  bundle: Record<string, LoadedAssetRecord>;
}> = React.memo(({ visible, bundle }) => {
  const geos = useMemo(
    () => ({
      deck: getBoxGeo(7.6, 0.12, 6.4),
      backdropWall: getBoxGeo(8.4, 3.2, 0.18),
      woodBeam: getBoxGeo(0.18, 2.8, 0.18),
      tableTop: getBoxGeo(1.06, 0.06, 0.88),
      tableLeg: getCylGeo(0.036, 0.03, 0.48, 8),
      chairSeat: getBoxGeo(0.42, 0.055, 0.42),
      chairBack: getBoxGeo(0.06, 0.46, 0.4),
      chairLeg: getCylGeo(0.024, 0.02, 0.23, 8),
      coaster: getCylGeo(0.08, 0.08, 0.014, 12),
    }),
    []
  );

  const mats = useMemo(
    () => ({
      deck: getToonMat("#C29B6B", "nkDeck"),
      hedge: getToonMat("#4D7C42", "nkHedge"),
      woodDark: getToonMat("#6B4226", "nkWoodDark"),
      woodTop: getToonMat("#D9A066", "nkWoodTop"),
      chair: getToonMat("#B45309", "nkChair"),
      coaster: getToonMat("#FEF3C7", "nkCoaster"),
    }),
    []
  );

  const renderChair = (cx: number, backDir: 1 | -1) => (
    <group position={[cx, EP2_FLOOR_Y, 0]}>
      {/* Seat top lands cleanly at y = 0.11 + 0.235 = 0.345m */}
      <mesh geometry={geos.chairSeat} material={mats.chair} castShadow receiveShadow position={[0, 0.2075, 0]} />
      <mesh
        geometry={geos.chairBack}
        material={mats.woodDark}
        castShadow
        receiveShadow
        position={[backDir * 0.2, 0.45, 0]}
      />
      {[
        [-0.16, 0.115, -0.16],
        [0.16, 0.115, -0.16],
        [-0.16, 0.115, 0.16],
        [0.16, 0.115, 0.16],
      ].map((lp, idx) => (
        <mesh key={idx} geometry={geos.chairLeg} material={mats.woodDark} castShadow position={lp as [number, number, number]} />
      ))}
    </group>
  );

  return (
    <group visible={visible}>
      <mesh geometry={geos.deck} material={mats.deck} receiveShadow position={[0, EP2_FLOOR_Y - 0.06, 0]} />
      <mesh geometry={geos.backdropWall} material={mats.hedge} receiveShadow position={[0, EP2_FLOOR_Y + 1.5, -2.55]} />
      <mesh geometry={geos.woodBeam} material={mats.woodDark} castShadow position={[-2.6, EP2_FLOOR_Y + 1.4, -2.2]} />
      <mesh geometry={geos.woodBeam} material={mats.woodDark} castShadow position={[2.6, EP2_FLOOR_Y + 1.4, -2.2]} />

      <GlbProp rec={bundle["assets/suburban/planter.glb"]} position={[-2.1, EP2_FLOOR_Y, -1.85]} scale={2.4} />
      <GlbProp rec={bundle["assets/suburban/planter.glb"]} position={[2.1, EP2_FLOOR_Y, -1.85]} scale={2.4} />
      <GlbProp rec={bundle["assets/furniture/pottedPlant.glb"]} position={[1.85, EP2_FLOOR_Y, -1.25]} scale={2.2} />

      {/* Center table: surface at y = 0.11 + 0.51 = 0.62m */}
      <group position={[0, EP2_FLOOR_Y, 0]}>
        <mesh geometry={geos.tableTop} material={mats.woodTop} castShadow receiveShadow position={[0, 0.48, 0]} />
        {[
          [-0.42, 0.24, -0.34],
          [0.42, 0.24, -0.34],
          [-0.42, 0.24, 0.34],
          [0.42, 0.24, 0.34],
        ].map((lp, idx) => (
          <mesh key={idx} geometry={geos.tableLeg} material={mats.woodDark} castShadow position={lp as [number, number, number]} />
        ))}
        <mesh geometry={geos.coaster} material={mats.coaster} position={[0.18, 0.518, -0.18]} />
      </group>

      {renderChair(-0.78, -1)}
      {renderChair(0.78, 1)}
    </group>
  );
});
NongkrongSet.displayName = "NongkrongSet";

// ---------------- LOKASI 3: KAFE KOPI (Scene 6) ----------------
export const CafeSet: React.FC<{
  visible: boolean;
  bundle: Record<string, LoadedAssetRecord>;
}> = React.memo(({ visible, bundle }) => {
  const floorTiles = useMemo(
    () => [
      [-2.4, 0, -0.2],
      [-0.2, 0, -0.2],
      [2.0, 0, -0.2],
      [-2.4, 0, 2.0],
      [-0.2, 0, 2.0],
      [2.0, 0, 2.0],
    ] as [number, number, number][],
    []
  );

  const geos = useMemo(
    () => ({
      ceiling: getBoxGeo(7.0, 0.14, 6.2),
      counterBase: getBoxGeo(2.8, 0.88, 0.65),
      counterTop: getBoxGeo(2.9, 0.08, 0.75),
      menuBoard: getBoxGeo(1.75, 0.88, 0.06),
      lampShade: getCylGeo(0.14, 0.26, 0.24, 12),
      lampCord: getCylGeo(0.015, 0.015, 0.9, 6),
      cafeTable: getCylGeo(0.42, 0.42, 0.05, 16),
      cafeStem: getCylGeo(0.045, 0.045, 0.48, 10),
      cafeBase: getCylGeo(0.24, 0.26, 0.04, 14),
      chairSeat: getBoxGeo(0.44, 0.055, 0.44),
      chairBack: getBoxGeo(0.44, 0.48, 0.06),
      chairLeg: getCylGeo(0.024, 0.02, 0.23, 8),
    }),
    []
  );

  const mats = useMemo(
    () => ({
      ceil: getToonMat("#FEF3C7", "cfCeil"),
      counter: getToonMat("#78350F", "cfCounter"),
      counterTop: getToonMat("#FFFBEB", "cfCTop"),
      menuBoard: getToonMat("#1E293B", "cfBoard"),
      lamp: getToonMat("#F59E0B", "cfLamp"),
      cord: getToonMat("#18181B", "cfCord"),
      woodTop: getToonMat("#B45309", "cfWTop"),
      chrome: new THREE.MeshStandardMaterial({ color: "#CBD5E1", metalness: 0.65, roughness: 0.25 }),
      seat: getToonMat("#0F766E", "cfSeat"),
      warmSky: getBasicMat("#FDE68A", true, "cfSky"),
    }),
    []
  );

  return (
    <group visible={visible}>
      {floorTiles.map((p, i) => (
        <GlbProp key={i} rec={bundle["assets/furniture/floorFull.glb"]} position={p} scale={2.2} />
      ))}

      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[-2.6, EP2_FLOOR_Y, -2.2]} scale={2.2} />
      <GlbPropV2 rec={bundle["assets/furniture/wallWindow.glb"]} position={[-0.4, EP2_FLOOR_Y, -2.2]} scale={2.2} clearWindowGlass />
      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[1.8, EP2_FLOOR_Y, -2.2]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[-2.6, EP2_FLOOR_Y, -0.0]} rotation={[0, Math.PI / 2, 0]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[3.2, EP2_FLOOR_Y, -2.2]} rotation={[0, -Math.PI / 2, 0]} scale={2.2} />
      <GlbProp rec={bundle["assets/furniture/wall.glb"]} position={[3.2, EP2_FLOOR_Y, 0.0]} rotation={[0, -Math.PI / 2, 0]} scale={2.2} />

      <mesh geometry={geos.ceiling} material={mats.ceil} receiveShadow position={[0.2, 2.98, 0.2]} />
      <mesh geometry={geos.menuBoard} material={mats.warmSky} position={[0.45, 1.55, -2.75]} />

      {/* Background Espresso Bar Counter & Menu Board */}
      <group position={[-1.05, EP2_FLOOR_Y, -1.65]}>
        <mesh geometry={geos.counterBase} material={mats.counter} castShadow receiveShadow position={[0, 0.44, 0]} />
        <mesh geometry={geos.counterTop} material={mats.counterTop} castShadow position={[0, 0.9, 0]} />
        <mesh geometry={geos.menuBoard} material={mats.menuBoard} castShadow position={[0, 1.78, -0.35]} />
      </group>

      {/* Pendant lamps */}
      {[-0.65, 0.75].map((lx, idx) => (
        <group key={idx} position={[lx, 2.45, -0.25]}>
          <mesh geometry={geos.lampCord} material={mats.cord} position={[0, 0.25, 0]} />
          <mesh geometry={geos.lampShade} material={mats.lamp} castShadow position={[0, -0.2, 0]} />
        </group>
      ))}

      <GlbProp rec={bundle["assets/furniture/pottedPlant.glb"]} position={[1.45, EP2_FLOOR_Y, -1.55]} scale={2.2} />

      {/* Chic cafe table (side) + Plush cafe chair centered slightly right-clear */}
      <group position={[-0.62, EP2_FLOOR_Y, 0.22]}>
        <mesh geometry={geos.cafeTable} material={mats.woodTop} castShadow receiveShadow position={[0, 0.5, 0]} />
        <mesh geometry={geos.cafeStem} material={mats.chrome} castShadow position={[0, 0.25, 0]} />
        <mesh geometry={geos.cafeBase} material={mats.chrome} receiveShadow position={[0, 0.02, 0]} />
      </group>

      {/* Chair seat top at y = 0.345m */}
      <group position={[0.1, EP2_FLOOR_Y, -0.08]}>
        <mesh geometry={geos.chairSeat} material={mats.seat} castShadow receiveShadow position={[0, 0.2075, 0]} />
        <mesh geometry={geos.chairBack} material={mats.seat} castShadow receiveShadow position={[0, 0.46, -0.2]} />
        {[
          [-0.17, 0.115, -0.17],
          [0.17, 0.115, -0.17],
          [-0.17, 0.115, 0.17],
          [0.17, 0.115, 0.17],
        ].map((lp, idx) => (
          <mesh key={idx} geometry={geos.chairLeg} material={mats.chrome} castShadow position={lp as [number, number, number]} />
        ))}
      </group>
    </group>
  );
});
CafeSet.displayName = "CafeSet";

// ---------------- NEO-BRUTALISM GENERIC UI OVERLAYS ----------------
export const Ep2Overlays: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  // 1. Scene 1 Hook (0..180): 4-word headline at top-center + yellow box at dtk 2 (f=60)
  if (frame < 180) {
    const boxIn = spring({ frame: Math.max(0, frame - 56), fps, config: { damping: 12, stiffness: 200, mass: 0.7 } });
    const showBox = frame >= 56;
    const headZoom = interpolate(frame, [0, 56, 179], [1.0, 1.04, 1.07], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    return (
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <div
          style={{
            position: "absolute",
            top: 235,
            left: 88,
            right: 190,
            textAlign: "center",
            transform: `scale(${headZoom.toFixed(3)})`,
            fontFamily: sansFont,
          }}
        >
          <div
            style={{
              display: "inline-block",
              backgroundColor: "#FFFFFF",
              color: "#18181B",
              border: "5px solid #18181B",
              borderRadius: 24,
              padding: "16px 26px",
              boxShadow: "7px 8px 0px #18181B",
              fontSize: 44,
              fontWeight: 800,
              lineHeight: 1.18,
            }}
          >
            &ldquo;GAJIAN GUE BAYAR&rdquo; = AMNESIA!
          </div>
          {showBox && (
            <div
              style={{
                marginTop: 18,
                display: "inline-block",
                backgroundColor: "#FDE047",
                color: "#18181B",
                border: "5px solid #18181B",
                borderRadius: 20,
                padding: "10px 24px",
                boxShadow: "6px 7px 0px #18181B",
                fontSize: 30,
                fontWeight: 800,
                transform: `scale(${(0.86 + 0.14 * boxIn).toFixed(3)})`,
              }}
            >
              MANTRA HILANG INGATAN! ✨
            </div>
          )}
        </div>
      </AbsoluteFill>
    );
  }

  // 2. Scene 3a Generic Fast Chat UI (f=358..432) & Scene 5a Red Centang Satu (f=725..815)
  if ((frame >= 358 && frame < 432) || (frame >= 725 && frame < 815)) {
    const isCentang = frame >= 725;
    const localF = isCentang ? frame - 725 : frame - 358;
    const pop = spring({ frame: localF, fps, config: { damping: 13, stiffness: 185, mass: 0.75 } });
    const checkPop = isCentang
      ? spring({ frame: Math.max(0, localF - 12), fps, config: { damping: 10, stiffness: 220, mass: 0.65 } })
      : 0;

    return (
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <div
          style={{
            position: "absolute",
            top: 188,
            left: 108,
            right: 196,
            transform: `scale(${(0.9 + 0.1 * pop).toFixed(3)})`,
            backgroundColor: "#FFFBEB",
            border: "5px solid #18181B",
            borderRadius: 28,
            boxShadow: "9px 11px 0px #18181B",
            overflow: "hidden",
            fontFamily: sansFont,
          }}
        >
          {/* Generic Neo-Brutalism Chat Header (no app brand) */}
          <div
            style={{
              backgroundColor: isCentang ? "#E2E8F0" : "#34D399",
              borderBottom: "5px solid #18181B",
              padding: "12px 20px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: "50%",
                  backgroundColor: "#EF4444",
                  border: "3.5px solid #18181B",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#FFFFFF",
                  fontSize: 22,
                  fontWeight: 800,
                }}
              >
                B
              </div>
              <div>
                <div style={{ fontSize: 28, color: "#18181B", fontWeight: 800 }}>TEMEN NGUTANG</div>
                <div style={{ fontSize: 18, color: "#334155", fontFamily: monoFont }}>
                  {isCentang ? "last seen kapan tau" : "● lagi butuh banget"}
                </div>
              </div>
            </div>
            <div
              style={{
                backgroundColor: "#FFFFFF",
                border: "3px solid #18181B",
                borderRadius: 12,
                padding: "4px 12px",
                fontSize: 18,
                fontFamily: monoFont,
              }}
            >
              {isCentang ? "TERAKHIR AKTIF" : "0.1 DTK"}
            </div>
          </div>

          <div style={{ padding: "14px 18px", display: "flex", flexDirection: "column", gap: 10 }}>
            <div
              style={{
                alignSelf: "flex-end",
                backgroundColor: "#DBEAFE",
                border: "3.5px solid #18181B",
                borderRadius: 18,
                padding: "10px 16px",
                fontSize: 22,
                fontWeight: 800,
              }}
            >
              {isCentang ? "Bro, udah gajian nih? 🙏" : "Butuh berapa bro?"}
            </div>

            {!isCentang && (
              <>
                <div
                  style={{
                    alignSelf: "flex-start",
                    backgroundColor: "#FDE047",
                    border: "3.5px solid #18181B",
                    borderRadius: 18,
                    padding: "12px 18px",
                    fontSize: 25,
                    fontWeight: 800,
                    opacity: localF >= 6 ? 1 : 0,
                  }}
                >
                  SIAP BOSKU! Gajian langsung balik! 🥰
                </div>
                <div
                  style={{
                    alignSelf: "flex-start",
                    backgroundColor: "#FDE047",
                    border: "3.5px solid #18181B",
                    borderRadius: 18,
                    padding: "12px 18px",
                    fontSize: 25,
                    fontWeight: 800,
                    opacity: localF >= 20 ? 1 : 0,
                  }}
                >
                  Makasih orang baik, panjang umur!! 😭❤️
                </div>
              </>
            )}

            {isCentang && (
              <div
                style={{
                  marginTop: 4,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  padding: "10px 12px",
                  backgroundColor: "#FEF2F2",
                  border: "4px dashed #EF4444",
                  borderRadius: 20,
                  transform: `scale(${checkPop.toFixed(3)})`,
                }}
              >
                <svg width="96" height="96" viewBox="0 0 120 120">
                  <circle cx="60" cy="60" r="52" fill="#EF4444" stroke="#18181B" strokeWidth="6" />
                  <path d="M36 62 L53 79 L86 43" fill="none" stroke="#FFFFFF" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <div style={{ marginTop: 6, fontSize: 28, color: "#DC2626", fontWeight: 800 }}>
                  CENTANG SATU!
                </div>
              </div>
            )}
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  // 3. Scene 4b Amnesia Meter UI (f=585..725) + "*data ngarang"
  if (frame >= 585 && frame < 725) {
    const localF = frame - 585;
    const pop = spring({ frame: localF, fps, config: { damping: 12, stiffness: 190, mass: 0.7 } });
    const needleT = interpolate(localF, [6, 56], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    const eased = 1 - Math.pow(1 - needleT, 3);
    const pct = Math.round(eased * 100);
    const angleDeg = -90 + eased * 180; // -90 left to +90 right

    return (
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <div
          style={{
            position: "absolute",
            top: 188,
            left: 112,
            right: 202,
            backgroundColor: "#FFFFFF",
            border: "5px solid #18181B",
            borderRadius: 26,
            padding: "12px 20px 10px",
            boxShadow: "9px 11px 0px #18181B",
            textAlign: "center",
            fontFamily: sansFont,
            transform: `scale(${(0.9 + 0.1 * pop).toFixed(3)})`,
          }}
        >
          <div
            style={{
              display: "inline-block",
              backgroundColor: "#FDE047",
              border: "3.5px solid #18181B",
              borderRadius: 12,
              padding: "4px 16px",
              fontSize: 22,
              fontWeight: 800,
              marginBottom: 4,
            }}
          >
            AMNESIA MENDADAK
          </div>

          <svg width="280" height="152" viewBox="0 0 340 190" style={{ display: "block", margin: "0 auto" }}>
            <path d="M 40 165 A 130 130 0 0 1 115 47" fill="none" stroke="#22C55E" strokeWidth="28" strokeLinecap="butt" />
            <path d="M 115 47 A 130 130 0 0 1 225 47" fill="none" stroke="#FACC15" strokeWidth="28" strokeLinecap="butt" />
            <path d="M 225 47 A 130 130 0 0 1 300 165" fill="none" stroke="#EF4444" strokeWidth="28" strokeLinecap="butt" />
            <path d="M 40 165 A 130 130 0 0 1 300 165" fill="none" stroke="#18181B" strokeWidth="4" />
            <g transform={`translate(170, 165) rotate(${angleDeg.toFixed(1)})`}>
              <polygon points="-8,0 8,0 0,-112" fill="#18181B" />
              <circle cx="0" cy="0" r="14" fill="#EF4444" stroke="#18181B" strokeWidth="4" />
            </g>
          </svg>

          <div style={{ fontSize: 44, fontWeight: 800, color: pct >= 90 ? "#EF4444" : "#18181B", lineHeight: 1 }}>
            {pct}%
          </div>
          <div style={{ marginTop: 4, fontSize: 18, fontFamily: monoFont, color: "#475569", textAlign: "right" }}>
            *data ngarang
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  // 4. Scene 5b Fast Flip Yellow Calendar JAN -> DES (f=815..891) + "Kirim ke temen yang gini"
  if (frame >= 815 && frame < 891) {
    const MONTHS = ["JAN", "FEB", "MAR", "APR", "MEI", "JUN", "JUL", "AGU", "SEP", "OKT", "NOV", "DES"];
    const localF = frame - 815;
    const mIdx = Math.min(11, Math.floor((localF / 54) * 12));
    const pop = spring({ frame: localF, fps, config: { damping: 12, stiffness: 210, mass: 0.7 } });
    const jump = Math.abs(Math.sin(localF * 0.65)) * 12;

    return (
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <div
          style={{
            position: "absolute",
            top: 188,
            left: 112,
            right: 202,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            fontFamily: sansFont,
          }}
        >
          <div
            style={{
              width: 340,
              backgroundColor: "#FDE047",
              border: "6px solid #18181B",
              borderRadius: 26,
              boxShadow: "10px 12px 0px #18181B",
              overflow: "hidden",
              transform: `translateY(${(-jump).toFixed(1)}px) scale(${(0.9 + 0.1 * pop).toFixed(3)})`,
            }}
          >
            <div
              style={{
                backgroundColor: "#EF4444",
                borderBottom: "5px solid #18181B",
                padding: "10px 16px",
                color: "#FFFFFF",
                fontSize: 24,
                fontWeight: 800,
                textAlign: "center",
                letterSpacing: "0.06em",
              }}
            >
              KALENDER NGUTANG
            </div>
            <div style={{ padding: "18px 16px", textAlign: "center" }}>
              <div style={{ fontSize: 88, fontWeight: 800, lineHeight: 1, color: "#18181B" }}>
                {MONTHS[mIdx]}
              </div>
              <div style={{ marginTop: 6, fontSize: 21, fontFamily: monoFont, color: "#18181B" }}>
                {mIdx === 11 ? "TETEP CENTANG SATU" : "BELUM DIBALES JUGA"}
              </div>
            </div>
          </div>

          <div
            style={{
              marginTop: 12,
              alignSelf: "center",
              backgroundColor: "#FFFFFF",
              border: "3px solid #18181B",
              borderRadius: 12,
              padding: "5px 14px",
              boxShadow: "3px 4px 0px #18181B",
              fontSize: 20,
              fontFamily: monoFont,
              color: "#18181B",
            }}
          >
            Kirim ke temen yang gini
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  // 5. Scene 6b Generic Social Photo Frame (f=972..1056) — no real app logos
  if (frame >= 972 && frame < 1056) {
    const pop = spring({ frame: frame - 972, fps, config: { damping: 12, stiffness: 190, mass: 0.75 } });
    return (
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <div
          style={{
            position: "absolute",
            top: 184,
            left: 104,
            right: 196,
            border: "6px solid #18181B",
            borderRadius: 28,
            boxShadow: "10px 12px 0px #18181B",
            overflow: "hidden",
            transform: `scale(${(0.9 + 0.1 * pop).toFixed(3)})`,
            fontFamily: sansFont,
          }}
        >
          <div
            style={{
              backgroundColor: "#FFFFFF",
              borderBottom: "5px solid #18181B",
              padding: "10px 18px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 28, height: 28, borderRadius: "50%", backgroundColor: "#F97316", border: "3px solid #18181B" }} />
              <span style={{ fontSize: 22, fontWeight: 800 }}>@temen_nongkrong</span>
            </div>
            <span style={{ fontSize: 18, fontFamily: monoFont }}>BARU AJA</span>
          </div>
          {/* Transparent window showing 3D Cafe Character B underneath! */}
          <div style={{ height: 676, backgroundColor: "transparent" }} />
          <div
            style={{
              backgroundColor: "#FDE047",
              borderTop: "5px solid #18181B",
              padding: "12px 18px",
              textAlign: "center",
              fontSize: 30,
              fontWeight: 800,
              color: "#18181B",
            }}
          >
            KATANYA LAGI SUSAH? ☕😒
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  // 6. Scene 8b Pink Neo-Brutalism Text (f=1362..1484): NGEMIS DUIT SENDIRI!
  if (frame >= 1362 && frame < 1484) {
    const pop = spring({ frame: frame - 1362, fps, config: { damping: 11, stiffness: 200, mass: 0.7 } });
    return (
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <div
          style={{
            position: "absolute",
            top: 190,
            left: 104,
            right: 194,
            textAlign: "center",
            transform: `scale(${(0.86 + 0.14 * pop).toFixed(3)}) rotate(-1.5deg)`,
            fontFamily: sansFont,
          }}
        >
          <div
            style={{
              display: "inline-block",
              backgroundColor: "#F472B6",
              color: "#18181B",
              border: "6px solid #18181B",
              borderRadius: 24,
              padding: "14px 24px",
              boxShadow: "10px 12px 0px #18181B",
              fontSize: 40,
              fontWeight: 800,
              lineHeight: 1.15,
            }}
          >
            NGEMIS DUIT SENDIRI!
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  // 7. Scene 9 CTA Loop (f=1484..1624): KIRIM VIDEO INI KE ORANGNYA!
  if (frame >= 1484) {
    const pop = spring({ frame: frame - 1484, fps, config: { damping: 12, stiffness: 190, mass: 0.75 } });
    return (
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <div
          style={{
            position: "absolute",
            top: 235,
            left: 96,
            right: 190,
            textAlign: "center",
            transform: `scale(${(0.9 + 0.1 * pop).toFixed(3)})`,
            fontFamily: sansFont,
          }}
        >
          <div
            style={{
              display: "inline-block",
              backgroundColor: "#FDE047",
              color: "#18181B",
              border: "6px solid #18181B",
              borderRadius: 26,
              padding: "18px 28px",
              boxShadow: "9px 11px 0px #18181B",
              fontSize: 42,
              fontWeight: 800,
              lineHeight: 1.18,
            }}
          >
            KIRIM VIDEO INI KE ORANGNYA! 👇
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  return null;
};
