import { describe, expect, it } from "vitest";
import { contactSchema } from "@/lib/validations/contact";

const valid = {
  name: "Asha Nair",
  businessName: "Asha Foods",
  email: " Asha@Example.com ",
  phone: "+91 98765 43210",
  service: "Website Development",
  budgetRange: "",
  message: "I need a website for my bakery.",
};

describe("contactSchema", () => {
  it("accepts a valid enquiry and normalises it", () => {
    const r = contactSchema.parse(valid);
    expect(r.email).toBe("asha@example.com");
    expect(r.budgetRange).toBeNull();
  });
  it.each([
    ["email", { email: "nope" }],
    ["phone", { phone: "abc" }],
    ["phone", { phone: "12" }],
    ["service", { service: "Hacking" }],
    ["message", { message: "short" }],
    ["name", { name: "   " }],
    ["budgetRange", { budgetRange: "a million" }],
    ["message", { message: "x".repeat(4001) }],
    ["name", { name: "bad\u0000name" }],
  ])("rejects invalid %s", (field, patch) => {
    const r = contactSchema.safeParse({ ...valid, ...patch });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0].path[0]).toBe(field);
  });
  it("accepts an INR budget option", () => {
    expect(
      contactSchema.parse({ ...valid, budgetRange: "Under ₹25,000" })
        .budgetRange,
    ).toBe("Under ₹25,000");
  });
});
