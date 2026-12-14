import { describe, expect, it } from "vitest";
import {
  altTextSchema,
  isUploadThingUrl,
  uploadedFileSchema,
} from "@/lib/validations/media";

const KEY = "abcDEF123456_file.webp";
const good = `https://myapp.ufs.sh/f/${KEY}`;

describe("isUploadThingUrl", () => {
  it("accepts a ufs.sh file URL whose path carries the key", () => {
    expect(isUploadThingUrl(good, KEY)).toBe(true);
  });
  it("accepts the legacy utfs.io host", () => {
    expect(isUploadThingUrl(`https://utfs.io/f/${KEY}`, KEY)).toBe(true);
  });
  it("rejects other hosts, http, and look-alike domains", () => {
    expect(isUploadThingUrl(`https://evil.example/f/${KEY}`, KEY)).toBe(false);
    expect(isUploadThingUrl(`http://myapp.ufs.sh/f/${KEY}`, KEY)).toBe(false);
    expect(isUploadThingUrl(`https://ufs.sh.evil.example/f/${KEY}`, KEY)).toBe(
      false,
    );
    expect(isUploadThingUrl(`https://notufs.sh/f/${KEY}`, KEY)).toBe(false);
  });
  it("rejects a key that does not match the URL path", () => {
    expect(isUploadThingUrl(good, "someOtherKey123")).toBe(false);
  });
  it("rejects extra path segments, queries do not change the key check", () => {
    expect(isUploadThingUrl(`https://myapp.ufs.sh/f/${KEY}/x`, KEY)).toBe(
      false,
    );
    expect(isUploadThingUrl(`https://myapp.ufs.sh/other/${KEY}`, KEY)).toBe(
      false,
    );
  });
  it("pins the host to our own app when an expected host is given", () => {
    expect(isUploadThingUrl(good, KEY, "myapp.ufs.sh")).toBe(true);
    expect(
      isUploadThingUrl(`https://otherapp.ufs.sh/f/${KEY}`, KEY, "myapp.ufs.sh"),
    ).toBe(false);
  });
  it("rejects garbage", () => {
    expect(isUploadThingUrl("not a url", KEY)).toBe(false);
    expect(isUploadThingUrl("javascript:alert(1)", KEY)).toBe(false);
  });
});

describe("uploadedFileSchema", () => {
  it("parses a valid file", () => {
    expect(uploadedFileSchema().parse({ url: good, key: KEY })).toEqual({
      url: good,
      key: KEY,
    });
  });
  it("rejects keys with unsafe characters", () => {
    expect(
      uploadedFileSchema().safeParse({ url: good, key: "../etc/passwd" })
        .success,
    ).toBe(false);
  });
  it("rejects a foreign app host when pinned", () => {
    const r = uploadedFileSchema("mine.ufs.sh").safeParse({
      url: good,
      key: KEY,
    });
    expect(r.success).toBe(false);
  });
});

describe("altTextSchema", () => {
  it("trims and limits length", () => {
    expect(altTextSchema.parse("  hello  ")).toBe("hello");
    expect(altTextSchema.safeParse("x".repeat(301)).success).toBe(false);
  });
});
