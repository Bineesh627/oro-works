"use client";

import { motion, useReducedMotion } from "motion/react";

type RevealProps = {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  /** Direction the element travels from. */
  from?: "up" | "left" | "right" | "scale";
  className?: string;
};

// Scroll-triggered entrance. Uses transform/opacity only (GPU friendly)
// and renders statically when the user prefers reduced motion.
export function Reveal({
  children,
  delay = 0,
  y = 28,
  from = "up",
  className,
}: RevealProps) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;

  const initial =
    from === "left"
      ? { opacity: 0, x: -40 }
      : from === "right"
        ? { opacity: 0, x: 40 }
        : from === "scale"
          ? { opacity: 0, scale: 0.92 }
          : { opacity: 0, y };

  return (
    <motion.div
      className={className}
      initial={initial}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      // A small negative margin so it also triggers on short phone screens.
      viewport={{ once: true, margin: "0px 0px -60px 0px" }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
