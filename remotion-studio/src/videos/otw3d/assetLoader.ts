import { useEffect, useState } from "react";
import * as THREE from "three";
import { cancelRender, continueRender, delayRender, staticFile } from "remotion";
import { GLTF, GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";

export interface LoadedAssetRecord {
  scene: THREE.Group;
  animations: THREE.AnimationClip[];
}

const loader = new GLTFLoader();
const texLoader = new THREE.TextureLoader();
const promiseCache = new Map<string, Promise<LoadedAssetRecord>>();
const resolvedCache = new Map<string, LoadedAssetRecord>();
const texPromiseCache = new Map<string, Promise<THREE.Texture>>();
const texResolvedCache = new Map<string, THREE.Texture>();

export function loadTextureOnce(relPath: string): Promise<THREE.Texture> {
  const cached = texResolvedCache.get(relPath);
  if (cached) return Promise.resolve(cached);
  let p = texPromiseCache.get(relPath);
  if (!p) {
    const url = staticFile(relPath);
    p = new Promise<THREE.Texture>((resolve, reject) => {
      texLoader.load(
        url,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.needsUpdate = true;
          texResolvedCache.set(relPath, tex);
          resolve(tex);
        },
        undefined,
        (err) => reject(err instanceof Error ? err : new Error(`Failed loading texture ${url}: ${String(err)}`))
      );
    });
    texPromiseCache.set(relPath, p);
  }
  return p;
}

export function useTextureBundle(relPaths: readonly string[]): Record<string, THREE.Texture> | null {
  const key = relPaths.join("|");
  const allReadySync = relPaths.every((p) => texResolvedCache.has(p));
  const [texs, setTexs] = useState<Record<string, THREE.Texture> | null>(() => {
    if (!allReadySync) return null;
    const out: Record<string, THREE.Texture> = {};
    for (const p of relPaths) out[p] = texResolvedCache.get(p)!;
    return out;
  });

  useEffect(() => {
    if (texs) return;
    let cancelled = false;
    const handle = delayRender(`Loading ${relPaths.length} textures`);
    Promise.all(relPaths.map((p) => loadTextureOnce(p).then((t) => [p, t] as const)))
      .then((entries) => {
        if (cancelled) {
          continueRender(handle);
          return;
        }
        const out: Record<string, THREE.Texture> = {};
        for (const [p, t] of entries) out[p] = t;
        setTexs(out);
        continueRender(handle);
      })
      .catch((err) => cancelRender(err));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return texs;
}

function normalizeAssetScene(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
      if (obj instanceof THREE.SkinnedMesh) {
        obj.frustumCulled = false;
      }
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m && "side" in m) {
          m.needsUpdate = true;
        }
      }
    }
  });
}

export function loadAssetOnce(relPath: string): Promise<LoadedAssetRecord> {
  const cached = resolvedCache.get(relPath);
  if (cached) return Promise.resolve(cached);

  let p = promiseCache.get(relPath);
  if (!p) {
    const url = staticFile(relPath);
    p = new Promise<LoadedAssetRecord>((resolve, reject) => {
      loader.load(
        url,
        (gltf: GLTF) => {
          normalizeAssetScene(gltf.scene);
          const rec: LoadedAssetRecord = {
            scene: gltf.scene,
            animations: gltf.animations ?? [],
          };
          resolvedCache.set(relPath, rec);
          resolve(rec);
        },
        undefined,
        (err) => reject(err instanceof Error ? err : new Error(`Failed loading ${url}: ${String(err)}`))
      );
    });
    promiseCache.set(relPath, p);
  }
  return p;
}

export function cloneAssetScene(rec: LoadedAssetRecord): THREE.Group {
  const cloned = SkeletonUtils.clone(rec.scene) as THREE.Group;
  normalizeAssetScene(cloned);
  return cloned;
}

/**
 * Blocks Remotion frame rendering with delayRender until ALL specified GLB/GLTF models
 * and their textures are loaded in memory. Safe under parallel multi-tab renders.
 */
export function useAssetBundle(relPaths: readonly string[]): Record<string, LoadedAssetRecord> | null {
  const key = relPaths.join("|");
  const allReadySync = relPaths.every((p) => resolvedCache.has(p));

  const [bundle, setBundle] = useState<Record<string, LoadedAssetRecord> | null>(() => {
    if (!allReadySync) return null;
    const out: Record<string, LoadedAssetRecord> = {};
    for (const p of relPaths) out[p] = resolvedCache.get(p)!;
    return out;
  });

  useEffect(() => {
    if (bundle) return;
    let cancelled = false;
    const handle = delayRender(`Loading ${relPaths.length} 3D assets`);
    Promise.all(relPaths.map((p) => loadAssetOnce(p).then((rec) => [p, rec] as const)))
      .then((entries) => {
        if (cancelled) {
          continueRender(handle);
          return;
        }
        const out: Record<string, LoadedAssetRecord> = {};
        for (const [p, rec] of entries) out[p] = rec;
        setBundle(out);
        continueRender(handle);
      })
      .catch((err) => {
        cancelRender(err);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return bundle;
}
