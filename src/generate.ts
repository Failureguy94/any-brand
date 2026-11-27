/**
 * Random tenants, reproducibly: the same seed gives the same 1,000 brands on every machine. Each is a plausible
 * customer of a commerce platform, drawn to hit what breaks white-label templates: every hue and lightness, pale and
 * near-black colours, logos from tall to 6:1 wide or none at all, names from 2 letters to 50 characters, unbreakable
 * German compounds, right-to-left scripts, CJK and Devanagari, and customers and products in each.
 */
import type { RawBrand } from "./brand";
import type { Locale } from "./copy";
import type { Receipt } from "./fields";

/** mulberry32: a tiny seeded PRNG. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
type R = () => number;
const pick = <T,>(r: R, xs: readonly T[]) => xs[Math.floor(r() * xs.length)]!;

const hsl = (h: number, s: number, l: number) => {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return "#" + [f(0), f(8), f(4)].map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("");
};

const LOCALES: Locale[] = ["en", "de", "fr", "es", "ar", "he", "ja", "hi"];
const CURRENCY: Record<Locale, Receipt["currency"]> = { en: "USD", de: "EUR", fr: "EUR", es: "EUR", ar: "SAR", he: "ILS", ja: "JPY", hi: "INR" };

const NAMES: Record<Locale, string[]> = {
  en: ["Ox", "Fern & Fable", "Northwind Outfitters", "The Very Small Batch Coffee Roasting Company", "Kiln", "Harbor Supply Co."],
  de: ["Blau", "Bäckerei Sonnenschein", "Donaudampfschifffahrtsgesellschaft", "Holzwerk Müller & Söhne GmbH", "Grün"],
  fr: ["Lune", "La Maison du Chocolat Artisanal", "Atelier Côté Jardin", "Brûlerie de l'Île-de-France"],
  es: ["Sol", "Tienda de Cerámica Hecha a Mano", "Olivar", "Panadería La Esperanza del Barrio"],
  ar: ["نخلة", "مخبز الأصالة", "دار القهوة العربية الحديثة", "عطور الشرق"],
  he: ["זית", "מאפיית השכונה", "בית הקפה של תל אביב", "פרחי הגליל"],
  ja: ["空", "京都の老舗茶屋", "東京デザインストア", "北海道ミルク工房"],
  hi: ["दीप", "चाय की दुकान", "जयपुर हस्तशिल्प भंडार", "मसाला घर"],
};
const CUSTOMERS: Record<Locale, string[]> = {
  en: ["Ada Lovelace", "Bo", "Maximilian Alexander Featherstonehaugh-Montgomery"],
  de: ["Jürgen Weiß", "Anna-Lena Schröder-Hoffmann"],
  fr: ["Zoë Lefèvre", "Jean-Baptiste Marie de Saint-Exupéry"],
  es: ["José Núñez", "María de los Ángeles Fernández García"],
  ar: ["فاطمة الزهراء", "محمد بن عبد الله"],
  he: ["נועה כהן", "אברהם בן דוד"],
  ja: ["山田 花子", "佐藤 健"],
  hi: ["प्रिया शर्मा", "राजेश कुमार"],
};
const ITEMS: Record<Locale, string[]> = {
  en: ["Linen shirt, sand, M", "Mug", "Hand-thrown stoneware serving bowl with reactive glaze, large", "Gift card"],
  de: ["Roggenbrot", "Kaffeevollautomatenreinigungstabletten", "Holzschneidebrett aus Eiche"],
  fr: ["Tablette noire 70 %", "Coffret dégustation de pralinés assortis", "Tasse"],
  es: ["Taza", "Juego de platos de cerámica pintados a mano", "Aceite de oliva virgen extra"],
  ar: ["قهوة عربية", "علبة تمور فاخرة مشكلة", "فنجان"],
  he: ["שמן זית", "מארז תבלינים מהשוק", "ספל"],
  ja: ["抹茶", "季節の和菓子詰め合わせ", "湯呑み"],
  hi: ["मसाला चाय", "हाथ से बनी पीतल की थाली", "कप"],
};
const ADDRESS: Record<Locale, string> = {
  en: "1 Main Street, Springfield",
  de: "Hauptstraße 12, 10115 Berlin",
  fr: "8 rue de Rivoli, 75004 Paris",
  es: "Calle Mayor 5, 28013 Madrid",
  ar: "شارع الملك فهد، الرياض",
  he: "רחוב הרצל 10, תל אביב",
  ja: "東京都千代田区丸の内2-1",
  hi: "एमजी रोड 21, बेंगलुरु",
};
const PAYMENTS = ["Visa ending 4242", "Mastercard •••• 4444", "PayPal", "UPI", "Apple Pay"];

/** A logo of a given shape, drawn as an SVG data URI: no network, no font. */
export function logo(r: R, color: string, ratio: number, alt: string) {
  const h = 120, w = Math.round(h * ratio);
  const mark = pick(r, ["circle", "square", "bars"]);
  const shape =
    mark === "circle" ? `<circle cx="${h / 2}" cy="${h / 2}" r="${h * 0.38}" fill="${color}"/>`
    : mark === "square" ? `<rect x="${h * 0.12}" y="${h * 0.12}" width="${h * 0.76}" height="${h * 0.76}" rx="18" fill="${color}"/>`
    : [0, 1, 2].map((i) => `<rect x="${h * 0.12 + i * h * 0.26}" y="${h * (0.2 + i * 0.12)}" width="${h * 0.18}" height="${h * (0.6 - i * 0.12)}" rx="6" fill="${color}"/>`).join("");
  const bars = ratio > 1.4 ? `<rect x="${h}" y="${h * 0.38}" width="${w - h * 1.15}" height="${h * 0.24}" rx="${h * 0.12}" fill="#1d2939"/>` : "";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${shape}${bars}</svg>`;
  return { src: `data:image/svg+xml,${encodeURIComponent(svg)}`, width: w, height: h, alt };
}

export type Tenant = { id: number; raw: RawBrand; receipt: Receipt };

export function tenant(seed: number, id: number): Tenant {
  const r = rng(seed * 100003 + id);
  const locale = pick(r, LOCALES);
  // Lightness skewed to the ends, where brand colours break templates most often.
  const l = r() < 0.5 ? 0.08 + r() * 0.42 : 0.5 + r() * 0.47;
  const color = hsl(r() * 360, 0.15 + r() * 0.85, l);
  const name = pick(r, NAMES[locale]);
  const domain = `tenant-${id}.example`;
  const hasLogo = r() < 0.65;
  const items = Array.from({ length: 1 + Math.floor(r() * 5) }, () => {
    const quantity = r() < 0.7 ? 1 : 2 + Math.floor(r() * 4);
    return { name: pick(r, ITEMS[locale]), quantity, price: Math.round((5 + r() * 240) * quantity) };
  });
  return {
    id,
    raw: {
      name,
      color,
      locale,
      domain,
      address: ADDRESS[locale],
      logo: hasLogo ? logo(r, color, pick(r, [0.6, 1, 1, 1.5, 2.5, 4, 6]), name) : undefined,
    },
    receipt: {
      orderNumber: `A-${1000 + id}`,
      date: `2026-${String(1 + Math.floor(r() * 11)).padStart(2, "0")}-${String(1 + Math.floor(r() * 28)).padStart(2, "0")}`,
      customer: pick(r, CUSTOMERS[locale]),
      currency: CURRENCY[locale],
      items,
      shipping: r() < 0.6 ? Math.round(r() * 15) : 0,
      tax: r() < 0.7 ? Math.round(items.reduce((s, i) => s + i.price, 0) * 0.08) : 0,
      paymentMethod: pick(r, PAYMENTS),
      shipTo: r() < 0.8 ? ["Line one of the address", "Postcode and city"] : [],
      orderLink: `https://${domain}/orders/A-${1000 + id}`,
    },
  };
}
