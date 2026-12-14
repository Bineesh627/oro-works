import Link from "next/link";
import { site } from "@/lib/site";

// Text wordmark with an infinity glyph. Replace with the official logo asset when supplied.
export function Logo() {
  return (
    <Link
      href="/"
      aria-label={`${site.name} home`}
      className="font-display flex min-h-11 items-center gap-2 text-lg font-bold tracking-wide"
    >
      <span
        aria-hidden
        className="from-cyan to-digital-blue bg-gradient-to-r bg-clip-text text-2xl leading-none text-transparent"
      >
        ∞
      </span>
      {site.name}
    </Link>
  );
}
