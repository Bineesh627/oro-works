import { NextResponse } from "next/server";
import { contactSchema, MIN_FILL_SECONDS } from "@/lib/validations/contact";
import { rateLimit } from "@/lib/contact/rate-limit";
import { clientIp, isSameOrigin } from "@/lib/contact/request";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";

const MAX_BODY_BYTES = 16 * 1024;
const PER_IP = { limit: 5, windowMs: 10 * 60 * 1000 };
const PER_EMAIL_PER_HOUR = 3;
const GLOBAL_PER_HOUR = 200;
const HOUR_MS = 60 * 60 * 1000;

const json = (body: unknown, status = 200, headers?: HeadersInit) =>
  NextResponse.json(body, { status, headers });

export async function POST(request: Request) {
  if (!isSameOrigin(request.headers)) {
    return json({ ok: false, error: "Request not allowed." }, 403);
  }
  if (
    !(request.headers.get("content-type") ?? "").includes("application/json")
  ) {
    return json({ ok: false, error: "Unsupported content type." }, 415);
  }

  const ip = clientIp(request.headers);
  const limited = rateLimit(`contact:${ip}`, PER_IP.limit, PER_IP.windowMs);
  if (!limited.allowed) {
    return json(
      { ok: false, error: "Too many requests. Please try again later." },
      429,
      { "Retry-After": String(limited.retryAfterSeconds) },
    );
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) {
    return json({ ok: false, error: "Message is too large." }, 413);
  }
  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return json({ ok: false, error: "Invalid request." }, 400);
  }

  const parsed = contactSchema.safeParse(payload);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      fields[key] ??= issue.message;
    }
    return json(
      { ok: false, error: "Please check the highlighted fields.", fields },
      422,
    );
  }
  const data = parsed.data;

  // Spam traps answer "success" so bots get no signal to adapt to.
  const tooFast =
    typeof data.startedAt === "number" &&
    Date.now() - data.startedAt < MIN_FILL_SECONDS * 1000;
  if (data.website !== "" || tooFast) {
    return json({ ok: true });
  }

  if (!isSupabaseConfigured() || !process.env.SUPABASE_SECRET_KEY) {
    return json(
      {
        ok: false,
        error:
          "The contact form is not available right now. Please email or call us.",
      },
      503,
    );
  }

  try {
    const supabase = createSupabaseAdminClient();
    const since = new Date(Date.now() - HOUR_MS).toISOString();
    const [byEmail, overall] = await Promise.all([
      supabase
        .from("enquiries")
        .select("id", { count: "exact", head: true })
        .eq("email", data.email)
        .gte("created_at", since),
      supabase
        .from("enquiries")
        .select("id", { count: "exact", head: true })
        .gte("created_at", since),
    ]);
    if (byEmail.error || overall.error) throw byEmail.error ?? overall.error;
    if (
      (byEmail.count ?? 0) >= PER_EMAIL_PER_HOUR ||
      (overall.count ?? 0) >= GLOBAL_PER_HOUR
    ) {
      return json(
        { ok: false, error: "Too many requests. Please try again later." },
        429,
        { "Retry-After": "3600" },
      );
    }

    const { error } = await supabase.from("enquiries").insert({
      name: data.name,
      business_name: data.businessName,
      email: data.email,
      phone: data.phone,
      service: data.service,
      budget_range: data.budgetRange,
      message: data.message,
    });
    if (error) throw error;
  } catch (error) {
    console.error("Contact submission failed", error);
    return json(
      {
        ok: false,
        error:
          "We could not send your message. Please try again or contact us directly.",
      },
      500,
    );
  }

  return json({ ok: true }, 201);
}
