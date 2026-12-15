import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { MediaImage } from "@/components/ui/media-image";
import type { PortfolioProject } from "@/types/project";
import { cn } from "@/lib/utils/cn";

export function ProjectCard({
  project,
  priority = false,
  className,
}: {
  project: PortfolioProject;
  priority?: boolean;
  className?: string;
}) {
  return (
    <article className={cn("group", className)}>
      <Link
        href={`/work/${project.slug}`}
        className="block rounded-2xl transition-transform duration-200 focus-visible:outline-2 active:scale-[0.98]"
      >
        <div className="border-line bg-card group-hover:border-cyan/70 relative aspect-[4/3] overflow-hidden rounded-2xl border transition-colors duration-300">
          {project.coverImageUrl ? (
            <MediaImage
              src={project.coverImageUrl}
              alt={project.coverImageAlt ?? project.title}
              fill
              priority={priority}
              sizes="(min-width: 1024px) 45vw, 100vw"
              className="object-cover transition-transform duration-700 group-hover:scale-105"
            />
          ) : (
            <div
              aria-hidden
              className="from-deep-blue/60 to-card absolute inset-0 bg-gradient-to-br"
            />
          )}
          {/* Cyan overlay: hover only on pointer devices */}
          <div
            aria-hidden
            className="bg-cyan/0 [@media(hover:hover)]:group-hover:bg-cyan/15 absolute inset-0 transition-colors duration-300"
          />
          <span
            aria-hidden
            className="bg-midnight/70 text-cyan absolute top-4 right-4 flex size-11 items-center justify-center rounded-full backdrop-blur transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          >
            <ArrowUpRight className="size-5" />
          </span>
        </div>

        <div className="mt-5 transition-transform duration-300 [@media(hover:hover)]:group-hover:-translate-y-1">
          {project.categoryName && (
            <p className="text-cyan mb-2 font-mono text-[11px] tracking-[0.25em] uppercase">
              {project.categoryName}
            </p>
          )}
          <h3 className="font-display text-[length:var(--text-project)] leading-tight font-bold">
            {project.title}
          </h3>
          {project.shortDescription && (
            <p className="text-ink-soft mt-2 line-clamp-2">
              {project.shortDescription}
            </p>
          )}
          <span className="text-ink mt-3 inline-flex items-center gap-1 text-sm">
            View Project
          </span>
        </div>
      </Link>
    </article>
  );
}
