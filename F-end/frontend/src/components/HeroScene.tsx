import { Canvas, useFrame } from "@react-three/fiber";
import { Float, MeshDistortMaterial, Sphere, Environment } from "@react-three/drei";
import { useRef, Suspense } from "react";
import type { Mesh } from "three";

// Animated, gently distorting orb that matches the coral/peach theme.
function Orb() {
  const ref = useRef<Mesh>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.25;
  });
  return (
    <Float speed={1.4} rotationIntensity={0.6} floatIntensity={1.2}>
      <Sphere ref={ref} args={[1.1, 64, 64]}>
        {/* Coral primary tone — kept hardcoded here since three.js needs raw color values */}
        <MeshDistortMaterial
          color="#f4663a"
          distort={0.45}
          speed={1.6}
          roughness={0.2}
          metalness={0.15}
        />
      </Sphere>
    </Float>
  );
}

export function HeroScene() {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0, 3.2], fov: 45 }}
      gl={{ antialias: true, alpha: true }}
    >
      <Suspense fallback={null}>
        <ambientLight intensity={0.6} />
        <directionalLight position={[3, 3, 3]} intensity={1.2} color="#ffd2bd" />
        <directionalLight position={[-3, -2, -1]} intensity={0.4} color="#ff8a65" />
        <Orb />
        <Environment preset="sunset" />
      </Suspense>
    </Canvas>
  );
}
