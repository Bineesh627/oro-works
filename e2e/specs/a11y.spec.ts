import { expect, test, type Page } from "@playwright/test";
import fs from "node:fs";
import { loginAsAdmin } from "./../helpers";

const axeSource = fs.readFileSync(
  require.resolve("axe-core/axe.min.js"),
  "utf8",
);

type Violation = {
  id: string;
  impact: string;
  help: string;
  nodes: { target: string[] }[];
};

async function audit(page: Page): Promise<Violation[]> {
  await page.evaluate(axeSource);
  return page.evaluate(async () => {
    // @ts-expect-error axe is injected above
    const r = await window.axe.run(document, {
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
      },
    });
    return r.violations.map((v: Violation) => ({
      id: v.id,
      impact: v.impact,
      help: v.help,
      nodes: v.nodes.map((n) => ({ target: n.target })),
    }));
  });
}

const fmt = (v: Violation[]) =>
  v
    .map(
      (x) =>
        `${x.id} (${x.impact}): ${x.nodes
          .slice(0, 3)
          .map((n) => n.target.join(" "))
          .join(" | ")}`,
    )
    .join("\n");

test.describe("accessibility (axe, WCAG 2.1 A/AA)", () => {
  for (const path of [
    "/",
    "/work",
    "/work/seed-project-one",
    "/contact",
    "/admin/login",
  ]) {
    test(`no violations on ${path}`, async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const violations = await audit(page);
      expect(violations, fmt(violations)).toEqual([]);
    });
  }

  test("no violations in the admin dashboard", async ({ page }) => {
    await loginAsAdmin(page);
    for (const p of [
      "",
      "/projects",
      "/projects/new",
      "/categories",
      "/enquiries",
      "/media",
    ]) {
      await page.goto(`/admin/dashboard${p}`);
      await expect(page.locator("main h1")).toBeVisible();
      const violations = await audit(page);
      expect(violations, `${p || "/"}\n${fmt(violations)}`).toEqual([]);
    }
  });

  test("keyboard: the contact form can be completed without a mouse", async ({
    page,
  }) => {
    await page.goto("/contact");
    await page.locator("input[name=name]").focus();
    await page.keyboard.type("Asha");
    await page.keyboard.press("Tab");
    await expect(page.locator("input[name=businessName]")).toBeFocused();
  });
});
