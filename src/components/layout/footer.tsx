import Link from "next/link";
import { navLinks, services, site } from "@/lib/site";
import { Container } from "@/components/ui/section";
import { Logo } from "@/components/layout/logo";
import { CopyrightYear } from "@/components/layout/copyright-year";

export function Footer() {
  return (
    <footer className="border-line bg-midnight border-t">
      <Container className="grid grid-cols-2 gap-x-6 gap-y-10 py-12 pb-28 md:gap-12 md:py-16 md:pb-16 lg:grid-cols-4">
        <div className="col-span-2 space-y-4 lg:col-span-1">
          <Logo />
          <p className="text-ink-soft max-w-xs text-sm">{site.tagline}</p>
          <p className="text-cyan font-mono text-xs tracking-[0.2em] uppercase">
            {site.philosophy.join(" · ")}
          </p>
        </div>

        <nav aria-label="Footer">
          <h2 className="text-ink mb-4 font-mono text-xs tracking-[0.2em] uppercase">
            Navigate
          </h2>
          <ul className="text-ink-soft space-y-1 text-sm">
            {navLinks.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="hover:text-cyan inline-flex min-h-11 items-center"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="text-ink mb-4 font-mono text-xs tracking-[0.2em] uppercase">
            Services
          </h2>
          <ul className="text-ink-soft space-y-2 text-sm">
            {services.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>

        <div className="col-span-2 sm:col-span-1">
          <h2 className="text-ink mb-4 font-mono text-xs tracking-[0.2em] uppercase">
            Contact
          </h2>
          <address className="text-ink-soft space-y-2 text-sm not-italic">
            <p>
              <a href={`mailto:${site.email}`} className="hover:text-cyan">
                {site.email}
              </a>
            </p>
            <p>
              <a href={`tel:+91${site.phone}`} className="hover:text-cyan">
                {site.phoneDisplay}
              </a>
            </p>
            <p>{site.location}</p>
          </address>
          {site.socials.length > 0 && (
            <ul className="mt-4 flex gap-4 text-sm">
              {site.socials.map((s) => (
                <li key={s.href}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-ink-soft hover:text-cyan"
                  >
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Container>
      <div className="border-line text-ink-soft border-t py-6 text-center text-xs">
        © <CopyrightYear /> {site.name}. All rights reserved.
      </div>
    </footer>
  );
}
