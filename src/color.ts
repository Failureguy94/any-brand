/** Small, dependency-free colour maths: WCAG relative luminance, contrast ratio, mixing, darkening to a target. */
export type RGB = [number, number, number];

export const hexToRgb = (hex: string): RGB => {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? [...h].map((c) => c + c).join("") : h;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as RGB;
};
export const rgbToHex = ([r, g, b]: RGB) =>
  "#" + [r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("");

const channel = (v: number) => {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
export const luminance = (hex: string) => {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
};
/** WCAG contrast ratio, 1 to 21. */
export const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};
/** `t` of `b` mixed into `a`. */
export const mix = (a: string, b: string, t: number) => {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  return rgbToHex([ar + (br - ar) * t, ag + (bg - ag) * t, ab + (bb - ab) * t]);
};
/** Darken `color` toward black, keeping its hue, until it reaches `ratio` against `against`. */
export const darkenToContrast = (color: string, against: string, ratio: number) => {
  let c = color;
  for (let i = 0; i < 100 && contrast(c, against) < ratio; i++) c = mix(c, "#000000", 0.04);
  return c;
};
/** Whichever of two text colours reads better on `bg`. Black or white always reaches at least 4.58:1 on any colour. */
export const readableOn = (bg: string, light = "#ffffff", dark = "#101828") => (contrast(light, bg) >= contrast(dark, bg) ? light : dark);
