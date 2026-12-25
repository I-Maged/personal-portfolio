import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";

import { OG_COLORS } from "@/lib/og-theme";
import {
  ROLE_TITLE,
  SITE_NAME,
  SITE_OG_IMAGE,
  SITE_OG_SENTENCE,
} from "@/lib/site";

export const alt = SITE_OG_IMAGE.alt;
export const size = {
  width: SITE_OG_IMAGE.width,
  height: SITE_OG_IMAGE.height,
};
export const contentType = "image/png";

const geistRegular = await readFile(
  join(process.cwd(), "src/assets/Geist-Regular.ttf"),
);

export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        backgroundColor: OG_COLORS.page,
        color: OG_COLORS.white,
        padding: "68px 76px",
        fontFamily: "Geist",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 18,
          color: OG_COLORS.primary,
          fontSize: 28,
          letterSpacing: 3,
          textTransform: "uppercase",
        }}
      >
        <div
          style={{
            width: 18,
            height: 18,
            borderRadius: 999,
            backgroundColor: OG_COLORS.primary,
          }}
        />
        <div>{ROLE_TITLE}</div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
        <div
          style={{
            fontSize: 104,
            lineHeight: 1,
            letterSpacing: -3,
            color: OG_COLORS.white,
          }}
        >
          {SITE_NAME}
        </div>
        <div
          style={{
            maxWidth: 960,
            fontSize: 40,
            lineHeight: 1.4,
            color: OG_COLORS.heading,
          }}
        >
          {SITE_OG_SENTENCE}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderTop: `2px solid ${OG_COLORS.border}`,
          paddingTop: 24,
          color: OG_COLORS.body,
          fontSize: 24,
          letterSpacing: 1,
        }}
      >
        <div>React, Next.js, TypeScript, Node and Postgres</div>
        <div style={{ color: OG_COLORS.primary }}>Cairo</div>
      </div>
    </div>,
    {
      ...size,
      fonts: [
        {
          name: "Geist",
          data: geistRegular,
          style: "normal",
          weight: 400,
        },
      ],
    },
  );
}
