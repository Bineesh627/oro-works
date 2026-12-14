"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

type SceneProps = {
  mobile: boolean;
  reducedMotion: boolean;
  visible: boolean;
};

// Deterministic PRNG so particle positions are stable and render-pure.
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Lemniscate of Bernoulli with a slight z twist: a true infinity shape.
function createInfinityGeometry(radius: number, mobile: boolean) {
  const points: THREE.Vector3[] = [];
  const steps = 160;
  const a = 2.4;
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const d = 1 + Math.sin(t) ** 2;
    points.push(
      new THREE.Vector3(
        (a * Math.cos(t)) / d,
        (a * Math.sin(t) * Math.cos(t)) / d,
        0.45 * Math.sin(t),
      ),
    );
  }
  const curve = new THREE.CatmullRomCurve3(points, true, "centripetal");
  return new THREE.TubeGeometry(
    curve,
    mobile ? 160 : 320,
    radius,
    mobile ? 20 : 40,
    true,
  );
}

function Environment() {
  const gl = useThree((s) => s.gl);
  // Procedural studio environment: gives the metal something to reflect
  // without downloading an HDR file.
  const texture = useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    return env;
  }, [gl]);
  useEffect(() => () => texture.dispose(), [texture]);
  return <primitive object={texture} attach="environment" />;
}

function Particles({ count, reduced }: { count: number; reduced: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const geometry = useMemo(() => {
    const rand = mulberry32(20262027);
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rand() - 0.5) * 14;
      positions[i * 3 + 1] = (rand() - 0.5) * 8;
      positions[i * 3 + 2] = (rand() - 0.5) * 6;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return g;
  }, [count]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((_, delta) => {
    if (!ref.current || reduced) return;
    ref.current.rotation.y += delta * 0.02;
    ref.current.rotation.x += delta * 0.005;
  });

  return (
    <points ref={ref} geometry={geometry}>
      <pointsMaterial
        color="#19c6d0"
        size={0.03}
        sizeAttenuation
        transparent
        opacity={0.7}
        depthWrite={false}
      />
    </points>
  );
}

function Infinity({ mobile, reducedMotion }: Omit<SceneProps, "visible">) {
  const group = useRef<THREE.Group>(null);
  const mesh = useRef<THREE.Mesh>(null);
  const key = useRef<THREE.PointLight>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const intro = useRef(0);
  const viewport = useThree((s) => s.viewport);

  const geometry = useMemo(
    () => createInfinityGeometry(mobile ? 0.26 : 0.24, mobile),
    [mobile],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);

  useEffect(() => {
    if (mobile) return;
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [mobile]);

  useFrame((state, delta) => {
    if (!group.current || !mesh.current) return;
    const time = state.clock.elapsedTime;

    // Intro: light fades in, object scales up and rotates into position.
    intro.current = Math.min(
      1,
      intro.current + delta / (reducedMotion ? 0.01 : 2.4),
    );
    const e = 1 - Math.pow(1 - intro.current, 3);

    const baseScale = mobile
      ? viewport.width / 6
      : Math.min(1, viewport.width / 11) * 0.9;
    group.current.scale.setScalar(baseScale * (0.6 + 0.4 * e));
    group.current.position.x = mobile ? 0 : viewport.width * 0.26;
    group.current.position.y =
      (mobile ? viewport.height * 0.22 : 0) +
      (reducedMotion ? 0 : Math.sin(time * 0.6) * 0.08) +
      (mobile ? 0 : window.scrollY * -0.0018);

    const spin = reducedMotion ? 0 : time * 0.18;
    const targetY =
      -0.35 + spin + (1 - e) * Math.PI * 1.2 + pointer.current.x * 0.25;
    const targetX = 0.2 + pointer.current.y * -0.15;
    mesh.current.rotation.y += (targetY - mesh.current.rotation.y) * 0.08;
    mesh.current.rotation.x += (targetX - mesh.current.rotation.x) * 0.08;

    if (key.current) {
      key.current.intensity = 60 * e;
      key.current.position.x = pointer.current.x * 4;
      key.current.position.y = pointer.current.y * 3;
    }
  });

  return (
    <>
      <ambientLight intensity={0.15} />
      <pointLight
        ref={key}
        color="#19c6d0"
        position={[0, 0, 4]}
        intensity={0}
        distance={14}
      />
      <pointLight
        color="#6e8eff"
        position={[-4, -2, -2]}
        intensity={40}
        distance={14}
      />
      <group ref={group}>
        <mesh ref={mesh} geometry={geometry}>
          <meshPhysicalMaterial
            color="#1f8fc2"
            metalness={1}
            roughness={0.18}
            clearcoat={1}
            clearcoatRoughness={0.1}
            envMapIntensity={1.4}
            emissive="#0a5a66"
            emissiveIntensity={0.35}
          />
        </mesh>
      </group>
    </>
  );
}

export default function InfinityScene({
  mobile,
  reducedMotion,
  visible,
}: SceneProps) {
  return (
    <Canvas
      frameloop={visible ? "always" : "never"}
      dpr={mobile ? [1, 1.25] : [1, 1.75]}
      camera={{ position: [0, 0, 7], fov: 45 }}
      gl={{
        antialias: !mobile,
        alpha: true,
        powerPreference: "high-performance",
      }}
      aria-hidden
    >
      <Environment />
      <Infinity mobile={mobile} reducedMotion={reducedMotion} />
      <Particles count={mobile ? 90 : 420} reduced={reducedMotion} />
    </Canvas>
  );
}
