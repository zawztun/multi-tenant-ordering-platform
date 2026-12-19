import { FontPreset, RadiusPreset, ThemeConfig } from "./types";

const FONT_STACKS: Record<FontPreset, { heading: string; body: string }> = {
  sans: {
    heading: "'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    body: "'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },
  display: {
    heading: "'Trebuchet MS', 'Segoe UI', system-ui, sans-serif",
    body: "'Inter', system-ui, -apple-system, sans-serif",
  },
  serif: {
    heading: "Georgia, 'Times New Roman', serif",
    body: "system-ui, -apple-system, 'Segoe UI', sans-serif",
  },
};

const RADIUS_VALUES: Record<RadiusPreset, { card: string; button: string }> = {
  sharp: { card: "6px", button: "4px" },
  rounded: { card: "16px", button: "12px" },
  pill: { card: "24px", button: "9999px" },
};

export function themeToCssVars(theme: ThemeConfig): Record<string, string> {
  const fonts = FONT_STACKS[theme.fontPreset] ?? FONT_STACKS.sans;
  const radii = RADIUS_VALUES[theme.borderRadius] ?? RADIUS_VALUES.rounded;

  return {
    "--color-primary": theme.primaryColor,
    "--color-primary-fg": theme.primaryFg,
    "--color-accent": theme.accentColor,
    "--color-accent-fg": theme.accentFg,
    "--color-bg": theme.backgroundColor,
    "--color-surface": theme.surfaceColor,
    "--color-text": theme.textColor,
    "--color-muted": theme.mutedColor,
    "--font-heading": fonts.heading,
    "--font-body": fonts.body,
    "--radius-card": radii.card,
    "--radius-button": radii.button,
  };
}

function parseHexColor(hex: string): [number, number, number] | null {
  const cleaned = hex.trim().replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return null;
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  return [r, g, b];
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/**
 * Computes WCAG 2.1 contrast ratio between two hex colors (1.0 to 21.0).
 */
export function getContrastRatio(hexA: string, hexB: string): number {
  const rgbA = parseHexColor(hexA);
  const rgbB = parseHexColor(hexB);
  if (!rgbA || !rgbB) return 1;
  const lumA = relativeLuminance(rgbA);
  const lumB = relativeLuminance(rgbB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

/**
 * Picks high-contrast foreground (#FFFFFF or #111827) for a given hex background.
 */
export function pickReadableForeground(bgHex: string): string {
  const whiteContrast = getContrastRatio(bgHex, "#FFFFFF");
  const darkContrast = getContrastRatio(bgHex, "#111827");
  return whiteContrast >= darkContrast ? "#FFFFFF" : "#111827";
}

export function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}
