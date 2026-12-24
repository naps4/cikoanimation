import * as THREE from "three";
import { twoTone, TONE } from "./post/shade";

const geoCache = new Map<string, THREE.BufferGeometry>();
const toonMatCache = new Map<string, THREE.MeshLambertMaterial>();
const basicMatCache = new Map<string, THREE.MeshBasicMaterial>();

/** Soft warm two-tone material for faces: avoids purple-blue shadow tint and harsh terminator. */
export function getSoftFaceMat(color: string): THREE.MeshLambertMaterial {
  const key = `softface|${color}`;
  let m = toonMatCache.get(key);
  if (!m) {
    m = new THREE.MeshLambertMaterial({ color });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, TONE);
      sh.fragmentShader = sh.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nuniform vec3 uLitCol; uniform float uSat;"
        )
        .replace(
          "#include <lights_fragment_end>",
          `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{
  vec3 sunV = directionalLights[ 0 ].direction;
  float ndl = dot( geometryNormal, sunV );
  float softTerm = smoothstep( -0.35, 0.45, ndl );
  vec3 warmShade = vec3( 0.86, 0.72, 0.67 );
  vec3 warmLit = mix( vec3( 1.0 ), uLitCol, 0.65 );
  reflectedLight.directDiffuse = diffuseColor.rgb * mix( warmShade, warmLit, softTerm );
  reflectedLight.indirectDiffuse = diffuseColor.rgb * vec3( 0.08, 0.06, 0.05 );
}
#endif`
        );
    };
    m.customProgramCacheKey = () => "softFaceToon_v1";
    toonMatCache.set(key, m);
  }
  return m;
}

function cachedGeo<T extends THREE.BufferGeometry>(key: string, create: () => T): T {
  let g = geoCache.get(key) as T | undefined;
  if (!g) {
    g = create();
    geoCache.set(key, g);
  }
  return g;
}

export const getBoxGeo = (w: number, h: number, d: number) =>
  cachedGeo(`box:${w}:${h}:${d}`, () => new THREE.BoxGeometry(w, h, d));

export const getCylGeo = (rt: number, rb: number, h: number, segs = 8) =>
  cachedGeo(`cyl:${rt}:${rb}:${h}:${segs}`, () => new THREE.CylinderGeometry(rt, rb, h, segs));

export const getSphereGeo = (
  r: number,
  wSeg = 8,
  hSeg = 8,
  phiStart = 0,
  phiLen = Math.PI * 2,
  thetaStart = 0,
  thetaLen = Math.PI
) =>
  cachedGeo(
    `sph:${r}:${wSeg}:${hSeg}:${phiStart}:${phiLen}:${thetaStart}:${thetaLen}`,
    () => new THREE.SphereGeometry(r, wSeg, hSeg, phiStart, phiLen, thetaStart, thetaLen)
  );

export const getIcoGeo = (r: number, detail = 1) =>
  cachedGeo(`ico:${r}:${detail}`, () => new THREE.IcosahedronGeometry(r, detail));

export const getConeGeo = (r: number, h: number, segs = 6) =>
  cachedGeo(`cone:${r}:${h}:${segs}`, () => new THREE.ConeGeometry(r, h, segs));

export const getTorusGeo = (r: number, tube: number, rSeg = 6, tSeg = 12) =>
  cachedGeo(`tor:${r}:${tube}:${rSeg}:${tSeg}`, () => new THREE.TorusGeometry(r, tube, rSeg, tSeg));

export const getPlaneGeo = (w: number, h: number) =>
  cachedGeo(`pln:${w}:${h}`, () => new THREE.PlaneGeometry(w, h));

export function getToonMat(
  color: string,
  suffix = "",
  liftK = 1,
  polygonOffsetFactor = 0
): THREE.MeshLambertMaterial {
  const key = `${color}|${suffix}|${liftK}|${polygonOffsetFactor}`;
  let m = toonMatCache.get(key);
  if (!m) {
    m = twoTone(
      new THREE.MeshLambertMaterial({
        color,
        ...(polygonOffsetFactor !== 0
          ? { polygonOffset: true, polygonOffsetFactor, polygonOffsetUnits: polygonOffsetFactor }
          : {}),
      }),
      liftK
    );
    toonMatCache.set(key, m);
  }
  return m;
}

export function getBasicMat(color: THREE.ColorRepresentation, depthWrite = true, keySuffix = ""): THREE.MeshBasicMaterial {
  const key = `${String(color)}|${depthWrite}|${keySuffix}`;
  let m = basicMatCache.get(key);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color, depthWrite });
    basicMatCache.set(key, m);
  }
  return m;
}

export interface InstanceTransform {
  pos: [number, number, number];
  rot?: [number, number, number];
  scale?: [number, number, number] | number;
}

const _pos = new THREE.Vector3();
const _euler = new THREE.Euler();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _mat = new THREE.Matrix4();

export function populateInstancedMesh(mesh: THREE.InstancedMesh | null, items: InstanceTransform[]): void {
  if (!mesh) return;
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    _pos.set(it.pos[0], it.pos[1], it.pos[2]);
    if (it.rot) {
      _euler.set(it.rot[0], it.rot[1], it.rot[2]);
      _quat.setFromEuler(_euler);
    } else {
      _quat.identity();
    }
    if (typeof it.scale === "number") {
      _scale.set(it.scale, it.scale, it.scale);
    } else if (it.scale) {
      _scale.set(it.scale[0], it.scale[1], it.scale[2]);
    } else {
      _scale.set(1, 1, 1);
    }
    _mat.compose(_pos, _quat, _scale);
    mesh.setMatrixAt(i, _mat);
  }
  mesh.instanceMatrix.needsUpdate = true;
}
