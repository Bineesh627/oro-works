import { expect, test } from "@playwright/test";

test.describe("public site", () => {
  test("home shows the hero, featured work and a contact call to action", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(
      page.getByRole("link", { name: /Seed Project One/ }).first(),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Start a Project" }),
    ).toHaveAttribute("href", "/contact");
  });

  test("the hero does not leak WebGL contexts", async ({ page }) => {
    const warnings: string[] = [];
    page.on(
      "console",
      (m) =>
        /WebGL contexts|Context Lost/i.test(m.text()) &&
        warnings.push(m.text()),
    );
    await page.goto("/");
    for (let i = 0; i < 12; i++) {
      await page.setViewportSize({ width: i % 2 ? 1280 : 390, height: 800 });
      await page.mouse.wheel(0, i % 2 ? -2000 : 2000);
    }
    await page.goto("/work");
    await page.goto("/");
    expect(warnings).toEqual([]);
  });

  test("work page lists published projects only and filters by category", async ({
    page,
  }) => {
    await page.goto("/work");
    await expect(page.locator("h1")).toHaveCount(1);
    const cards = page.locator("main a[href^='/work/']:visible");
    await expect(cards).toHaveCount(2);
    await expect(page.getByText("Seed Draft")).toHaveCount(0);

    await page.getByRole("button", { name: /^Content$/ }).click();
    await expect(page).toHaveURL(/category=content/);
    await expect(cards).toHaveCount(1);
    await expect(cards.first()).toContainText("Seed Project Two");

    // The filter survives opening a project and coming back.
    await cards.first().click();
    await expect(
      page.getByRole("heading", { level: 1, name: "Seed Project Two" }),
    ).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/category=content/);
    await expect(cards).toHaveCount(1);

    // Unknown categories fall back to all projects.
    await page.goto("/work?category=nope");
    await expect(cards).toHaveCount(2);
  });

  test("project page renders its content and navigates back", async ({
    page,
  }) => {
    await page.goto("/work/seed-project-one");
    await expect(
      page.getByRole("heading", { level: 1, name: "Seed Project One" }),
    ).toBeVisible();
    await expect(page.getByText("Overview text.")).toBeVisible();
    await page.getByRole("link", { name: /All projects/ }).click();
    await expect(page).toHaveURL(/\/work$/);
  });

  test("draft and unknown projects are not publicly reachable", async ({
    page,
  }) => {
    for (const slug of ["seed-draft", "does-not-exist"]) {
      await page.goto(`/work/${slug}`);
      await expect(
        page.getByText("This page could not be found"),
      ).toBeVisible();
      await expect(page.getByText("Seed Draft")).toHaveCount(0);
    }
  });

  test("navigation reaches the main pages", async ({ page }) => {
    await page.goto("/");
    await page
      .getByRole("navigation")
      .getByRole("link", { name: "Work", exact: true })
      .first()
      .click();
    await expect(page).toHaveURL(/\/work$/);
    await page
      .getByRole("navigation")
      .getByRole("link", { name: "Contact", exact: true })
      .first()
      .click();
    await expect(page).toHaveURL(/\/contact$/);
  });

  test("sitemap contains published projects and no drafts or admin", async ({
    request,
  }) => {
    const xml = await (await request.get("/sitemap.xml")).text();
    expect(xml).toContain("/work/seed-project-one");
    expect(xml).not.toContain("seed-draft");
    expect(xml).not.toContain("/admin");
  });

  for (const width of [320, 390, 768, 1280]) {
    test(`no horizontal overflow at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const path of ["/", "/work", "/work/seed-project-one", "/contact"]) {
        await page.goto(path);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflow, `${path} at ${width}px`).toBeLessThanOrEqual(0);
      }
    });
  }

  test("respects reduced motion without breaking the page", async ({
    browser,
  }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.locator("h1")).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Seed Project One/ }).first(),
    ).toBeVisible();
    await context.close();
  });
});

test.describe("mobile menu", () => {
  test.use({ viewport: { width: 390, height: 800 } });

  test("opens full screen, lists every link, navigates and closes", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();
    const menu = page.locator("#mobile-menu");
    await expect(menu).toBeVisible();
    for (const name of ["Home", "Work", "About", "Contact"]) {
      await expect(menu.getByRole("link", { name, exact: true })).toBeVisible();
    }
    // The panel must fill the screen below the header, not collapse into it.
    const box = await menu.boundingBox();
    expect(box!.height).toBeGreaterThan(800 - 64 - 2);

    await menu.getByRole("link", { name: "Contact", exact: true }).click();
    await expect(page).toHaveURL(/\/contact$/);
    await expect(menu).toHaveCount(0);

    await page.getByRole("button", { name: "Open menu" }).click();
    await page.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);
  });
});
