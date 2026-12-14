import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const dir = fileURLToPath(new URL("../migrations", import.meta.url));
const db = new PGlite();

// ---- Minimal Supabase emulation -------------------------------------------
await db.exec(`
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  grant usage on schema public, auth to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated, service_role;
  -- Supabase grants everything on new public tables by default; our
  -- migrations must tighten this themselves.
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
`);

for (const f of readdirSync(dir)
  .filter((f) => f.endsWith(".sql"))
  .sort()) {
  await db.exec(readFileSync(`${dir}/${f}`, "utf8"));
  console.log("applied", f);
}
// Re-running the seed must be idempotent.
await db.exec(readFileSync(`${dir}/20260101000003_rpc_and_seed.sql`, "utf8"));

const ADMIN = "00000000-0000-0000-0000-00000000000a";
const USER = "00000000-0000-0000-0000-00000000000b";
await db.exec(`
  insert into auth.users values ('${ADMIN}','admin@example.test'),('${USER}','user@example.test');
  insert into public.profiles (id,email,role) values ('${ADMIN}','admin@example.test','admin'),('${USER}','user@example.test','user');
`);
const cat = (
  await db.query(
    "select id from public.categories where slug='website-development'",
  )
).rows[0].id;
const cat2 = (
  await db.query("select id from public.categories where slug='content'")
).rows[0].id;
await db.exec(`
  insert into public.projects (id,category_id,title,slug,is_published) values
   ('10000000-0000-0000-0000-000000000001','${cat}','Pub','pub',true),
   ('10000000-0000-0000-0000-000000000002','${cat}','Draft','draft',false);
  insert into public.project_media (id,project_id,file_url,file_key) values
   ('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','u1','k1'),
   ('20000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000001','u2','k2'),
   ('20000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000002','u3','k3');
  insert into public.enquiries (name,business_name,email,phone,service,message) values ('n','b','e@x.test','12345','s','m');
`);

// ---- Test helpers -----------------------------------------------------------
let pass = 0,
  fail = 0;
async function as(role, sub, fn) {
  await db.exec(
    `set role ${role}; select set_config('request.jwt.claim.sub','${sub ?? ""}',false);`,
  );
  try {
    return await fn();
  } finally {
    await db.exec(
      `reset role; select set_config('request.jwt.claim.sub','',false);`,
    );
  }
}
const q = (s) => db.query(s);
function ok(name, cond, info = "") {
  if (cond) pass++;
  else fail++;
  console.log((cond ? "PASS " : "FAIL ") + name + (cond ? "" : "  " + info));
}
async function denied(name, fn, match) {
  try {
    await fn();
    ok(name, false, "expected an error");
  } catch (e) {
    ok(name, match ? new RegExp(match, "i").test(e.message) : true, e.message);
  }
}
// In a transaction-less session a failed statement is just an error; no abort state to clear.

// ---- anon ---------------------------------------------------------------------
await as("anon", null, async () => {
  ok(
    "anon sees 5 categories",
    (await q("select * from public.categories")).rows.length === 5,
  );
  const p = (await q("select slug from public.projects")).rows.map(
    (r) => r.slug,
  );
  ok(
    "anon sees only published projects",
    p.length === 1 && p[0] === "pub",
    JSON.stringify(p),
  );
  const m = (
    await q("select file_key from public.project_media order by file_key")
  ).rows.map((r) => r.file_key);
  ok(
    "anon sees media of published projects only",
    m.join() === "k1,k2",
    m.join(),
  );
  await denied(
    "anon cannot read enquiries",
    () => q("select * from public.enquiries"),
    "permission denied",
  );
  await denied(
    "anon cannot insert enquiries",
    () =>
      q(
        "insert into public.enquiries (name,business_name,email,phone,service,message) values ('a','b','c@d.e','12345','s','m')",
      ),
    "permission denied",
  );
  await denied(
    "anon cannot read profiles",
    () => q("select * from public.profiles"),
    "permission denied",
  );
  await denied(
    "anon cannot insert project",
    () =>
      q(
        `insert into public.projects (category_id,title,slug) values ('${cat}','x','x')`,
      ),
    "permission denied",
  );
  await denied(
    "anon cannot delete category",
    () => q("delete from public.categories"),
    "permission denied",
  );
  await denied(
    "anon cannot call reorder_categories",
    () => q("select public.reorder_categories('{}')"),
    "permission denied",
  );
});

// ---- authenticated, non-admin ---------------------------------------------------
await as("authenticated", USER, async () => {
  const p = (await q("select slug from public.projects")).rows;
  ok("non-admin cannot see drafts", p.length === 1 && p[0].slug === "pub");
  await denied(
    "non-admin cannot insert project (RLS)",
    () =>
      q(
        `insert into public.projects (category_id,title,slug) values ('${cat}','x','x2')`,
      ),
    "row-level security",
  );
  const u = await q(
    "update public.projects set title='hacked' where slug='pub' returning id",
  );
  ok("non-admin update touches 0 rows", u.rows.length === 0);
  const d = await q(
    "delete from public.projects where slug='pub' returning id",
  );
  ok("non-admin delete touches 0 rows", d.rows.length === 0);
  ok(
    "non-admin reads 0 enquiries",
    (await q("select * from public.enquiries")).rows.length === 0,
  );
  const prof = (await q("select email from public.profiles")).rows;
  ok(
    "user reads only own profile",
    prof.length === 1 && prof[0].email === "user@example.test",
  );
  await denied(
    "user cannot escalate role",
    () => q(`update public.profiles set role='admin' where id='${USER}'`),
    "permission denied",
  );
  await denied(
    "user cannot insert admin profile",
    () =>
      q(
        `insert into public.profiles (id,email,role) values ('${USER}','x','admin')`,
      ),
    "permission denied",
  );
  await denied(
    "non-admin reorder_categories rejected",
    () => q("select public.reorder_categories('{}')"),
    "not authorized",
  );
});

