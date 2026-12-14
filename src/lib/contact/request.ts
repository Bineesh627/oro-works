// Helpers for reading trustworthy-enough facts from an incoming request.

export function clientIp(headers: Headers): string {
  // On Vercel, x-forwarded-for is set by the platform (first value = client).
  const xff = headers.get("x-forwarded-for");
  const ip = xff?.split(",")[0]?.trim() || headers.get("x-real-ip") || "";
  return ip.slice(0, 64) || "unknown";
}

// Browsers always send Origin on cross-site POSTs. Reject when it is present
// and does not match the host we are serving.
export function isSameOrigin(headers: Headers): boolean {
  const origin = headers.get("origin");
  if (!origin) return true; // non-browser clients; other layers still apply
  const host = headers.get("x-forwarded-host") ?? headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
