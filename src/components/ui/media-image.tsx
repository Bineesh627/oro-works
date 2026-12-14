import Image, { type ImageProps } from "next/image";

// Thin wrapper around next/image. SVG sources (used by demo data) skip the
// optimizer because it does not process vector files.
export function MediaImage(props: ImageProps) {
  const src = typeof props.src === "string" ? props.src : "";
  return (
    // alt is supplied by the caller through props.
    // eslint-disable-next-line jsx-a11y/alt-text
    <Image {...props} unoptimized={props.unoptimized ?? src.endsWith(".svg")} />
  );
}
