// In-memory stand-in for the Supabase REST (PostgREST) and Auth (GoTrue) APIs,
// used ONLY for local end-to-end tests of the admin dashboard when no real
// Supabase project is available. It emulates the subset of behaviour the app
// uses (filters, order, limit, counts, unique/FK errors, cascade, RPCs, password
// sign-in). Row Level Security itself is verified separately against real
// Postgres semantics in supabase/tests/rls.test.mjs.
import http from "node:http";
import { randomUUID } from "node:crypto";

const port = Number(process.env.MOCK_PORT ?? 54321);
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const jwt = (u) =>
  `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: u.id, email: u.email, role: "authenticated", aud: "authenticated", exp: Math.floor(Date.now() / 1000) + 3600 })}.sig`;

const users = [
  { id: "00000000-0000-4000-8000-0000000000a1", email: "admin@oro.test", password: "admin-pass-1", role: "admin" },
  { id: "00000000-0000-4000-8000-0000000000b2", email: "user@oro.test", password: "user-pass-1", role: "user" },
];
const sessions = new Map(); // token -> user

const makeDb = () => ({
  profiles: users.map((u) => ({ id: u.id, email: u.email, role: u.role })),
  categories: [
    { id: "c0000000-0000-4000-8000-000000000001", name: "Website Development", slug: "website-development", description: null, display_order: 1 },
    { id: "c0000000-0000-4000-8000-000000000002", name: "Content", slug: "content", description: null, display_order: 2 },
    { id: "c0000000-0000-4000-8000-000000000003", name: "Empty Category", slug: "empty-category", description: null, display_order: 3 },
  ],
  projects: [
    { id: "d0000000-0000-4000-8000-000000000001", category_id: "c0000000-0000-4000-8000-000000000001", title: "Seed Project One", slug: "seed-project-one", short_description: "Seeded for tests.", overview: "Overview text.", challenge: null, solution: null, deliverables: ["Website"], technologies: ["Next.js"], cover_image_url: null, cover_image_key: null, is_featured: true, is_published: true, display_order: 1, meta_title: null, meta_description: null, created_at: "2026-01-01T00:00:00.000Z", updated_at: "2026-01-01T00:00:00.000Z" },
    { id: "d0000000-0000-4000-8000-000000000002", category_id: "c0000000-0000-4000-8000-000000000002", title: "Seed Project Two", slug: "seed-project-two", short_description: "Second seeded project.", overview: null, challenge: null, solution: null, deliverables: [], technologies: [], cover_image_url: null, cover_image_key: null, is_featured: false, is_published: true, display_order: 2, meta_title: null, meta_description: null, created_at: "2026-01-02T00:00:00.000Z", updated_at: "2026-01-02T00:00:00.000Z" },
    { id: "d0000000-0000-4000-8000-000000000003", category_id: "c0000000-0000-4000-8000-000000000001", title: "Seed Draft", slug: "seed-draft", short_description: null, overview: null, challenge: null, solution: null, deliverables: [], technologies: [], cover_image_url: null, cover_image_key: null, is_featured: false, is_published: false, display_order: 3, meta_title: null, meta_description: null, created_at: "2026-01-03T00:00:00.000Z", updated_at: "2026-01-03T00:00:00.000Z" },
  ],
  project_media: [],
  enquiries: [
    { id: "e0000000-0000-4000-8000-000000000001", name: "Asha", business_name: "Asha Foods", email: "asha@example.test", phone: "9999999999", service: "Branding", budget_range: null, message: "Hello there", status: "new", created_at: new Date().toISOString() },
  ],
});
let db = makeDb();
const uniq = { categories: ["slug"], projects: ["slug"] };
const fks = { projects: { category_id: "categories" } };

const now = () => new Date().toISOString();
function defaults(table, row) {
  const base = { id: randomUUID(), created_at: now() };
  if (table === "projects")
    return { ...base, updated_at: now(), short_description: null, overview: null, challenge: null, solution: null, deliverables: [], technologies: [], cover_image_url: null, cover_image_key: null, is_featured: false, is_published: false, display_order: 0, meta_title: null, meta_description: null, ...row };
  if (table === "categories") return { ...base, description: null, display_order: 0, ...row };
  if (table === "project_media") return { ...base, alt_text: "", media_type: "image", display_order: 0, ...row };
  if (table === "enquiries") return { ...base, status: "new", budget_range: null, ...row };
  return { ...base, ...row };
}

