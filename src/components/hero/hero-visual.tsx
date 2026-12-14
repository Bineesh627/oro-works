"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { InfinityFallback } from "@/components/hero/infinity-fallback";

// Three.js is loaded only on the client and only for the hero.
const InfinityScene = dynamic(
  () => import("@/components/hero/infinity-scene"),
  {
    ssr: false,
  },
);

const noopSubscribe = () => () => {};

// Probed once. useSyncExternalStore calls the snapshot on every render, and
// each probe would otherwise create (and leak) a WebGL context, eventually
// triggering "Too many active WebGL contexts".
let webglSupport: boolean | undefined;

function hasWebGL() {
  if (webglSupport !== undefined) return webglSupport;
  try {
    const canvas = document.createElement("canvas");
    const gl = (canvas.getContext("webgl2") ||
      canvas.getContext("webgl")) as WebGLRenderingContext | null;
    webglSupport = !!gl;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    webglSupport = false;
  }
  return webglSupport;
}

function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

export function HeroVisual() {
  const webgl = useSyncExternalStore(noopSubscribe, hasWebGL, () => false);
  const mobile = useMediaQuery("(max-width: 767px)");
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");

  // Pause rendering while the hero is off-screen.
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting),
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className="absolute inset-0">
      {webgl ? (
        <InfinityScene
          mobile={mobile}
          reducedMotion={reducedMotion}
          visible={visible}
        />
      ) : (
        <div className="flex h-full items-center justify-center md:justify-end md:pr-[8%]">
          <div className="w-[85%] max-w-xl md:w-[45%]">
            <InfinityFallback />
          </div>
        </div>
      )}
    </div>
  );
}
