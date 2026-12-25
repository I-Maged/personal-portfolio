// @vitest-environment node
import { describe, expect, it } from "vitest";
import Image, { alt, contentType, size } from "@/app/opengraph-image";
import { ROLE_TITLE, SITE_NAME, SITE_OG_SENTENCE } from "@/lib/site";

describe("Open Graph image", () => {
  it("exports the social metadata for the 1200x630 card", () => {
    expect(size).toEqual({ width: 1200, height: 630 });
    expect(contentType).toBe("image/png");
    expect(alt).toBe(`${SITE_NAME}, ${ROLE_TITLE}. ${SITE_OG_SENTENCE}`);
    expect(alt).toContain("Full-Stack Developer");
    expect(alt).not.toContain("\u2014");
  });

  it("renders a real 1200x630 PNG with the bundled local font", async () => {
    const response = await Image();
    const bytes = new Uint8Array(await response.arrayBuffer());
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

    expect(response.headers.get("content-type")).toContain("image/png");
    expect(Array.from(bytes.slice(0, 8))).toEqual([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]);
    expect(view.getUint32(16)).toBe(1200);
    expect(view.getUint32(20)).toBe(630);
    expect(bytes.byteLength).toBeGreaterThan(10_000);
  });
});
