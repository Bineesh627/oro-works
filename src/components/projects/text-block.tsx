// Labelled narrative block. Renders nothing when the field is empty so
// incomplete case studies still look intentional.
export function TextBlock({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-line grid gap-4 border-t py-10 md:grid-cols-[1fr_2fr] md:gap-12 md:py-14">
      <h2 className="text-cyan font-mono text-xs tracking-[0.3em] uppercase">
        {label}
      </h2>
      <div className="text-ink-soft space-y-4 text-lg">{children}</div>
    </section>
  );
}

export function Paragraphs({ text }: { text: string }) {
  return (
    <>
      {text
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p, i) => (
          <p key={i}>{p}</p>
        ))}
    </>
  );
}
