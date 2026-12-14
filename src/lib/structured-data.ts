import { site } from "@/lib/site";
import { getSiteUrl } from "@/lib/url";

// Only facts from src/lib/site.ts (verified company information). No ratings,
// reviews, founders, prices or social profiles are invented.
export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: site.name,
    slogan: site.tagline,
    url: getSiteUrl(),
    email: site.email,
    telephone: `+91${site.phone}`,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Cochin",
      addressRegion: "Kerala",
      addressCountry: "IN",
    },
    ...(site.socials.length > 0
      ? { sameAs: site.socials.map((s) => s.href) }
      : {}),
  };
}
