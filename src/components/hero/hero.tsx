import { HeroVisual } from "@/components/hero/hero-visual";
import { HeroContent } from "@/components/hero/hero-content";

export function Hero() {
  return (
    <section
      aria-label="Introduction"
      className="bg-midnight relative isolate min-h-svh overflow-hidden"
    >
      {/* Atmospheric background */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[radial-gradient(60%_60%_at_75%_45%,rgba(16,62,104,0.75),transparent_70%),radial-gradient(40%_40%_at_20%_90%,rgba(25,198,208,0.08),transparent_70%)]"
      />
      <HeroVisual />
      <HeroContent />
    </section>
  );
}
