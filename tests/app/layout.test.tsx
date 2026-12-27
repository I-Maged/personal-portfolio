import { Children, type ReactElement, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import RootLayout, { metadata } from "@/app/layout";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Container from "@/components/ui/Container";
import { resolveSiteUrl, SITE_DESCRIPTION, SITE_TITLE } from "@/lib/site";

vi.mock("next/font/google", () => ({
  DM_Sans: vi.fn(() => ({ variable: "--font-dm-sans" })),
  Space_Grotesk: vi.fn(() => ({ variable: "--font-space-grotesk" })),
}));

describe("RootLayout", () => {
  it("defines the site-wide metadata and lets the file convention supply images", () => {
    expect(metadata).toEqual({
      metadataBase: resolveSiteUrl(),
      title: "Maged Hanafy | Full-Stack Developer",
      description:
        "Full-stack developer in Cairo. React, Next.js, TypeScript and Node. I built an Arabic legal assistant that answers with the exact article and page it cites.",
      openGraph: {
        title: "Maged Hanafy | Full-Stack Developer",
        description:
          "Full-stack developer in Cairo. React, Next.js, TypeScript and Node. I built an Arabic legal assistant that answers with the exact article and page it cites.",
        type: "website",
        siteName: "Maged Hanafy",
      },
      twitter: {
        card: "summary_large_image",
        title: "Maged Hanafy | Full-Stack Developer",
        description:
          "Full-stack developer in Cairo. React, Next.js, TypeScript and Node. I built an Arabic legal assistant that answers with the exact article and page it cites.",
      },
    });
    expect(metadata.title).toBe(SITE_TITLE);
    expect(metadata.description).toBe(SITE_DESCRIPTION);
    expect(metadata.openGraph).not.toHaveProperty("images");
    expect(metadata.openGraph).not.toHaveProperty("url");
    expect(metadata.twitter).not.toHaveProperty("images");
    expect(metadata).not.toHaveProperty("alternates");
  });

  it("uses NEXT_PUBLIC_SITE_URL for metadataBase and falls back to the dev origin", () => {
    expect(resolveSiteUrl("https://portfolio-preview.vercel.app").href).toBe(
      "https://portfolio-preview.vercel.app/",
    );
    expect(resolveSiteUrl("  ", "").href).toBe("http://localhost:3000/");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    try {
      expect(resolveSiteUrl(undefined, "").href).toBe("http://localhost:3000/");
    } finally {
      vi.unstubAllEnvs();
    }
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
