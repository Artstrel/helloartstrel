/**
 * Single source of truth for JS/TS/Canvas/SVG color tokens.
 * Mirrors src/styles/tokens.css exactly.
 *
 * Dark surface palette (5-step neutral-cool obsidian scale):
 *   950: #050506 — Base page canvas & footer (deep obsidian)
 *   900: #191B1C — Primary cards, inputs & media surfaces
 *   800: #222527 — Elevated & hover surfaces
 *   700: #272A2C — Subtle surface accents
 *   600: #313537 — Borders, dividers & structural highlights
 *
 * Light ink scale (neutral-cool off-white, WCAG AA/AAA on #191B1C & #222527):
 *   500: #686E73 — Subtle / placeholders / disabled / axis
 *   400: #9BA1A6 — Muted text, labels, metadata (6.8:1 on #191B1C)
 *   300: #B8BEC3 — Soft accents, bullets, light hairlines
 *   200: #D5D9DC — Secondary text, body copy (12.6:1 on #191B1C)
 *   100: #F2F4F5 — Primary ink, headings, CTAs, particles (16.0:1 on #191B1C)
 */

export const PALETTE = {
  // 5-step dark surface scale
  n950: "#050506",
  n900: "#191B1C",
  n800: "#222527",
  n700: "#272A2C",
  n600: "#313537",

  // 5-step neutral-cool light ink scale
  n500: "#686E73",
  n400: "#9BA1A6",
  n300: "#B8BEC3",
  n200: "#D5D9DC",
  n100: "#F2F4F5",
} as const;

export const PALETTE_RGB = {
  n950: "5, 5, 6",
  n900: "25, 27, 28",
  n800: "34, 37, 39",
  n700: "39, 42, 44",
  n600: "49, 53, 55",
  n400: "155, 161, 166",
  n200: "213, 217, 220",
  n100: "242, 244, 245",
} as const;

export const COLORS = {
  // Surfaces
  bgDeep: PALETTE.n950,
  bgCanvas: PALETTE.n950,
  bgCard: PALETTE.n900,
  bgElevated: PALETTE.n800,
  bgSurface: "rgba(25, 27, 28, 0.72)",
  bgInput: PALETTE.n900,
  bgHoverRow: "rgba(34, 37, 39, 0.55)",
  bgItemHover: "rgba(242, 244, 245, 0.05)",

  // Inks (dark theme)
  inkPrimary: PALETTE.n100,
  inkSecondary: PALETTE.n200,
  inkSoft: PALETTE.n300,
  inkMuted: PALETTE.n400,
  inkSubtle: PALETTE.n500,

  // Inks (on light surfaces / inverted badges & buttons)
  inkDark: PALETTE.n950,
  inkDarkMuted: PALETTE.n600,

  // Borders & dividers
  borderSubtle: "rgba(242, 244, 245, 0.14)",
  borderStrong: PALETTE.n600,
  borderLight: PALETTE.n300,

  // Accents
  accent: PALETTE.n200,
  accentStrong: PALETTE.n100,

  // Charts & diagrams (ordered dark -> light for clear visual separation)
  chartStep1: PALETTE.n600,
  chartStep2: PALETTE.n500,
  chartStep3: PALETTE.n400,
  chartStep4: PALETTE.n200,
  chartGrid: PALETTE.n600,
  chartAxis: PALETTE.n500,
  chartFailure: PALETTE.n500,
  chartSuccess: PALETTE.n200,
} as const;

export function rgba(rgb: string, alpha: number): string {
  return `rgba(${rgb}, ${alpha})`;
}
