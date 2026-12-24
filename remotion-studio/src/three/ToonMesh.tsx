import React, { useMemo } from "react";
import * as THREE from "three";

export interface ToonMeshProps {
  geometry: THREE.BufferGeometry;
  color: string;
  outlineColor?: string;
  outlineScale?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number] | number;
  polygonOffset?: boolean;
  polygonOffsetFactor?: number;
  emissive?: string;
  emissiveIntensity?: number;
}

const toonMatCache = new Map<string, THREE.MeshToonMaterial>();
const outlineMatCache = new Map<string, THREE.MeshBasicMaterial>();
const shadowMatCache = new Map<string, THREE.MeshBasicMaterial>();

function getCachedToonMat(
  color: string,
  polygonOffset?: boolean,
  polygonOffsetFactor?: number,
  emissive?: string,
  emissiveIntensity = 0
): THREE.MeshToonMaterial {
  const key = `${color}|${polygonOffset ? 1 : 0}|${polygonOffsetFactor ?? 0}|${emissive ?? ""}|${emissiveIntensity}`;
  let mat = toonMatCache.get(key);
  if (!mat) {
    mat = new THREE.MeshToonMaterial({
      color,
      polygonOffset: Boolean(polygonOffset),
      polygonOffsetFactor: polygonOffsetFactor ?? 0,
      emissive: emissive ? new THREE.Color(emissive) : new THREE.Color("#000000"),
      emissiveIntensity: emissive ? emissiveIntensity : 0,
    });
    toonMatCache.set(key, mat);
  }
  return mat;
}

function getCachedOutlineMat(color: string): THREE.MeshBasicMaterial {
  let mat = outlineMatCache.get(color);
  if (!mat) {
    mat = new THREE.MeshBasicMaterial({
      color,
      side: THREE.BackSide,
    });
    outlineMatCache.set(color, mat);
  }
  return mat;
}

/**
 * Lightweight low-poly cel-shaded mesh with inverted-hull outline.
 * Shares cached Three.js materials and disables real-time shadow casting/receiving
 * for smooth laptop CPU/iGPU rendering.
 */
export const ToonMesh: React.FC<ToonMeshProps> = ({
  geometry,
  color,
  outlineColor = "#111111",
  outlineScale = 1.055,
  position,
  rotation,
  scale = 1,
  polygonOffset,
  polygonOffsetFactor,
  emissive,
  emissiveIntensity = 0,
}) => {
  const mainMat = useMemo(
    () => getCachedToonMat(color, polygonOffset, polygonOffsetFactor, emissive, emissiveIntensity),
    [color, polygonOffset, polygonOffsetFactor, emissive, emissiveIntensity]
  );
  const hullMat = useMemo(() => getCachedOutlineMat(outlineColor), [outlineColor]);

  const s: [number, number, number] = Array.isArray(scale) ? scale : [scale, scale, scale];
  const os: [number, number, number] = [s[0] * outlineScale, s[1] * outlineScale, s[2] * outlineScale];

  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={geometry} material={mainMat} scale={s} />
      {outlineScale > 1 && <mesh geometry={geometry} material={hullMat} scale={os} />}
    </group>
  );
};

let sharedShadowCircleGeo: THREE.CircleGeometry | null = null;
function getSharedShadowCircleGeo(): THREE.CircleGeometry {
  if (!sharedShadowCircleGeo) {
    sharedShadowCircleGeo = new THREE.CircleGeometry(1, 20);
  }
  return sharedShadowCircleGeo;
}

/**
 * Flat circular contact shadow placed just above the floor (`y = 0.012`),
 * replacing expensive real-time shadow maps cleanly.
 */
export const FlatShadowDisc: React.FC<{
  position?: [number, number, number];
  radius?: number;
  opacity?: number;
  color?: string;
}> = ({ position = [0, 0.012, 0], radius = 0.42, opacity = 0.22, color = "#111111" }) => {
  const geo = useMemo(() => getSharedShadowCircleGeo(), []);
  const mat = useMemo(() => {
    const key = `${color}|${opacity}`;
    let m = shadowMatCache.get(key);
    if (!m) {
      m = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        depthWrite: false,
      });
      shadowMatCache.set(key, m);
    }
    return m;
  }, [color, opacity]);

  return (
    <mesh
      geometry={geo}
      material={mat}
      position={position}
      rotation={[-Math.PI / 2, 0, 0]}
      scale={[radius, radius, 1]}
    />
  );
};
