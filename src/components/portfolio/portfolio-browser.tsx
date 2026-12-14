"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { Category, PortfolioProject } from "@/types/project";
import { ProjectCard } from "@/components/portfolio/project-card";
import { cn } from "@/lib/utils/cn";

type Props = { categories: Category[]; projects: PortfolioProject[] };

function Browser({ categories, projects }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const reduce = useReducedMotion();

  // The URL is the source of truth, so the filter survives back/forward
  // navigation and can be shared. Unknown values fall back to "all".
  const requested = searchParams.get("category");
  const active = categories.some((c) => c.slug === requested)
    ? (requested as string)
    : "all";

  const visible =
    active === "all"
      ? projects
      : projects.filter((p) => p.categorySlug === active);

  function select(slug: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (slug === "all") params.delete("category");
    else params.set("category", slug);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  const tabs = [
    { id: "all", name: "All Projects", slug: "all" },
    ...categories,
  ];

  return (
    <>
      <div
        role="toolbar"
        aria-label="Filter projects by category"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
      >
        {tabs.map((tab) => {
          const isActive = tab.slug === active;
          return (
            <button
              key={tab.slug}
              type="button"
              aria-pressed={isActive}
              onClick={() => select(tab.slug)}
              className={cn(
                "relative min-h-11 shrink-0 rounded-full border px-5 text-sm transition-colors",
                isActive
                  ? "text-midnight border-transparent"
                  : "border-line text-ink-soft hover:border-cyan hover:text-cyan",
              )}
            >
              {isActive && (
                <motion.span
                  layoutId="category-pill"
                  className="from-cyan to-digital-blue absolute inset-0 rounded-full bg-gradient-to-r"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                />
              )}
              <span className="relative">{tab.name}</span>
            </button>
          );
        })}
      </div>

      <p className="sr-only" aria-live="polite">
        {visible.length} {visible.length === 1 ? "project" : "projects"} shown
      </p>

      {visible.length === 0 ? (
        <p className="border-line text-ink-soft mt-14 rounded-2xl border border-dashed p-10 text-center">
          {projects.length === 0
            ? "Projects will appear here once they are published."
            : "No projects in this category yet."}
        </p>
      ) : (
        <motion.ul
          layout={!reduce}
          className="mt-12 grid gap-x-6 gap-y-14 md:grid-cols-2 lg:grid-cols-3"
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {visible.map((project, i) => (
              <motion.li
                key={project.id}
                layout={!reduce}
                initial={reduce ? false : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.4, delay: Math.min(i, 5) * 0.04 }}
              >
                <ProjectCard project={project} priority={i < 3} />
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      )}
    </>
  );
}

// Server-rendered version shown before hydration (and to crawlers): plain
// category links and the full project list. The interactive filter replaces
// it once the URL has been read on the client.
function StaticFallback({ categories, projects }: Props) {
  return (
    <>
      <nav
        aria-label="Project categories"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
      >
        {[{ slug: "all", name: "All Projects" }, ...categories].map((c) => (
          <Link
            key={c.slug}
            href={c.slug === "all" ? "/work" : `/work?category=${c.slug}`}
            className="border-line text-ink-soft flex min-h-11 shrink-0 items-center rounded-full border px-5 text-sm"
          >
            {c.name}
          </Link>
        ))}
      </nav>
      {projects.length > 0 && (
        <ul className="mt-12 grid gap-x-6 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((project, i) => (
            <li key={project.id}>
              <ProjectCard project={project} priority={i < 3} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

// useSearchParams requires a Suspense boundary in statically rendered pages.
export function PortfolioBrowser(props: Props) {
  return (
    <Suspense fallback={<StaticFallback {...props} />}>
      <Browser {...props} />
    </Suspense>
  );
}
