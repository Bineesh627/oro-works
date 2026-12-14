"use client";

import { motion, useReducedMotion } from "motion/react";
import { ChevronDown } from "lucide-react";
import { LinkButton } from "@/components/ui/button";
import { site } from "@/lib/site";

const ease = [0.22, 1, 0.36, 1] as const;

function Line({
  children,
  delay,
}: {
  children: React.ReactNode;
  delay: number;
}) {
  const reduce = useReducedMotion();
  return (
    <span className="block overflow-hidden pb-[0.08em]">
      <motion.span
        className="block"
        initial={reduce ? false : { y: "110%" }}
        animate={{ y: 0 }}
        transition={{ duration: 0.9, delay, ease }}
      >
        {children}
      </motion.span>
    </span>
  );
}

export function HeroContent() {
  const reduce = useReducedMotion();
  const fadeUp = (delay: number) => ({
    initial: reduce ? false : { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.8, delay, ease },
  });

  return (
    <div className="relative z-10 mx-auto flex min-h-svh w-full max-w-7xl flex-col justify-end px-4 pt-28 pb-24 sm:px-6 md:justify-center md:pb-16 lg:px-10">
      <div className="max-w-3xl">
        <motion.p
          {...fadeUp(1.6)}
          className="text-cyan mb-5 font-mono text-xs tracking-[0.35em] uppercase"
        >
          {site.name}
        </motion.p>

        <h1 className="font-display text-[length:var(--text-hero)] leading-[0.95] font-bold tracking-tight">
          <Line delay={1.8}>Think Original.</Line>
          <Line delay={1.95}>
            Create{" "}
            <span className="from-cyan to-digital-blue bg-gradient-to-r bg-clip-text text-transparent">
              Impact.
            </span>
          </Line>
        </h1>

        <motion.p
          {...fadeUp(2.3)}
          className="text-ink-soft mt-6 max-w-lg text-base md:text-lg"
        >
          We create meaningful digital experiences through creative design,
          modern websites and digital solutions.
        </motion.p>

        <motion.div {...fadeUp(2.5)} className="mt-8 flex flex-wrap gap-3">
          <LinkButton href="/work" size="lg">
            Explore Our Work
          </LinkButton>
          <LinkButton href="/contact" variant="outline" size="lg">
            Let&apos;s Talk
          </LinkButton>
        </motion.div>
      </div>

      <motion.a
        href="#selected-work"
        {...fadeUp(2.9)}
        className="text-ink-soft hover:text-cyan absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-1 font-mono text-[11px] tracking-[0.3em] uppercase md:flex"
      >
        Scroll to Explore
        <ChevronDown className="size-4 animate-bounce motion-reduce:animate-none" />
      </motion.a>
    </div>
  );
}
