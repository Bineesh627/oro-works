import { cn } from "@/lib/utils/cn";

// Placeholder blocks shown while admin data streams in. They are purely
// decorative (aria-hidden); the wrapper announces a single "Loading" status.
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("bg-line/60 animate-pulse rounded-xl", className)}
    />
  );
}

function Loading({
  children,
  label,
}: {
  children: React.ReactNode;
  label: string;
}) {
  return (
    <div role="status" aria-busy="true" aria-live="polite">
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <Loading label="Loading list">
      <ul
        className="divide-line border-line divide-y rounded-2xl border"
        aria-hidden
      >
        {Array.from({ length: rows }, (_, i) => (
          <li key={i} className="flex items-center gap-4 p-4">
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-3 w-1/2" />
            </div>
            <Skeleton className="hidden h-8 w-20 rounded-full sm:block" />
            <Skeleton className="h-8 w-24 rounded-full" />
          </li>
        ))}
      </ul>
    </Loading>
  );
}

export function OverviewSkeleton() {
  return (
    <Loading label="Loading overview">
      <div aria-hidden>
        <div className="mb-10 grid grid-cols-2 gap-4 md:grid-cols-5">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
        <div className="grid gap-8 lg:grid-cols-2">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      </div>
    </Loading>
  );
}

export function FormSkeleton() {
  return (
    <Loading label="Loading form">
      <div className="space-y-5" aria-hidden>
        <div className="grid gap-5 md:grid-cols-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-12" />
          ))}
        </div>
        <Skeleton className="h-20" />
        <Skeleton className="h-32" />
        <Skeleton className="h-12 w-40 rounded-full" />
      </div>
    </Loading>
  );
}

export function GridSkeleton({ items = 8 }: { items?: number }) {
  return (
    <Loading label="Loading images">
      <div
        className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4"
        aria-hidden
      >
        {Array.from({ length: items }, (_, i) => (
          <Skeleton key={i} className="aspect-square" />
        ))}
      </div>
    </Loading>
  );
}

export function PageSkeleton() {
  return (
    <Loading label="Loading">
      <div aria-hidden>
        <Skeleton className="mb-3 h-8 w-56" />
        <Skeleton className="mb-8 h-4 w-80 max-w-full" />
        <ListSkeleton />
      </div>
    </Loading>
  );
}
