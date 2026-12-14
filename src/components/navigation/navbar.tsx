"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Menu, X } from "lucide-react";
import { navLinks, site } from "@/lib/site";
import { cn } from "@/lib/utils/cn";
import { LinkButton } from "@/components/ui/button";
import { Logo } from "@/components/layout/logo";

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  if (href.startsWith("/#")) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  // The menu is open only for the path it was opened on, so navigating closes it.
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;
  const setOpen = (value: boolean | ((v: boolean) => boolean)) => {
    const next = typeof value === "function" ? value(open) : value;
    setOpenPath(next ? pathname : null);
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Lock body scroll while the menu is open.
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenPath(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-all duration-300",
          scrolled || open
            ? "border-line bg-midnight/80 border-b backdrop-blur-xl"
            : "border-b border-transparent bg-transparent",
        )}
      >
        <nav
          aria-label="Primary"
          className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 md:h-20 lg:px-10"
        >
          <Logo />

          <ul className="hidden items-center gap-8 md:flex">
            {navLinks.map((link) => {
              const active = isActive(pathname, link.href);
              return (
                <li key={link.href} className="relative">
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "hover:text-cyan py-2 text-sm transition-colors",
                      active ? "text-ink" : "text-ink-soft",
                    )}
                  >
                    {link.label}
                  </Link>
                  {active && (
                    <motion.span
                      layoutId="nav-underline"
                      className="bg-cyan absolute inset-x-0 -bottom-0.5 h-px"
                    />
                  )}
                </li>
              );
            })}
            <li>
              <LinkButton href="/contact">Let&apos;s Talk</LinkButton>
            </li>
          </ul>

          <button
            type="button"
            className="-mr-2 flex size-11 items-center justify-center md:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </nav>
      </header>

      {/* Rendered outside <header>: the header uses backdrop-filter, which would
          make this fixed panel size itself to the 64px header instead of the screen. */}
      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            className="bg-midnight fixed inset-x-0 top-16 bottom-0 z-40 flex flex-col justify-between overflow-y-auto px-6 pt-10 pb-8 md:hidden"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25 }}
          >
            <ul className="space-y-2">
              {navLinks.map((link, i) => (
                <motion.li
                  key={link.href}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.05 * i + 0.1 }}
                >
                  <Link
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className="font-display text-ink hover:text-cyan block py-2 text-4xl font-bold"
                  >
                    {link.label}
                  </Link>
                </motion.li>
              ))}
            </ul>
            <div className="text-ink-soft space-y-2 text-sm">
              <LinkButton href="/contact" className="mb-6 w-full">
                Let&apos;s Talk
              </LinkButton>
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
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
