"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { ProjectMedia } from "@/types/project";
import { MediaImage } from "@/components/ui/media-image";
import { cn } from "@/lib/utils/cn";

function Lightbox({
  images,
  startIndex,
  onClose,
}: {
  images: ProjectMedia[];
  startIndex: number;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(startIndex);
  const closeRef = useRef<HTMLButtonElement>(null);
  const touchStart = useRef<number | null>(null);
  const count = images.length;

  const go = useCallback(
    (delta: number) => setIndex((i) => (i + delta + count) % count),
    [count],
  );

  useEffect(() => {
    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [go, onClose]);

  const current = images[index];
  const neighbours =
    count > 1
      ? [images[(index + 1) % count], images[(index - 1 + count) % count]]
      : [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Image ${index + 1} of ${count}`}
      className="bg-midnight/95 fixed inset-0 z-[60] flex flex-col backdrop-blur-md"
      onTouchStart={(e) => {
        touchStart.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (touchStart.current === null) return;
        const dx = e.changedTouches[0].clientX - touchStart.current;
        touchStart.current = null;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
      }}
    >
      <div className="flex items-center justify-between px-4 py-3">
        <p className="text-ink-soft font-mono text-xs tracking-widest">
          {index + 1} / {count}
        </p>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close gallery"
          className="hover:text-cyan flex size-11 items-center justify-center rounded-full"
        >
          <X className="size-6" />
        </button>
      </div>

      <div className="relative flex-1" onClick={onClose}>
        <MediaImage
          key={current.id}
          src={current.url}
          alt={current.alt}
          fill
          sizes="100vw"
          className="object-contain p-2 md:p-8"
          priority
        />
      </div>

      {/* Warm the cache for adjacent images */}
      <div className="hidden" aria-hidden>
        {neighbours.map((n) => (
          <MediaImage key={n.id} src={n.url} alt="" width={16} height={10} />
        ))}
      </div>

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Previous image"
            className="bg-midnight/70 hover:text-cyan absolute top-1/2 left-2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full md:left-6"
          >
            <ChevronLeft className="size-6" />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Next image"
            className="bg-midnight/70 hover:text-cyan absolute top-1/2 right-2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full md:right-6"
          >
            <ChevronRight className="size-6" />
          </button>
        </>
      )}
    </div>
  );
}

export function Gallery({ images }: { images: ProjectMedia[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  const close = useCallback(() => {
    setOpenIndex(null);
    triggerRef.current?.focus();
  }, []);

  if (images.length === 0) return null;

  return (
    <>
      <ul className="grid gap-4 md:grid-cols-2">
        {images.map((img, i) => (
          <li key={img.id} className={cn(i % 3 === 0 && "md:col-span-2")}>
            <button
              type="button"
              aria-label={`Open image ${i + 1} of ${images.length}: ${img.alt}`}
              onClick={(e) => {
                triggerRef.current = e.currentTarget;
                setOpenIndex(i);
              }}
              className="group border-line bg-card relative block aspect-[16/10] w-full cursor-zoom-in overflow-hidden rounded-2xl border"
            >
              <MediaImage
                src={img.url}
                alt={img.alt}
                fill
                loading="lazy"
                sizes={
                  i % 3 === 0
                    ? "(min-width: 1280px) 1200px, 100vw"
                    : "(min-width: 768px) 50vw, 100vw"
                }
                className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
              />
            </button>
          </li>
        ))}
      </ul>

      {openIndex !== null && (
        <Lightbox images={images} startIndex={openIndex} onClose={close} />
      )}
    </>
  );
}