function parseFilters(params) {
  const filters = [];
  for (const [k, v] of params) {
    if (["select", "order", "limit", "offset", "on_conflict", "columns"].includes(k)) continue;
    const m = v.match(/^(not\.)?(eq|is|neq|in|gte)\.(.*)$/);
    if (!m) continue;
    filters.push({ col: k, neg: !!m[1], op: m[2], val: m[3] });
  }
  return filters;
}
const matches = (row, f) => {
  let r;
  if (f.op === "eq") r = String(row[f.col]) === f.val;
  else if (f.op === "neq") r = String(row[f.col]) !== f.val;
  else if (f.op === "is") r = f.val === "null" ? row[f.col] == null : String(row[f.col]) === f.val;
  else if (f.op === "gte") r = String(row[f.col]) >= f.val;
  else if (f.op === "in") r = f.val.replace(/[()]/g, "").split(",").includes(String(row[f.col]));
  return f.neg ? !r : r;
};

function embed(table, rows, select) {
  return rows.map((r) => {
    const out = { ...r };
    if (table === "projects" && /categories\(/.test(select))
      out.categories = db.categories.find((c) => c.id === r.category_id) ?? null;
    if (table === "projects" && /project_media\(/.test(select))
      out.project_media = db.project_media.filter((m) => m.project_id === r.id);
    return out;
  });
}

function authedUser(req) {
  const t = (req.headers.authorization ?? "").replace(/^Bearer /, "");
  if (t === "sb_secret_mock") return { id: "service", role: "admin", email: "" }; // service role key
  return sessions.get(t) ?? null;
}
const readBody = (req) =>
  new Promise((res) => {
    let d = "";
    req.on("data", (c) => (d += c));
    req.on("end", () => res(d ? JSON.parse(d) : null));
  });

function send(res, status, body, headers = {}) {
  res.statusCode = status;
  res.setHeader("content-type", "application/json");
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  res.end(body === undefined ? "" : JSON.stringify(body));
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  const path = url.pathname;
  if (process.env.MOCK_LOG) console.log(req.method, path, url.search.slice(0, 100));

  // ---- Auth ----
  if (path === "/auth/v1/token" && req.method === "POST") {
    const { email, password } = (await readBody(req)) ?? {};
    const u = users.find((x) => x.email === email && x.password === password);
    if (!u) return send(res, 400, { code: 400, error_code: "invalid_credentials", msg: "Invalid login credentials" });
    const token = jwt(u);
    sessions.set(token, u);
    return send(res, 200, {
      access_token: token, token_type: "bearer", expires_in: 3600,
      expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: randomUUID(),
      user: { id: u.id, aud: "authenticated", role: "authenticated", email: u.email, app_metadata: {}, user_metadata: {}, created_at: now() },
    });
  }
  if (path === "/auth/v1/user") {
    const u = authedUser(req);
    if (!u) return send(res, 401, { code: 401, error_code: "bad_jwt", msg: "invalid token" });
    return send(res, 200, { id: u.id, aud: "authenticated", role: "authenticated", email: u.email, app_metadata: {}, user_metadata: {}, created_at: now() });
  }
  if (path === "/auth/v1/logout") {
    sessions.delete((req.headers.authorization ?? "").replace(/^Bearer /, ""));
    return send(res, 204);
  }

  // ---- Test helper ----
  if (path === "/__state") return send(res, 200, db);
  if (path === "/__reset") { db = makeDb(); sessions.clear(); return send(res, 200, { ok: true }); }

  // ---- RPC ----
  const rpc = path.match(/^\/rest\/v1\/rpc\/(.+)$/);
  if (rpc) {
    const user = authedUser(req);
    if (user?.role !== "admin") return send(res, 403, { message: "forbidden", code: "42501" });
    const body = await readBody(req);
    if (rpc[1] === "reorder_categories") {
      body.ordered_ids.forEach((id, i) => { const c = db.categories.find((x) => x.id === id); if (c) c.display_order = i + 1; });
      return send(res, 200, null);
    }
    if (rpc[1] === "reorder_project_media") {
      body.ordered_ids.forEach((id, i) => { const m = db.project_media.find((x) => x.id === id && x.project_id === body.target_project_id); if (m) m.display_order = i + 1; });
      return send(res, 200, null);
    }
    return send(res, 404, { message: "no such function" });
  }

  // ---- REST ----
  const rest = path.match(/^\/rest\/v1\/([a-z_]+)$/);
  if (!rest || !(rest[1] in db)) return send(res, 404, { message: "not found" });
  const table = rest[1];
  const user = authedUser(req);
  const isAdmin = user?.role === "admin";
  const select = url.searchParams.get("select") ?? "*";
  const filters = parseFilters(url.searchParams);
  const wantsObject = (req.headers.accept ?? "").includes("vnd.pgrst.object");
  const prefer = req.headers.prefer ?? "";

  // Simplified access rules mirroring the real policies.
  const publicTables = ["categories", "projects", "project_media"];
  const readable = isAdmin || (publicTables.includes(table) && req.method === "GET") ||
    (table === "profiles" && user && req.method === "GET");
  if (!readable || (req.method !== "GET" && !isAdmin))
    return send(res, req.method === "GET" ? 200 : 403, req.method === "GET" ? [] : { message: "permission denied", code: "42501" });

  let rows = db[table];
  if (table === "profiles" && !isAdmin) rows = rows.filter((r) => r.id === user.id);
  if (!isAdmin && table === "projects") rows = rows.filter((r) => r.is_published);
  const visible = () => rows.filter((r) => filters.every((f) => matches(r, f)));

  if (req.method === "GET" || req.method === "HEAD") {
    let out = visible();
    const count = out.length;
    const order = url.searchParams.get("order");
    if (order) {
      const specs = order.split(",").map((s) => s.split("."));
      out = [...out].sort((a, b) => {
        for (const [col, dir] of specs) {
          const x = a[col], y = b[col];
          if (x === y) continue;
          const c = x == null ? -1 : y == null ? 1 : x < y ? -1 : 1;
          return dir === "desc" ? -c : c;
        }
        return 0;
      });
    }
    const limit = url.searchParams.get("limit");
    if (limit) out = out.slice(0, Number(limit));
    out = embed(table, out, select);
    const headers = prefer.includes("count=exact") ? { "content-range": `0-${Math.max(count - 1, 0)}/${count}` } : {};
    if (req.method === "HEAD") return send(res, 200, undefined, headers);
    if (wantsObject) {
      if (out.length !== 1) return send(res, 406, { code: "PGRST116", message: "JSON object requested, multiple (or no) rows returned" });
      return send(res, 200, out[0], headers);
    }
    return send(res, 200, out, headers);
  }

  const body = await readBody(req);
  const fail = (code, message, status = 409) => { send(res, status, { code, message }); return true; };
  const checkRow = (row, ignoreId) => {
    for (const col of uniq[table] ?? [])
      if (db[table].some((r) => r.id !== ignoreId && r[col] === row[col])) return fail("23505", `duplicate ${col}`);
    for (const [col, ref] of Object.entries(fks[table] ?? {}))
      if (row[col] !== undefined && !db[ref].some((r) => r.id === row[col])) return fail("23503", "fk");
    return null;
  };
  const respond = (affected) => {
    const out = embed(table, affected, select);
    if (!prefer.includes("return=representation")) return send(res, 204);
    if (wantsObject) return send(res, out.length === 1 ? 200 : 406, out.length === 1 ? out[0] : { code: "PGRST116", message: "no single row" }, {});
    return send(res, req.method === "POST" ? 201 : 200, out);
  };

  if (req.method === "POST") {
    const items = (Array.isArray(body) ? body : [body]).map((r) => defaults(table, r));
    for (const it of items) { const e = checkRow(it); if (e) return; }
    db[table].push(...items);
    return respond(items);
  }
  if (req.method === "PATCH") {
    const targets = visible();
    for (const t of targets) { const e = checkRow({ ...t, ...body }, t.id); if (e) return; }
    for (const t of targets) { Object.assign(t, body); if (table === "projects") t.updated_at = now(); }
    return respond(targets);
  }
  if (req.method === "DELETE") {
    const targets = visible();
    if (table === "categories" && targets.some((c) => db.projects.some((p) => p.category_id === c.id))) { fail("23503", "restrict"); return; }
    db[table] = db[table].filter((r) => !targets.includes(r));
    if (table === "projects") db.project_media = db.project_media.filter((m) => !targets.some((t) => t.id === m.project_id));
    return respond(targets);
  }
  return send(res, 405, { message: "method not allowed" });
});

server.listen(port, "127.0.0.1", () => console.log(`mock supabase on ${port}`));
