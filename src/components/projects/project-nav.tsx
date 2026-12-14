import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { PortfolioProject } from "@/types/project";

export function ProjectNav({
  previous,
  next,
}: {
  previous: PortfolioProject | null;
  next: PortfolioProject | null;
}) {
  return (
    <nav
      aria-label="Project navigation"
      className="border-line grid gap-4 border-t py-10 sm:grid-cols-3 sm:items-center"
    >
      <div>
        {previous && (
          <Link
            href={`/work/${previous.slug}`}
            className="group hover:text-cyan inline-flex min-h-11 items-center gap-3"
          >
            <ArrowLeft className="size-5 transition-transform group-hover:-translate-x-1" />
            <span>
              <span className="text-ink-soft block font-mono text-[11px] tracking-widest uppercase">
                Previous
              </span>
              {previous.title}
            </span>
          </Link>
        )}
      </div>
      <div className="sm:text-center">
        <Link
          href="/work"
          className="hover:text-cyan inline-flex min-h-11 items-center text-sm"
        >
          Back to all work
        </Link>
      </div>
      <div className="sm:text-right">
        {next && (
          <Link
            href={`/work/${next.slug}`}
            className="group hover:text-cyan inline-flex min-h-11 items-center gap-3 text-left"
          >
            <span>
              <span className="text-ink-soft block font-mono text-[11px] tracking-widest uppercase">
                Next
              </span>
              {next.title}
            </span>
            <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
          </Link>
        )}
      </div>
    </nav>
  );
}
