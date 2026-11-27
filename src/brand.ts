/**
 * A brand as a customer of a multi-tenant platform gives it: a name, one colour, a logo of any shape, a language.
 * `deriveBrand` turns that into everything a template needs, with contrast guaranteed. `naiveBrand` is what most
 * white-label code does instead (use the colour as given, white text on it): the fuzzer runs both to show the difference.
 */
import { defineTheme } from "@hyper-elements/react";
import { contrast, darkenToContrast, mix, readableOn } from "./color";
import type { Locale } from "./copy";

export type RawBrand = {
  name: string;
  /** The customer's brand colour: any hex. */
  color: string;
  /** Optional: a brand with no logo gets a wordmark. */
  logo?: { src: string; width: number; height: number; alt: string };
  locale: Locale;
  domain: string;
  address: string;
};

export const RTL: Locale[] = ["ar", "he"];

export type Brand = ReturnType<typeof deriveBrand>;

/** The box a logo is fitted into, whatever its shape: wide marks use the width, tall ones the height. */
export const LOGO_BOX = { width: 168, height: 44 };

export function fitLogo(w: number, h: number) {
  const scale = Math.min(LOGO_BOX.width / w, LOGO_BOX.height / h);
  return { width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)) };
}

type Colors = { primary: string; onPrimary: string; link: string; surface: string; border: string; buttonEdge: string };

function build(raw: RawBrand, c: Colors) {
  return {
    name: raw.name,
    domain: raw.domain,
    address: raw.address,
    locale: raw.locale,
    dir: (RTL.includes(raw.locale) ? "rtl" : "ltr") as "rtl" | "ltr",
    logo: raw.logo && { ...raw.logo, ...fitLogo(raw.logo.width, raw.logo.height) },
    colors: c,
    theme: defineTheme({
      colors: {
        background: "#ffffff",
        foreground: "#101828",
        primary: c.primary,
        primaryForeground: c.onPrimary,
        link: c.link,
        buttonEdge: c.buttonEdge,
        border: c.border,
        muted: "#475467",
        surface: c.surface,
      },
      fonts: { body: "'Noto Sans', 'Segoe UI', Arial, sans-serif", heading: "'Noto Sans', 'Segoe UI', Arial, sans-serif" },
      fontSizes: { body: 16, small: 14 },
      lineHeights: { body: 1.55, heading: 1.2 },
      spacing: { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 },
      radii: { sm: 6, md: 12 },
      elements: { Heading: { fontWeight: 700, by: { level: { 1: { fontSize: 26 }, 2: { fontSize: 18 } } } } },
    }),
  };
}

/** One colour in, a theme out where every text and background pair is readable (WCAG AA, 4.5:1), whatever the colour is. */
export function deriveBrand(raw: RawBrand) {
  // The softer near-black reads better, but on some mid-tones only pure black reaches 4.5:1 (the fuzzer found these).
  const soft = readableOn(raw.color);
  const onPrimary = contrast(soft, raw.color) >= 4.5 ? soft : readableOn(raw.color, "#ffffff", "#000000");
  const surface = mix(raw.color, "#ffffff", 0.94);
  return build(raw, {
    primary: raw.color,
    onPrimary,
    // A brand colour is rarely dark enough to be a link: keep its hue, darken until it reads on the darker of the two
    // backgrounds it sits on, the tinted page (the fuzzer caught links tuned only against the white card).
    link: darkenToContrast(raw.color, surface, 4.5),
    surface,
    border: mix(raw.color, "#ffffff", 0.8),
    // A pale brand colour gives a button that vanishes on a white card. WCAG 1.4.11 asks 3:1 for a control's edge:
    // where the fill doesn't reach it, the button gets an outline that does.
    buttonEdge: contrast(raw.color, "#ffffff") >= 3 ? raw.color : darkenToContrast(raw.color, "#ffffff", 3),
  });
}

/** What most white-label code does: the customer's colour, white on it, the colour as the link. */
export function naiveBrand(raw: RawBrand) {
  return build(raw, { primary: raw.color, onPrimary: "#ffffff", link: raw.color, surface: "#f4f4f5", border: "#e4e4e7", buttonEdge: raw.color });
}

