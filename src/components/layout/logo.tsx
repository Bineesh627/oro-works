import Image from "next/image";
import Link from "next/link";
import { site } from "@/lib/site";

// Official ORO WORKS lockup: the logo mark with the wordmark beneath it.
// The wordmark is live text (light on the dark theme) because the supplied
// artwork has black text on white, which would be invisible on this site.
export function Logo() {
  return (
    <Link
      href="/"
      aria-label={`${site.name} home`}
      className="flex min-h-11 w-fit flex-col items-center justify-center gap-0.5"
    >
      <Image
        src="/images/oro-logo-mark.webp"
        alt=""
        width={1600}
        height={716}
        sizes="(min-width: 768px) 108px, 80px"
        className="h-9 w-auto md:h-12"
      />
      <span
        aria-hidden
        className="text-ink font-display text-[0.6rem] leading-none font-semibold tracking-[0.32em] uppercase md:text-[0.72rem]"
      >
        {site.name}
      </span>
    </Link>
  );
}
