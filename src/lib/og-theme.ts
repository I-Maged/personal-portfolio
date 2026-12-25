/**
 * ImageResponse renders without the app stylesheet, so its palette mirrors the
 * design tokens in globals.css using rgb() values instead of CSS variables.
 */
export const OG_COLORS = {
  page: "rgb(33, 36, 40)",
  surface: "rgb(25, 27, 30)",
  border: "rgb(66, 68, 70)",
  primary: "rgb(255, 1, 79)",
  heading: "rgb(196, 207, 222)",
  body: "rgb(187, 195, 205)",
  white: "rgb(255, 255, 255)",
} as const;
