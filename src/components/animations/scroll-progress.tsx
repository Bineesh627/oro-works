"use client";

import { motion, useReducedMotion, useScroll, useSpring } from "motion/react";

// Thin cyan reading-progress bar pinned to the top of the viewport.
export function ScrollProgress() {
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 24 });
  if (reduce) return null;
  return (
    <motion.div
      aria-hidden
      style={{ scaleX }}
      className="from-cyan to-digital-blue fixed inset-x-0 top-0 z-[60] h-0.5 origin-left bg-gradient-to-r"
    />
  );
}
