import React, { useLayoutEffect } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { CharacterCue, SceneLocation } from "../data/episode2Timeline";
import { CafeSet } from "./CafeSet";
import { Character3D } from "./Character3D";

export interface Scene3DPrototypeProps {
  frame: number;
  width: number;
  height: number;
  location: SceneLocation;
  cameraPosition: [number, number, number];
  cameraLookAt: [number, number, number];
  cameraFov: number;
  charA: CharacterCue;
  charB: CharacterCue;
}

const DeterministicCameraRig: React.FC<{
  position: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
}> = ({ position, lookAt, fov }) => {
  const { camera } = useThree();

  // Synchronous update before render: 100% deterministic with zero useFrame delta dependency
  useLayoutEffect(() => {
    camera.position.set(position[0], position[1], position[2]);
    if (camera instanceof THREE.PerspectiveCamera) {
      if (camera.fov !== fov) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
    }
    camera.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    camera.updateMatrixWorld();
  }, [camera, position, lookAt, fov]);

  return null;
};

/**
 * Single persistent 3D backdrop layer (`shadows={false}` + ToonMesh outlines) shared across all scenes
 * of Episode2Utang so WebGL initializes only once and renders fast on CPU/iGPU laptops.
 */
export const Scene3DPrototype: React.FC<Scene3DPrototypeProps> = ({
  frame,
  width,
  height,
  location,
  cameraPosition,
  cameraLookAt,
  cameraFov,
  charA,
  charB,
}) => {
  const ambientColor = location === "kafe" ? "#FFF7ED" : location === "kamar" ? "#EEF2FF" : "#FFFBEB";
  const keyColor = location === "kafe" ? "#FDE68A" : "#FFFBEB";

  const isCharAStanding = charA.visible && (charA.pose === "berdiri" || charA.pose === "nunjuk");
  const isCharBStanding = charB.visible && (charB.pose === "berdiri" || charB.pose === "nunjuk");

  return (
    <ThreeCanvas
      width={width}
      height={height}
      shadows={false}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      camera={{ fov: cameraFov, near: 0.15, far: 120 }}
    >
      <DeterministicCameraRig position={cameraPosition} lookAt={cameraLookAt} fov={cameraFov} />

      <ambientLight intensity={location === "kafe" ? 0.68 : 0.74} color={ambientColor} />
      <hemisphereLight intensity={0.55} color="#FFFFFF" groundColor="#94A3B8" />
      <directionalLight position={[3, 6, 5]} intensity={1.15} color={keyColor} />

      <CafeSet
        location={location}
        leftChairBack={isCharAStanding}
        rightChairBack={isCharBStanding}
      />

      {charA.visible && (
        <Character3D
          frame={frame}
          pose={charA.pose}
          expression={charA.expression}
          propInHand={charA.propInHand}
          secondaryPropInHand={charA.secondaryPropInHand}
          position={charA.position}
          rotationY={charA.rotationY}
          shirtColor="#2563EB"
          pantsColor="#1E293B"
          hairColor="#1C1917"
          capColor="#F3E5AB"
        />
      )}

      {charB.visible && (
        <Character3D
          frame={frame}
          pose={charB.pose}
          expression={charB.expression}
          propInHand={charB.propInHand}
          secondaryPropInHand={charB.secondaryPropInHand}
          position={charB.position}
          rotationY={charB.rotationY}
          shirtColor="#DC2626"
          pantsColor="#334155"
          hairColor="#111827"
        />
      )}
    </ThreeCanvas>
  );
};
