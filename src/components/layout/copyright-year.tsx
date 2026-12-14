import { cacheLife } from "next/cache";

// Cached so the year is not captured as an unstable value at prerender time.
export async function CopyrightYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}
