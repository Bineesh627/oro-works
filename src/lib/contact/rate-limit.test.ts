import { beforeEach, describe, expect, it } from "vitest";
import { rateLimit, resetRateLimits } from "@/lib/contact/rate-limit";
import { clientIp, isSameOrigin } from "@/lib/contact/request";

beforeEach(resetRateLimits);

describe("rateLimit", () => {
  it("blocks after the limit and recovers after the window", () => {
    for (let i = 0; i < 3; i++)
      expect(rateLimit("a", 3, 1000, 100 + i).allowed).toBe(true);
    const blocked = rateLimit("a", 3, 1000, 500);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    expect(rateLimit("a", 3, 1000, 1200).allowed).toBe(true);
  });
  it("tracks keys independently", () => {
    rateLimit("a", 1, 1000, 0);
    expect(rateLimit("a", 1, 1000, 1).allowed).toBe(false);
    expect(rateLimit("b", 1, 1000, 1).allowed).toBe(true);
  });
});

describe("request helpers", () => {
  it("takes the first forwarded address", () => {
    expect(
      clientIp(new Headers({ "x-forwarded-for": "1.2.3.4, 9.9.9.9" })),
    ).toBe("1.2.3.4");
    expect(clientIp(new Headers())).toBe("unknown");
  });
  it("rejects cross-origin posts", () => {
    expect(
      isSameOrigin(
        new Headers({ origin: "https://evil.test", host: "oroworks.com" }),
      ),
    ).toBe(false);
    expect(
      isSameOrigin(
        new Headers({ origin: "https://oroworks.com", host: "oroworks.com" }),
      ),
    ).toBe(true);
    expect(isSameOrigin(new Headers({ origin: "not a url", host: "x" }))).toBe(
      false,
    );
    expect(isSameOrigin(new Headers({ host: "x" }))).toBe(true);
  });
});
