import { Children, type ReactElement, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import RootLayout, { metadata } from "@/app/layout";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Container from "@/components/ui/Container";

vi.mock("next/font/google", () => ({
  DM_Sans: vi.fn(() => ({ variable: "--font-dm-sans" })),
  Space_Grotesk: vi.fn(() => ({ variable: "--font-space-grotesk" })),
}));

describe("RootLayout", () => {
  it("defines the site-wide metadata", () => {
    expect(metadata).toEqual({
      title: "Maged Hanafy — Creative Developer",
      description: "Personal Portfolio",
    });
  });

  it("wraps page content with the header, main container, and footer", () => {
    const children = <p>Page content</p>;
    const root = RootLayout({ children } as never) as ReactElement<{
      lang: string;
      className: string;
      children: ReactNode;
    }>;

    expect(root.type).toBe("html");
    expect(root.props.lang).toBe("en");
    expect(root.props.className).toContain("--font-dm-sans");
    expect(root.props.className).toContain("--font-space-grotesk");

    const body = Children.toArray(root.props.children)[0] as ReactElement<{
      children: ReactNode;
    }>;
    expect(body.type).toBe("body");

    const [header, main, footer] = Children.toArray(
      body.props.children,
    ) as ReactElement<{ className: string; children: ReactNode }>[];

    expect(header.type).toBe(Header);
    expect(footer.type).toBe(Footer);
    expect(main.type).toBe(Container);
    expect(main.props.children).toBe(children);
  });
});
