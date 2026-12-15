"use client";

import { motion, useReducedMotion } from "motion/react";
import { Container, Section, SectionHeading } from "@/components/ui/section";
import { Reveal } from "@/components/animations/reveal";

const steps = [
  { title: "Let's Talk", text: "Share your idea and goals with us." },
  { title: "Plan", text: "We shape the approach and scope together." },
  { title: "Create", text: "Design and development take shape." },
  { title: "Review", text: "You review the work and we refine it." },
  { title: "Launch", text: "Your project goes live." },
  { title: "Support", text: "We stay available after launch." },
];

export function ProcessSection() {
  const reduce = useReducedMotion();

  return (
    <Section id="process" aria-labelledby="process-title">
      <Container>
        <Reveal>
          <SectionHeading
            id="process-title"
            eyebrow="Process"
            title="From Idea to Impact."
          />
        </Reveal>

        <div className="relative mt-12 md:mt-16">
          {/* Connecting line: horizontal on desktop, vertical on mobile */}
          <div
            aria-hidden
            className="bg-line absolute top-0 bottom-0 left-[19px] w-px lg:top-[19px] lg:right-0 lg:bottom-auto lg:left-0 lg:h-px lg:w-auto"
          />
          <motion.div
            aria-hidden
            className="from-cyan to-digital-blue absolute top-0 bottom-0 left-[19px] w-px origin-top bg-gradient-to-b lg:top-[19px] lg:right-0 lg:bottom-auto lg:left-0 lg:h-px lg:w-auto lg:origin-left lg:bg-gradient-to-r"
            initial={reduce ? false : { scaleY: 0, scaleX: 1 }}
            whileInView={{ scaleY: 1 }}
            viewport={{ once: true, margin: "-120px" }}
            transition={{ duration: 1.4, ease: "easeOut" }}
          />

          <ol className="relative grid gap-8 lg:grid-cols-6 lg:gap-6">
            {steps.map((s, i) => (
              <li key={s.title} className="relative pl-14 lg:pt-14 lg:pl-0">
                <Reveal delay={i * 0.08}>
                  <span className="pulse-ring border-cyan bg-midnight text-cyan absolute top-0 left-0 flex size-10 items-center justify-center rounded-full border font-mono text-xs">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div className="border-line bg-card rounded-2xl border p-5 lg:border-0 lg:bg-transparent lg:p-0">
                    <h3 className="font-display text-lg font-bold">
                      {s.title}
                    </h3>
                    <p className="text-ink-soft mt-1 text-sm">{s.text}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </Container>
    </Section>
  );
}
