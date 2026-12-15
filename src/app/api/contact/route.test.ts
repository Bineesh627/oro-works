import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  insert: vi.fn(),
  counts: { email: 0, all: 0 },
  configured: true,
}));

vi.mock("@/lib/supabase/config", () => ({
  isSupabaseConfigured: () => mocks.configured,
}));
vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => ({
    from: () => ({
      select: () => {
        const f: Record<string, unknown> = {};
        let byEmail = false;
        f.eq = () => ((byEmail = true), f);
        f.gte = () =>
          Promise.resolve({
            count: byEmail ? mocks.counts.email : mocks.counts.all,
            error: null,
          });
        return f;
      },
      insert: mocks.insert,
    }),
  }),
}));

import { POST } from "@/app/api/contact/route";
import { resetRateLimits } from "@/lib/contact/rate-limit";

const valid = {
  name: "Asha",
  businessName: "Asha Foods",
  email: "asha@example.com",
  phone: "9876543210",
  service: "Branding & Design",
  budgetRange: "",
  message: "Please contact me about branding.",
  website: "",
};

let ipCounter = 0;
function req(body: unknown, headers: Record<string, string> = {}) {
  return new Request("http://localhost/api/contact", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      host: "localhost",
      "x-forwarded-for": `10.0.0.${ipCounter}`,
      ...headers,
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  resetRateLimits();
  ipCounter++;
  mocks.configured = true;
  mocks.counts = { email: 0, all: 0 };
  mocks.insert.mockResolvedValue({ error: null });
  process.env.SUPABASE_SECRET_KEY = "secret";
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("POST /api/contact", () => {
  it("stores a valid enquiry", async () => {
    const res = await POST(req(valid));
    expect(res.status).toBe(201);
    expect(mocks.insert).toHaveBeenCalledWith(
      expect.objectContaining({
        email: "asha@example.com",
        business_name: "Asha Foods",
        budget_range: null,
      }),
    );
    expect(mocks.insert.mock.calls[0][0]).not.toHaveProperty("website");
  });
  it("returns field errors for invalid input", async () => {
    const res = await POST(req({ ...valid, email: "bad" }));
    expect(res.status).toBe(422);
    expect((await res.json()).fields.email).toBeTruthy();
    expect(mocks.insert).not.toHaveBeenCalled();
  });
  it("silently drops honeypot posts", async () => {
    const res = await POST(req({ ...valid, website: "http://spam.test" }));
    expect(res.status).toBe(200);
    expect(mocks.insert).not.toHaveBeenCalled();
  });
  it("silently drops posts submitted too fast", async () => {
    const res = await POST(req({ ...valid, startedAt: Date.now() - 500 }));
    expect(res.status).toBe(200);
    expect(mocks.insert).not.toHaveBeenCalled();
  });
  it("rejects cross-origin, wrong content type, bad JSON and oversized bodies", async () => {
    expect(
      (await POST(req(valid, { origin: "https://evil.test" }))).status,
    ).toBe(403);
    expect(
      (await POST(req(valid, { "content-type": "text/plain" }))).status,
    ).toBe(415);
    expect((await POST(req("{not json"))).status).toBe(400);
    expect(
      (await POST(req({ ...valid, message: "x".repeat(20000) }))).status,
    ).toBe(413);
    expect(mocks.insert).not.toHaveBeenCalled();
  });
  it("rate limits per IP", async () => {
    for (let i = 0; i < 5; i++)
      expect((await POST(req(valid))).status).toBe(201);
    const res = await POST(req(valid));
    expect(res.status).toBe(429);
    expect(res.headers.get("retry-after")).toBeTruthy();
  });
  it("limits repeated submissions per email and globally", async () => {
    mocks.counts.email = 3;
    expect((await POST(req(valid))).status).toBe(429);
    mocks.counts = { email: 0, all: 200 };
    expect((await POST(req(valid))).status).toBe(429);
    expect(mocks.insert).not.toHaveBeenCalled();
  });
  it("reports unavailable when Supabase is not configured", async () => {
    mocks.configured = false;
    expect((await POST(req(valid))).status).toBe(503);
  });
  it("hides database errors", async () => {
    mocks.insert.mockResolvedValue({ error: { message: "secret sql detail" } });
    const res = await POST(req(valid));
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("secret sql");
  });
});
