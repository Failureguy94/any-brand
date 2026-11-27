/** The template's fixed words, in each language a tenant can choose. A design never writes these: the template does. */
export type Locale = "en" | "de" | "fr" | "es" | "ar" | "he" | "ja" | "hi";

type Copy = {
  thanks: (name: string) => string;
  intro: string;
  order: string;
  placed: string;
  item: string;
  qty: string;
  price: string;
  subtotal: string;
  shipping: string;
  tax: string;
  total: string;
  paidWith: string;
  shipTo: string;
  view: string;
  why: (brand: string) => string;
  help: string;
};

export const COPY: Record<Locale, Copy> = {
  en: {
    thanks: (n) => `Thanks for your order, ${n}`,
    intro: "We've received your payment. Here's your receipt.",
    order: "Order",
    placed: "Placed",
    item: "Item",
    qty: "Qty",
    price: "Price",
    subtotal: "Subtotal",
    shipping: "Shipping",
    tax: "Tax",
    total: "Total paid",
    paidWith: "Paid with",
    shipTo: "Shipping to",
    view: "View your order",
    why: (b) => `You're receiving this receipt because you placed an order with ${b}.`,
    help: "Questions about your order? Reply to this email.",
  },
  de: {
    thanks: (n) => `Vielen Dank für Ihre Bestellung, ${n}`,
    intro: "Wir haben Ihre Zahlung erhalten. Hier ist Ihre Quittung.",
    order: "Bestellung",
    placed: "Aufgegeben",
    item: "Artikel",
    qty: "Menge",
    price: "Preis",
    subtotal: "Zwischensumme",
    shipping: "Versandkosten",
    tax: "Mehrwertsteuer",
    total: "Gesamtbetrag",
    paidWith: "Bezahlt mit",
    shipTo: "Lieferadresse",
    view: "Bestellung ansehen",
    why: (b) => `Sie erhalten diese Quittung, weil Sie bei ${b} bestellt haben.`,
    help: "Fragen zu Ihrer Bestellung? Antworten Sie einfach auf diese E-Mail.",
  },
  fr: {
    thanks: (n) => `Merci pour votre commande, ${n}`,
    intro: "Nous avons bien reçu votre paiement. Voici votre reçu.",
    order: "Commande",
    placed: "Passée le",
    item: "Article",
    qty: "Qté",
    price: "Prix",
    subtotal: "Sous-total",
    shipping: "Livraison",
    tax: "TVA",
    total: "Total payé",
    paidWith: "Payé avec",
    shipTo: "Livraison à",
    view: "Voir votre commande",
    why: (b) => `Vous recevez ce reçu car vous avez passé commande chez ${b}.`,
    help: "Une question sur votre commande ? Répondez à cet e-mail.",
  },
  es: {
    thanks: (n) => `Gracias por tu pedido, ${n}`,
    intro: "Hemos recibido tu pago. Aquí tienes tu recibo.",
    order: "Pedido",
    placed: "Realizado",
    item: "Artículo",
    qty: "Cant.",
    price: "Precio",
    subtotal: "Subtotal",
    shipping: "Envío",
    tax: "Impuestos",
    total: "Total pagado",
    paidWith: "Pagado con",
    shipTo: "Envío a",
    view: "Ver tu pedido",
    why: (b) => `Recibes este recibo porque hiciste un pedido en ${b}.`,
    help: "¿Preguntas sobre tu pedido? Responde a este correo.",
  },
  ar: {
    thanks: (n) => `شكرًا لطلبك، ${n}`,
    intro: "لقد استلمنا دفعتك. إليك الإيصال.",
    order: "الطلب",
    placed: "تاريخ الطلب",
    item: "المنتج",
    qty: "الكمية",
    price: "السعر",
    subtotal: "المجموع الفرعي",
    shipping: "الشحن",
    tax: "الضريبة",
    total: "المبلغ المدفوع",
    paidWith: "طريقة الدفع",
    shipTo: "عنوان الشحن",
    view: "عرض طلبك",
    why: (b) => `تصلك هذه الرسالة لأنك قدمت طلبًا لدى ${b}.`,
    help: "هل لديك سؤال عن طلبك؟ رد على هذه الرسالة.",
  },
  he: {
    thanks: (n) => `תודה על ההזמנה, ${n}`,
    intro: "קיבלנו את התשלום שלך. הנה הקבלה.",
    order: "הזמנה",
    placed: "תאריך",
    item: "פריט",
    qty: "כמות",
    price: "מחיר",
    subtotal: "סכום ביניים",
    shipping: "משלוח",
    tax: "מע״מ",
    total: "סה״כ שולם",
    paidWith: "שולם באמצעות",
    shipTo: "כתובת למשלוח",
    view: "לצפייה בהזמנה",
    why: (b) => `קיבלת קבלה זו כי ביצעת הזמנה אצל ${b}.`,
    help: "שאלות על ההזמנה? השב למייל הזה.",
  },
  ja: {
    thanks: (n) => `${n} 様、ご注文ありがとうございます`,
    intro: "お支払いを確認しました。領収書をお送りします。",
    order: "注文番号",
    placed: "注文日",
    item: "商品",
    qty: "数量",
    price: "価格",
    subtotal: "小計",
    shipping: "送料",
    tax: "消費税",
    total: "お支払い合計",
    paidWith: "お支払い方法",
    shipTo: "お届け先",
    view: "注文を確認する",
    why: (b) => `${b} でご注文いただいたため、この領収書をお送りしています。`,
    help: "ご注文についてのご質問は、このメールにご返信ください。",
  },
  hi: {
    thanks: (n) => `आपके ऑर्डर के लिए धन्यवाद, ${n}`,
    intro: "हमें आपका भुगतान मिल गया है। यह रही आपकी रसीद।",
    order: "ऑर्डर",
    placed: "ऑर्डर की तारीख",
    item: "सामान",
    qty: "मात्रा",
    price: "कीमत",
    subtotal: "उप-योग",
    shipping: "शिपिंग",
    tax: "टैक्स",
    total: "कुल भुगतान",
    paidWith: "भुगतान का तरीका",
    shipTo: "शिपिंग पता",
    view: "अपना ऑर्डर देखें",
    why: (b) => `आपको यह रसीद इसलिए मिली है क्योंकि आपने ${b} से ऑर्डर किया है।`,
    help: "अपने ऑर्डर के बारे में सवाल? इस ईमेल का जवाब दें।",
  },
};

/** Money in the reader's language and the order's currency: 1.234,50 €, ¥1,235, ٣٤٫٥٠ ر.س. */
export const money = (amount: number, currency: string, locale: Locale) =>
  new Intl.NumberFormat(locale, { style: "currency", currency }).format(amount);

/** A date in the reader's language, from YYYY-MM-DD, independent of the machine's time zone. */
export const longDate = (iso: string, locale: Locale) =>
  new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));
