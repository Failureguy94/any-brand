/** A sample order in each language, so a preview reads as one language: the template's words and the order's data. */
import type { Locale } from "./copy";
import type { Receipt } from "./fields";

type Sample = Pick<Receipt, "customer" | "items" | "paymentMethod" | "shipTo" | "currency">;

export const SAMPLES: Record<Locale, Sample> = {
  en: {
    customer: "Ada Lovelace",
    currency: "USD",
    items: [{ name: "Linen shirt, sand, M", quantity: 1, price: 48 }, { name: "Canvas tote", quantity: 2, price: 36 }],
    paymentMethod: "Visa ending 4242",
    shipTo: ["Ada Lovelace", "12 St James's Square", "London SW1Y 4JH"],
  },
  de: {
    customer: "Jürgen Weiß",
    currency: "EUR",
    items: [{ name: "Leinenhemd, Sand, M", quantity: 1, price: 48 }, { name: "Stofftasche aus Canvas", quantity: 2, price: 36 }],
    paymentMethod: "Visa mit Endung 4242",
    shipTo: ["Jürgen Weiß", "Hauptstraße 12", "10115 Berlin"],
  },
  fr: {
    customer: "Zoë Lefèvre",
    currency: "EUR",
    items: [{ name: "Chemise en lin, sable, M", quantity: 1, price: 48 }, { name: "Sac cabas en toile", quantity: 2, price: 36 }],
    paymentMethod: "Visa se terminant par 4242",
    shipTo: ["Zoë Lefèvre", "8 rue de Rivoli", "75004 Paris"],
  },
  es: {
    customer: "José Núñez",
    currency: "EUR",
    items: [{ name: "Camisa de lino, arena, M", quantity: 1, price: 48 }, { name: "Bolsa de lona", quantity: 2, price: 36 }],
    paymentMethod: "Visa terminada en 4242",
    shipTo: ["José Núñez", "Calle Mayor 5", "28013 Madrid"],
  },
  ar: {
    customer: "فاطمة الزهراء",
    currency: "SAR",
    items: [{ name: "قهوة عربية", quantity: 1, price: 48 }, { name: "علبة تمور فاخرة", quantity: 2, price: 36 }],
    paymentMethod: "فيزا تنتهي بـ 4242",
    shipTo: ["فاطمة الزهراء", "شارع الملك فهد", "الرياض 12211"],
  },
  he: {
    customer: "נועה כהן",
    currency: "ILS",
    items: [{ name: "שמן זית", quantity: 1, price: 48 }, { name: "מארז תבלינים מהשוק", quantity: 2, price: 36 }],
    paymentMethod: "ויזה המסתיים ב-4242",
    shipTo: ["נועה כהן", "רחוב הרצל 10", "תל אביב"],
  },
  ja: {
    customer: "山田 花子",
    currency: "JPY",
    items: [{ name: "抹茶", quantity: 1, price: 4800 }, { name: "季節の和菓子詰め合わせ", quantity: 2, price: 3600 }],
    paymentMethod: "Visa（末尾 4242）",
    shipTo: ["山田 花子", "東京都千代田区丸の内2-1", "〒100-0005"],
  },
  hi: {
    customer: "प्रिया शर्मा",
    currency: "INR",
    items: [{ name: "मसाला चाय", quantity: 1, price: 480 }, { name: "हाथ से बनी पीतल की थाली", quantity: 2, price: 3600 }],
    paymentMethod: "UPI",
    shipTo: ["प्रिया शर्मा", "एमजी रोड 21", "बेंगलुरु 560001"],
  },
};

/** The sample order for a language, with shipping and tax in that currency's scale. */
export function sampleOrder(locale: Locale, domain: string): Receipt {
  const s = SAMPLES[locale];
  const scale = s.currency === "JPY" ? 100 : s.currency === "INR" ? 10 : 1;
  return {
    orderNumber: "A-10482",
    date: "2026-11-24",
    ...s,
    shipping: 6 * scale,
    tax: Math.round(s.items.reduce((sum, i) => sum + i.price, 0) * 0.08),
    orderLink: `https://${domain}/orders/A-10482`,
  };
}
