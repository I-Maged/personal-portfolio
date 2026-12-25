import { describe, expect, it } from "vitest";
import { isActivePath, links } from "@/lib/links";

describe("site links", () => {
  it("lists Home, Projects, Blog and Contact in order", () => {
    expect(links).toEqual([
      { href: "/", label: "Home" },
      { href: "/projects", label: "Projects" },
      { href: "/blog", label: "Blog" },
      { href: "/contact", label: "Contact" },
    ]);
  });
});

describe("isActivePath", () => {
  it("matches the root only exactly", () => {
    expect(isActivePath("/", "/")).toBe(true);
    expect(isActivePath("/blog", "/")).toBe(false);
    expect(isActivePath("/projects", "/")).toBe(false);
  });

  it("matches exact and nested paths for non-root links", () => {
    expect(isActivePath("/projects", "/projects")).toBe(true);
    expect(isActivePath("/projects/site", "/projects")).toBe(true);
    expect(isActivePath("/blog/some-slug", "/blog")).toBe(true);
    expect(isActivePath("/blog/", "/blog")).toBe(true);
    expect(isActivePath("/blog/search", "/blog")).toBe(true);
  });

  it("does not match sibling prefixes or missing paths", () => {
    expect(isActivePath("/blogger", "/blog")).toBe(false);
    expect(isActivePath("/projects-archive", "/projects")).toBe(false);
    expect(isActivePath("/contact-us", "/contact")).toBe(false);
    expect(isActivePath(null, "/blog")).toBe(false);
    expect(isActivePath("", "/blog")).toBe(false);
  });
});
