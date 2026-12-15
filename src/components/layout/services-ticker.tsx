import { Sparkles } from "lucide-react";
import { services } from "@/lib/site";

// Endlessly scrolling ribbon of service names. The second copy is hidden from
// assistive tech; motion stops for reduced-motion users (see globals.css).
export function ServicesTicker() {
  const row = (hidden: boolean) => (
    <ul
      aria-hidden={hidden || undefined}
      className="marquee-track flex shrink-0 items-center gap-8 pr-8"
    >
      {services.map((s) => (
        <li
          key={s}
          className="text-ink-soft flex items-center gap-8 font-mono text-xs tracking-[0.2em] whitespace-nowrap uppercase sm:text-sm"
        >
          {s}
          <Sparkles aria-hidden className="text-cyan size-4" />
        </li>
      ))}
    </ul>
  );
  return (
    <div
      aria-label="Our services"
      role="group"
      className="border-line bg-card/40 marquee overflow-hidden border-y py-4"
    >
      <div className="marquee-inner flex w-max">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
