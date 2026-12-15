import { describe, expect, it } from "vitest";
import { slugify } from "@/lib/utils/slugify";
import { projectInputSchema, splitList } from "@/lib/validations/project";
import { categoryInputSchema } from "@/lib/validations/category";

describe("slugify", () => {
  it("normalises text", () => {
    expect(slugify("Café & Co. — Brand Identity!")).toBe(
      "cafe-and-co-brand-identity",
    );
    expect(slugify("  --Hello  World-- ")).toBe("hello-world");
    expect(slugify("日本語")).toBe("");
  });
  it("respects the max length without trailing hyphen", () => {
    expect(slugify("aaaa bbbb", 5)).toBe("aaaa");
  });
});

describe("splitList", () => {
  it("trims, drops blanks and case-insensitive duplicates", () => {
    expect(splitList("A, b,, a ,C", /[\n,]/)).toEqual(["A", "b", "C"]);
  });
});

describe("input schemas", () => {
  const base = {
    title: "T",
    categoryId: "11111111-1111-4111-8111-111111111111",
  };
  it("rejects a bad slug and accepts a generated one", () => {
    expect(
      projectInputSchema.safeParse({ ...base, slug: "Bad Slug" }).success,
    ).toBe(false);
    expect(projectInputSchema.parse(base).slug).toBe("t");
  });
  it("rejects a title that cannot produce a slug", () => {
    expect(
      projectInputSchema.safeParse({ ...base, title: "日本語" }).success,
    ).toBe(false);
  });
  it("category defaults slug from name", () => {
    expect(categoryInputSchema.parse({ name: "Web Design" })).toEqual({
      name: "Web Design",
      slug: "web-design",
      description: null,
    });
  });
});
