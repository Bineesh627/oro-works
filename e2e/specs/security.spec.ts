import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { login, USER } from "./../helpers";

test.describe("security", () => {
  test("admin routes require authentication", async ({ page }) => {
    for (const p of [
      "/admin/dashboard",
      "/admin/dashboard/projects",
      "/admin/dashboard/projects/new",
      "/admin/dashboard/enquiries",
    ]) {
      await page.goto(p);
      await expect(page).toHaveURL(/\/admin\/login$/);
    }
  });

  test("a signed-in non-admin cannot enter", async ({ page }) => {
    await login(page, USER.email, USER.password);
    await expect(page.locator("main [role=alert]")).toContainText(
      "Invalid email or password",
    );
    await page.goto("/admin/dashboard");
    await expect(page).toHaveURL(/\/admin\/login$/);
  });

  test("the upload endpoint refuses unauthenticated requests", async ({
    request,
  }) => {
    const res = await request.post(
      "/api/uploadthing?actionType=upload&slug=projectCover",
      {
        data: [{ name: "a.png", size: 10, type: "image/png" }],
      },
    );
    expect([401, 403, 503]).toContain(res.status());
  });

  test("security headers are present", async ({ request }) => {
    const res = await request.get("/");
    const h = res.headers();
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["referrer-policy"]).toBeTruthy();
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["permissions-policy"]).toBeTruthy();
    expect(h["x-powered-by"]).toBeUndefined();
  });

  test("admin pages are noindex and robots blocks them", async ({
    page,
    request,
  }) => {
    await page.goto("/admin/login");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /noindex/,
    );
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain("Disallow: /admin");
  });

  test("the secret key never reaches client bundles", async () => {
    const dir = path.join(process.cwd(), ".next", "static");
    const hits: string[] = [];
    const walk = (d: string) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const f = path.join(d, e.name);
        if (e.isDirectory()) walk(f);
        else if (
          /\.(js|css|html|json|map)$/.test(e.name) &&
          fs.readFileSync(f, "utf8").includes("sb_secret_mock")
        )
          hits.push(f);
      }
    };
    walk(dir);
    expect(hits).toEqual([]);
  });
});
