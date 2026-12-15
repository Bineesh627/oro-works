import { isDemoDataEnabled } from "@/features/projects/queries";

export function DemoBanner() {
  if (!isDemoDataEnabled()) return null;
  return (
    <p
      role="status"
      className="border-cyan/50 bg-midnight/90 text-cyan fixed top-[4.5rem] left-3 z-40 rounded-full border px-3 py-1 font-mono text-[11px] tracking-wider uppercase backdrop-blur md:top-auto md:bottom-3"
    >
      Demo data (development only)
    </p>
  );
}
