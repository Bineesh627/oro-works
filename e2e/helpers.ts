import { expect, type Page } from "@playwright/test";

export const ADMIN = { email: "admin@oro.test", password: "admin-pass-1" };
export const USER = { email: "user@oro.test", password: "user-pass-1" };

type MockState = {
  categories: Record<string, unknown>[];
  projects: Record<string, any>[]; // eslint-disable-line @typescript-eslint/no-explicit-any
  project_media: Record<string, unknown>[];
  enquiries: Record<string, any>[]; // eslint-disable-line @typescript-eslint/no-explicit-any
};

export async function mockState(): Promise<MockState> {
  return (await fetch("http://127.0.0.1:54321/__state")).json();
}

export async function login(page: Page, email: string, password: string) {
  await page.goto("/admin/login");
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.click("button[type=submit]");
}

export async function loginAsAdmin(page: Page) {
  await login(page, ADMIN.email, ADMIN.password);
  await page.waitForURL("**/admin/dashboard");
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
}

// The Next.js route announcer also has role=alert; scope to page content.
export const pageAlert = (page: Page) => page.locator("main [role=alert]");
