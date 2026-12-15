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
      <div aria-hidden className="grid-lines absolute inset-0 -z-10" />
      <div
        aria-hidden
        className="orb bg-cyan/30 -top-10 -left-16 -z-10 size-56 md:size-96"
      />
      <div
        aria-hidden
        className="orb bg-digital-blue/30 right-[-4rem] bottom-1/4 -z-10 size-64 [animation-delay:-6s] md:size-[28rem]"
      />
      <HeroVisual />
      <HeroContent />
    </section>
  );
}
