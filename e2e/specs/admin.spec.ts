import { expect, test, type Page } from "@playwright/test";
import { loginAsAdmin, mockState, pageAlert } from "./../helpers";

// Branded confirmation dialog (replaces window.confirm).
async function confirmDialog(page: Page) {
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
  await dialog.getByRole("button", { name: "Delete" }).click();
  await expect(dialog).toBeHidden();
}

const row = (page: Page, text: string) =>
  page.locator("main li", { hasText: text }).first();

test.describe.configure({ mode: "serial" });

test.describe("admin dashboard", () => {
  test("signs in as admin, shows real stats and is noindex", async ({
    page,
  }) => {
    await page.goto("/admin/login");
    await page.fill("#email", "admin@oro.test");
    await page.fill("#password", "wrong");
    await page.click("button[type=submit]");
    await expect(pageAlert(page)).toContainText("Invalid email or password");

    await loginAsAdmin(page);
    await expect(
      page.locator("dt", { hasText: "Categories" }).locator("+ dd"),
    ).toHaveText("3");
    await expect(
      page.locator("dt", { hasText: "Published" }).locator("+ dd"),
    ).toHaveText("2");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /noindex/,
    );
  });

  test("manages categories", async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto("/admin/dashboard/categories");
    await page.fill("#name-new", "Brand Design");
    await page.getByRole("button", { name: "Add category" }).click();
    await expect(page.getByText("/brand-design")).toBeVisible();

    await page.fill("#name-new", "Brand Design 2");
    await page.fill("#slug-new", "brand-design");
    await page.getByRole("button", { name: "Add category" }).click();
    await expect(pageAlert(page)).toContainText("already exists");

    await page.reload();
    await row(page, "Brand Design")
      .getByRole("button", { name: "Move Brand Design up" })
      .click();
    await expect
      .poll(async () => {
        const cats = (await mockState()).categories as {
          slug: string;
          display_order: number;
        }[];
        const order = [...cats]
          .sort((a, b) => a.display_order - b.display_order)
          .map((c) => c.slug);
        return order.indexOf("brand-design") < order.indexOf("empty-category");
      })
      .toBe(true);

    await row(page, "Brand Design")
      .getByRole("button", { name: "Delete" })
      .click();
    await confirmDialog(page);
    await expect
      .poll(async () =>
        (await mockState()).categories.some((c) => c.slug === "brand-design"),
      )
      .toBe(false);

    await expect(
      row(page, "Website Development").getByRole("button", { name: "Delete" }),
    ).toBeDisabled();
  });

  test("creates, edits, publishes and deletes a project; the public site follows", async ({
    page,
    request,
  }) => {
    await loginAsAdmin(page);
    await page.goto("/admin/dashboard/projects/new");
    await page.fill("#title", "E2E Project & Co");
    await page.selectOption("#categoryId", { label: "Website Development" });
    await page.fill("#shortDescription", "A project made in the e2e test.");
    await page.fill("#deliverables", "Logo\nWebsite\nLogo");
    await page.fill("#technologies", "Next.js, Supabase");
    await page.getByRole("button", { name: "Create project" }).click();
    await page.waitForURL(/\/projects\/[0-9a-f-]{36}$/);

    const project = (await mockState()).projects.find(
      (p) => p.title === "E2E Project & Co",
    )!;
    expect(project).toMatchObject({
      slug: "e2e-project-and-co",
      is_published: false,
      deliverables: ["Logo", "Website"],
      technologies: ["Next.js", "Supabase"],
    });
    await expect(
      page.getByRole("heading", { name: "Cover image" }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: "Gallery" })).toBeVisible();

    // duplicate slug
    await page.goto("/admin/dashboard/projects/new");
    await page.fill("#title", "E2E Project & Co");
    await page.selectOption("#categoryId", { label: "Content" });
    await page.getByRole("button", { name: "Create project" }).click();
    await expect(pageAlert(page)).toContainText("slug");

    // edit + validation
    await page.goto(`/admin/dashboard/projects/${project.id}`);
    await page.fill("#shortDescription", "Edited description.");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByRole("status")).toContainText("Saved");
    await page.fill("#title", "");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(pageAlert(page)).toContainText(/title/i);

    // draft is not public
    await page.goto("/work");
    await expect(page.getByText("E2E Project")).toHaveCount(0);

    // publish
    await page.goto("/admin/dashboard/projects");
    await row(page, "E2E Project")
      .getByRole("button", { name: "Publish" })
      .click();
    await expect(row(page, "E2E Project")).toContainText("Published");
    await page.goto("/work");
    await expect(page.getByText("E2E Project").first()).toBeVisible();
    // First request for a brand new slug can be stale (documented); the retry is authoritative.
    await expect(async () => {
      await page.goto("/work/e2e-project-and-co");
      await expect(
        page.getByRole("heading", { level: 1, name: /E2E Project/ }),
      ).toBeVisible({ timeout: 2000 });
    }).toPass({ timeout: 15_000 });
    expect(await (await request.get("/sitemap.xml")).text()).toContain(
      "/work/e2e-project-and-co",
    );

    // unpublish
    await page.goto("/admin/dashboard/projects");
    await row(page, "E2E Project")
      .getByRole("button", { name: "Unpublish" })
      .click();
    await expect(row(page, "E2E Project")).toContainText("Draft");
    await page.goto("/work");
    await expect(page.getByText("E2E Project")).toHaveCount(0);

    // delete
    await page.goto("/admin/dashboard/projects");
    await row(page, "E2E Project")
      .getByRole("button", { name: "Delete" })
      .click();
    await confirmDialog(page);
    await expect
      .poll(async () =>
        (await mockState()).projects.some((p) =>
          p.title.startsWith("E2E Project"),
        ),
      )
      .toBe(false);
  });

  test("confirmation dialog can be cancelled with Escape and the Cancel button", async ({
    page,
  }) => {
    await loginAsAdmin(page);
    await page.goto("/admin/dashboard/enquiries");
    const before = (await mockState()).enquiries.length;
    await page.getByRole("button", { name: "Delete" }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
    await page.getByRole("button", { name: "Delete" }).first().click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Cancel" })
      .click();
    await expect(page.getByRole("dialog")).toBeHidden();
    expect((await mockState()).enquiries.length).toBe(before);
  });

  test("media page offers the unused-file scanner", async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto("/admin/dashboard/media");
    await expect(page.getByText("No gallery images yet")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Scan storage" }),
    ).toBeVisible();
  });

  test("updates and deletes enquiries", async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto("/admin/dashboard/enquiries");
    await page.locator("select[id^=status-]").first().selectOption("contacted");
    await expect
      .poll(async () => (await mockState()).enquiries[0].status)
      .toBe("contacted");
    const before = (await mockState()).enquiries.length;
    await page.getByRole("button", { name: "Delete" }).first().click();
    await confirmDialog(page);
    await expect
      .poll(async () => (await mockState()).enquiries.length)
      .toBe(before - 1);
  });

  test("admin screens fit a phone", async ({ page }) => {
    await loginAsAdmin(page);
    await page.setViewportSize({ width: 390, height: 800 });
    for (const p of [
      "",
      "/projects",
      "/categories",
      "/enquiries",
      "/media",
      "/projects/new",
    ]) {
      await page.goto(`/admin/dashboard${p}`);
      await expect(page.locator("main h1")).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, p || "/").toBeLessThanOrEqual(0);
    }
  });

  test("sign out protects the dashboard again", async ({ page }) => {
    await loginAsAdmin(page);
    await page.getByRole("button", { name: "Sign out" }).first().click();
    await page.waitForURL("**/admin/login");
    await page.goto("/admin/dashboard");
    await expect(page).toHaveURL(/\/admin\/login$/);
  });
});
