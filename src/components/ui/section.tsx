import { cn } from "@/lib/utils/cn";

export function Container({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-10",
        className,
      )}
      {...props}
    />
  );
}

export function Section({
  className,
  ...props
}: React.ComponentProps<"section">) {
  return (
    <section
      className={cn("overflow-x-clip py-16 md:py-28 lg:py-36", className)}
      {...props}
    />
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  className,
  id,
  as: Heading = "h2",
}: {
  as?: "h1" | "h2";
  id?: string;
  eyebrow?: string;
  title: string;
  description?: string;
  className?: string;
}) {
  return (
    <header className={cn("max-w-3xl", className)}>
      {eyebrow && (
        <p className="text-cyan mb-4 font-mono text-xs tracking-[0.3em] uppercase">
          {eyebrow}
        </p>
      )}
      <Heading
        id={id}
        className="font-display text-[length:var(--text-section)] leading-[1.02] font-bold tracking-tight"
      >
        {title}
      </Heading>
      {description && (
        <p className="text-ink-soft mt-5 text-base md:text-lg">{description}</p>
      )}
    </header>
  );
}
