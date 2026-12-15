"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { MessageCircle, Phone, Send } from "lucide-react";
import { useEffect, useState } from "react";
import { site } from "@/lib/site";

// Phone-only quick actions pinned to the bottom edge once the visitor has
// scrolled past the hero. Hidden on /contact where the form is the action.
export function MobileActionBar() {
  const pathname = usePathname();
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 480);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (pathname.startsWith("/contact")) return null;

  const item =
    "flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium active:scale-95 transition-transform";

  return (
    <AnimatePresence>
      {show && (
        <motion.nav
          aria-label="Quick contact"
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className="border-line bg-midnight/90 fixed inset-x-3 bottom-3 z-40 flex rounded-2xl border px-2 py-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] shadow-[0_10px_40px_rgba(0,0,0,0.5)] backdrop-blur-xl md:hidden"
        >
          <a href={`tel:+91${site.phone}`} className={`${item} text-ink-soft`}>
            <Phone aria-hidden className="text-cyan size-5" />
            Call
          </a>
          <a
            href={site.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`${item} text-ink-soft`}
          >
            <MessageCircle aria-hidden className="text-cyan size-5" />
            WhatsApp
          </a>
          <Link href="/contact" className={`${item} text-cyan`}>
            <Send aria-hidden className="size-5" />
            Start a project
          </Link>
        </motion.nav>
      )}
    </AnimatePresence>
  );
}
