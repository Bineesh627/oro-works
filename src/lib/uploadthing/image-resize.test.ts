import { describe, expect, it } from "vitest";
import { fitWithin, MAX_DIMENSION } from "@/lib/uploadthing/image-resize";

describe("fitWithin", () => {
  it("leaves small images alone", () => {
    expect(fitWithin(800, 600)).toEqual({
      width: 800,
      height: 600,
      scaled: false,
    });
  });
  it("scales the long edge down to the limit, keeping aspect ratio", () => {
    expect(fitWithin(4800, 3200)).toEqual({
      width: MAX_DIMENSION,
      height: 1600,
      scaled: true,
    });
    expect(fitWithin(3000, 6000)).toEqual({
      width: 1200,
      height: MAX_DIMENSION,
      scaled: true,
    });
  });
  it("never returns a zero dimension", () => {
    expect(fitWithin(100000, 10).height).toBeGreaterThanOrEqual(1);
  });
});
