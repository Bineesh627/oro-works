"use client";

import { useRef } from "react";
import { cn } from "@/lib/utils/cn";

// Card with a soft cyan glow that follows the pointer (mouse/pen only) and a
// press effect on touch. The glow is pure CSS driven by two custom properties.
export function SpotlightCard({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={ref}
      onPointerMove={(e) => {
        if (e.pointerType === "touch") return;
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${e.clientX - r.left}px`);
        el.style.setProperty("--my", `${e.clientY - r.top}px`);
      }}
      className={cn(
        "spotlight border-line bg-card hover:border-cyan/60 relative overflow-hidden rounded-2xl border p-5 transition-[transform,border-color,box-shadow] duration-300 active:scale-[0.98] sm:p-6 [@media(hover:hover)]:hover:-translate-y-1 [@media(hover:hover)]:hover:shadow-[0_18px_50px_-20px_rgba(25,198,208,0.35)]",
        className,
      )}
    >
      <div className="relative z-10">{children}</div>
    </div>
  );
}
