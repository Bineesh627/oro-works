import { expect, test } from "@playwright/test";
import { mockState } from "./../helpers";

const VALID = {
  name: "Asha Nair",
  businessName: "Asha Foods",
  email: "asha.e2e@example.com",
  phone: "98765 43210",
  service: "Branding & Design",
  budgetRange: "",
  message: "I would like help with branding.",
  website: "",
};

test.describe("contact form", () => {
  test("validates in the browser without sending a request", async ({
    page,
  }) => {
    let sent = 0;
    page.on("request", (r) => r.url().includes("/api/contact") && sent++);
    await page.goto("/contact");
    await expect(page.locator("h1")).toHaveCount(1);
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.locator("[aria-invalid=true]")).toHaveCount(6);
    await expect(page.locator("input[name=name]")).toBeFocused();
    await expect(page.locator("input[name=name]")).toHaveAttribute(
      "aria-describedby",
      /.+/,
    );
    expect(sent).toBe(0);
  });

  test("hides the honeypot from people and assistive technology", async ({
    page,
  }) => {
    await page.goto("/contact");
    const hp = page.locator("input[name=website]");
    await expect(hp).toHaveAttribute("tabindex", "-1");
    expect(
      await hp.evaluate((e) => e.closest("[aria-hidden=true]") !== null),
    ).toBe(true);
  });

  test("submits a valid enquiry and stores it", async ({ page }) => {
    await page.goto("/contact");
    await page.fill("input[name=name]", VALID.name);
    await page.fill("input[name=businessName]", VALID.businessName);
    await page.fill("input[name=email]", "bad");
    await page.fill("input[name=phone]", VALID.phone);
    await page.selectOption("select[name=service]", VALID.service);
    await page.selectOption("select[name=budgetRange]", "Under ₹25,000");
    await page.fill("textarea[name=message]", VALID.message);
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.getByText("Enter a valid email address.")).toBeVisible();

    await page.fill("input[name=email]", VALID.email);
    await page.waitForTimeout(3200); // humans take longer than the 3 s anti-bot minimum
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.getByRole("status")).toContainText("Thank you");

    const rows = (await mockState()).enquiries.filter(
      (e) => e.email === VALID.email,
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      status: "new",
      budget_range: "Under ₹25,000",
      business_name: "Asha Foods",
    });
    expect(rows[0]).not.toHaveProperty("website");
  });

  test.describe("API protections", () => {
    const post = (
      request: import("@playwright/test").APIRequestContext,
      body: unknown,
      ip: string,
      headers: Record<string, string> = {},
    ) =>
      request.post("/api/contact", {
        data: JSON.stringify(body),
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": ip,
          ...headers,
        },
      });

    test("drops honeypot and too-fast posts silently", async ({ request }) => {
      const before = (await mockState()).enquiries.length;
      expect(
        (
          await post(
            request,
            { ...VALID, email: "bot@example.com", website: "http://spam" },
            "9.9.9.1",
          )
        ).status(),
      ).toBe(200);
      expect(
        (
          await post(
            request,
            { ...VALID, email: "fast@example.com", startedAt: Date.now() },
            "9.9.9.2",
          )
        ).status(),
      ).toBe(200);
      expect((await mockState()).enquiries.length).toBe(before);
    });

    test("rejects cross-origin, invalid, non-JSON and oversized requests", async ({
      request,
    }) => {
      expect(
        (
          await post(request, VALID, "9.9.9.3", {
            origin: "https://evil.example",
          })
        ).status(),
      ).toBe(403);
      const invalid = await post(
        request,
        { ...VALID, message: "x" },
        "9.9.9.4",
      );
      expect(invalid.status()).toBe(422);
      expect((await invalid.json()).fields).toHaveProperty("message");
      expect(
        (
          await request.post("/api/contact", {
            data: "x=1",
            headers: {
              "content-type": "text/plain",
              "x-forwarded-for": "9.9.9.6",
            },
          })
        ).status(),
      ).toBe(415);
      expect(
        (
          await post(
            request,
            { ...VALID, message: "x".repeat(20000) },
            "9.9.9.7",
          )
        ).status(),
      ).toBe(413);
      expect((await request.get("/api/contact")).status()).toBe(405);
    });

    test("rate limits per IP and per email", async ({ request }) => {
      const perIp: number[] = [];
      for (let i = 0; i < 7; i++)
        perIp.push(
          (
            await post(
              request,
              { ...VALID, email: `rl${i}@example.com` },
              "9.9.9.5",
            )
          ).status(),
        );
      expect(perIp).toEqual([201, 201, 201, 201, 201, 429, 429]);

      const perEmail: number[] = [];
      for (let i = 0; i < 5; i++)
        perEmail.push(
          (
            await post(
              request,
              { ...VALID, email: "same@example.com" },
              `9.9.8.${i}`,
            )
          ).status(),
        );
      expect(perEmail).toEqual([201, 201, 201, 429, 429]);
    });
  });
});