// ---- admin --------------------------------------------------------------------------
await as("authenticated", ADMIN, async () => {
  ok(
    "admin sees drafts",
    (await q("select * from public.projects")).rows.length === 2,
  );
  ok(
    "admin sees all media",
    (await q("select * from public.project_media")).rows.length === 3,
  );
  const ins = await q(
    `insert into public.projects (category_id,title,slug) values ('${cat2}','New','new-one') returning id`,
  );
  ok("admin can insert project", ins.rows.length === 1);
  const up = await q(
    "update public.projects set is_published=true where slug='new-one' returning is_published",
  );
  ok("admin can publish", up.rows[0].is_published === true);
  await denied(
    "admin cannot delete category with projects (RESTRICT)",
    () => q(`delete from public.categories where id='${cat2}'`),
    "foreign key|violates",
  );
  ok(
    "admin reads enquiries",
    (await q("select * from public.enquiries")).rows.length === 1,
  );
  const st = await q(
    "update public.enquiries set status='contacted' returning status",
  );
  ok("admin updates enquiry status", st.rows[0].status === "contacted");
  await denied(
    "enquiry invalid status rejected",
    () => q("update public.enquiries set status='bogus'"),
    "check constraint",
  );
  await denied(
    "admin has no direct enquiry insert grant",
    () =>
      q(
        "insert into public.enquiries (name,business_name,email,phone,service,message) values ('a','b','c@d.e','12345','s','m')",
      ),
    "permission denied",
  );

  // reorder
  const ids = (
    await q("select id from public.categories order by display_order")
  ).rows
    .map((r) => r.id)
    .reverse();
  await q(
    `select public.reorder_categories(array[${ids.map((i) => `'${i}'::uuid`).join(",")}])`,
  );
  const after = (
    await q("select id from public.categories order by display_order")
  ).rows.map((r) => r.id);
  ok("reorder_categories reverses order", after.join() === ids.join());
  await q(
    `select public.reorder_project_media('10000000-0000-0000-0000-000000000001', array['20000000-0000-0000-0000-000000000002'::uuid,'20000000-0000-0000-0000-000000000001'::uuid])`,
  );
  const mo = (
    await q(
      "select file_key from public.project_media where project_id='10000000-0000-0000-0000-000000000001' order by display_order",
    )
  ).rows.map((r) => r.file_key);
  ok("reorder_project_media applies order", mo.join() === "k2,k1", mo.join());

  // constraints
  await denied(
    "bad slug rejected",
    () =>
      q(
        `insert into public.projects (category_id,title,slug) values ('${cat}','x','Bad Slug')`,
      ),
    "check constraint",
  );
  await denied(
    "duplicate slug rejected",
    () =>
      q(
        `insert into public.projects (category_id,title,slug) values ('${cat}','x','pub')`,
      ),
    "duplicate key|unique",
  );
  await denied(
    "cover url without key rejected",
    () =>
      q(
        `insert into public.projects (category_id,title,slug,cover_image_url) values ('${cat}','x','cov','http://x')`,
      ),
    "check constraint",
  );
  await denied(
    "deliverables must be an array",
    () =>
      q(
        `insert into public.projects (category_id,title,slug,deliverables) values ('${cat}','x','arr','{"a":1}')`,
      ),
    "check constraint",
  );
  await denied(
    "project requires category",
    () => q("insert into public.projects (title,slug) values ('x','nocat')"),
    "null value|not-null",
  );

  // updated_at + cascade
  const before = (
    await q("select updated_at from public.projects where slug='pub'")
  ).rows[0].updated_at;
  await new Promise((r) => setTimeout(r, 15));
  await q("update public.projects set title='Pub2' where slug='pub'");
  const afterTs = (
    await q("select updated_at from public.projects where slug='pub'")
  ).rows[0].updated_at;
  ok("updated_at trigger fires", afterTs > before);
  await q("delete from public.projects where slug='draft'");
  const left = (await q("select file_key from public.project_media")).rows
    .map((r) => r.file_key)
    .sort()
    .join();
  ok("deleting project cascades to its media", left === "k1,k2", left);
});

// seed idempotent
ok(
  "seed idempotent (5 categories after rerun)",
  (await q("select count(*)::int c from public.categories")).rows[0].c === 5,
);
// RLS enabled everywhere
const rls = (
  await q(
    "select relname, relrowsecurity from pg_class where relnamespace='public'::regnamespace and relkind='r'",
  )
).rows;
ok(
  "RLS enabled on all 5 tables",
  rls.length === 5 && rls.every((r) => r.relrowsecurity),
  JSON.stringify(rls),
);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
