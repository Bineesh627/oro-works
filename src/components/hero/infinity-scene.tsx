"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import * as THREE from "three";
import logoShape from "@/components/hero/logo-shape.json";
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

// The ORO WORKS logo, traced from the supplied artwork and extruded into a
// solid. Front/back faces are textured with the original artwork so the colours
// match the logo exactly; the sides use a deep brand blue.
const LOGO_WIDTH = 4.6;

function createLogoGeometry(mobile: boolean) {
  const { aspect, shapes } = logoShape as {
    aspect: number;
    shapes: { outer: number[][]; holes: number[][][] }[];
  };
  const w = LOGO_WIDTH;
  const h = LOGO_WIDTH / aspect;
  const toPath = <T extends THREE.Path>(path: T, pts: number[][]) => {
    pts.forEach(([x, y], i) => {
      const px = (x - 0.5) * w;
      const py = (y - 0.5) * h;
      if (i === 0) path.moveTo(px, py);
      else path.lineTo(px, py);
    });
    path.closePath();
    return path;
  };
  const threeShapes = shapes.map(({ outer, holes }) => {
    const shape = toPath(new THREE.Shape(), outer);
    holes.forEach((hole) => shape.holes.push(toPath(new THREE.Path(), hole)));
    return shape;
  });
  const geometry = new THREE.ExtrudeGeometry(threeShapes, {
    depth: 0.32,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.03,
    bevelSegments: mobile ? 2 : 4,
    curveSegments: 1,
  });
  geometry.translate(0, 0, -0.16);
  // Planar UVs so the artwork maps onto the front face exactly.
  const pos = geometry.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = pos.getX(i) / w + 0.5;
    uv[i * 2 + 1] = pos.getY(i) / h + 0.5;
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geometry;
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

function Logo({ mobile, reducedMotion }: Omit<SceneProps, "visible">) {
  const group = useRef<THREE.Group>(null);
  const mesh = useRef<THREE.Mesh>(null);
  const key = useRef<THREE.PointLight>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const intro = useRef(0);
  const viewport = useThree((s) => s.viewport);
  const gl = useThree((s) => s.gl);

  const map = useLoader(THREE.TextureLoader, "/images/oro-logo-mark.webp");
  // Texture setup happens once, outside React's render model.
  const texture = useMemo(() => {
    const t = map.clone();
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    t.needsUpdate = true;
    return t;
  }, [map, gl]);
  useEffect(() => () => texture.dispose(), [texture]);

  const geometry = useMemo(() => createLogoGeometry(mobile), [mobile]);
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

    intro.current = Math.min(
      1,
      intro.current + delta / (reducedMotion ? 0.01 : 2.4),
    );
    const e = 1 - Math.pow(1 - intro.current, 3);

    // Scale so the whole logo always fits its half of the screen.
    const fit = mobile
      ? (viewport.width * 0.92) / LOGO_WIDTH
      : Math.min(viewport.width * 0.42, 6) / LOGO_WIDTH;
    group.current.scale.setScalar(fit * (0.6 + 0.4 * e));
    group.current.position.x = mobile ? 0 : viewport.width * 0.27;
    group.current.position.y =
      (mobile ? viewport.height * 0.2 : 0) +
      (reducedMotion ? 0 : Math.sin(time * 0.6) * 0.08) +
      (mobile ? 0 : window.scrollY * -0.0018);

    // Gentle swing (never past ~35°) so the textured back face is never seen
    // and the logo always reads correctly.
    const swing = reducedMotion ? 0 : Math.sin(time * 0.5) * 0.45;
    const targetY = swing + (1 - e) * Math.PI * 1.0 + pointer.current.x * 0.3;
    const targetX = -0.08 + pointer.current.y * -0.18;
    mesh.current.rotation.y += (targetY - mesh.current.rotation.y) * 0.08;
    mesh.current.rotation.x += (targetX - mesh.current.rotation.x) * 0.08;

    if (key.current) {
      key.current.intensity = 50 * e;
      key.current.position.x = pointer.current.x * 4;
      key.current.position.y = pointer.current.y * 3;
    }
  });

  return (
    <>
      <ambientLight intensity={0.35} />
      <pointLight
        ref={key}
        color="#8ff3f7"
        position={[0, 0, 4]}
        intensity={0}
        distance={14}
      />
      <pointLight
        color="#6e8eff"
        position={[-4, -2, -2]}
        intensity={30}
        distance={14}
      />
      <group ref={group}>
        <mesh ref={mesh} geometry={geometry}>
          {/* Group 0 = front/back faces, group 1 = extruded sides */}
          <meshStandardMaterial
            attach="material-0"
            map={texture}
            emissiveMap={texture}
            emissive="#ffffff"
            emissiveIntensity={0.42}
            metalness={0.25}
            roughness={0.35}
            envMapIntensity={0.6}
          />
          <meshStandardMaterial
            attach="material-1"
            color="#0d2f78"
            metalness={0.6}
            roughness={0.3}
            emissive="#0a2a6a"
            emissiveIntensity={0.4}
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
      <Logo mobile={mobile} reducedMotion={reducedMotion} />
      <Particles count={mobile ? 90 : 420} reduced={reducedMotion} />
    </Canvas>
  );
}
