import Image from "next/image";

// Flat version of the ORO WORKS logo mark, used while the 3D scene loads, when
// WebGL is unavailable, and for server rendering.
export function InfinityFallback() {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <Image
        src="/images/oro-logo-mark.webp"
        alt="ORO WORKS logo"
        width={1600}
        height={716}
        priority
        sizes="(min-width: 768px) 45vw, 90vw"
        className="h-auto w-full max-w-[34rem] drop-shadow-[0_0_40px_rgba(25,198,208,0.25)]"
      />
    </div>
  );
}
