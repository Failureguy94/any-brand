/**
 * The live playground. Everything runs in the visitor's browser: Hyper Elements renders and validates the receipt
 * templates client-side, with no server. Pick a colour, a language, a logo shape; see what the naive white-label
 * approach gets refused for, the colours Any Brand derives, and the email and PDF it renders.
 */
import { render, validate } from "@hyper-elements/react";
import { deriveBrand, naiveBrand, type RawBrand } from "../src/brand";
import { contrast } from "../src/color";
import { COPY, type Locale } from "../src/copy";
import { sampleReceipt, type Receipt } from "../src/fields";
import { logo, rng, tenant } from "../src/generate";
import { receiptEmail } from "../src/templates/receipt-email";
import { receiptPdf } from "../src/templates/receipt-pdf";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const nameIn = $<HTMLInputElement>("name");
const colorIn = $<HTMLInputElement>("color");
const hexIn = $<HTMLInputElement>("hex");
const localeIn = $<HTMLSelectElement>("locale");
const logoIn = $<HTMLSelectElement>("logo");
const frame = $<HTMLIFrameElement>("frame");

const CURRENCY: Record<Locale, Receipt["currency"]> = { en: "USD", de: "EUR", fr: "EUR", es: "EUR", ar: "SAR", he: "ILS", ja: "JPY", hi: "INR" };
const PRESETS = ["#ffd400", "#a1f4c6", "#f0d8eb", "#e99196", "#df2efb", "#24dc7a", "#5d58cc", "#120e1c", "#ff6a00", "#00c2a8"];

/** The receipt shown: the sample order, or a generated tenant's order after "Surprise me". */
let receipt: Receipt = sampleReceipt;
let generatedLogo: RawBrand["logo"];
let pdfUrl = "";

const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function brandFromInputs(): RawBrand {
  const color = /^#[0-9a-f]{6}$/i.test(hexIn.value) ? hexIn.value.toLowerCase() : colorIn.value;
  const name = nameIn.value.trim() || "Your Shop";
  const shape = logoIn.value;
  const mark = shape === "generated" ? generatedLogo : shape === "none" ? undefined : logo(rng(7), color, Number(shape), name);
  return { name, color, locale: localeIn.value as Locale, domain: "shop.example", address: "1 Main Street", logo: mark };
}

function pairRow(label: string, fg: string, bg: string, min: number) {
  const ratio = contrast(fg, bg);
  const ok = ratio >= min;
  return `<li class="pair ${ok ? "ok" : "bad"}">
    <span class="chip" style="background:${bg};color:${fg};border-color:${fg === bg ? "#0002" : bg}">Aa</span>
    <span class="pair-label">${label}</span>
    <span class="pair-ratio">${ratio.toFixed(2)}:1</span>
    <span class="pair-verdict">${ok ? "✓" : "✗"} needs ${min}:1</span>
  </li>`;
}

async function update() {
  const raw = brandFromInputs();
  const order: Receipt = { ...receipt, currency: CURRENCY[raw.locale], orderLink: `https://${raw.domain}/orders/${receipt.orderNumber}` };
  hexIn.value = raw.color;
  colorIn.value = raw.color;
  document.documentElement.style.setProperty("--brand", raw.color);

  // Naive: what most white-label code ships. The template refuses it, and says why.
  const naive = naiveBrand(raw);
  const NaiveEmail = receiptEmail(naive) as any;
  const refused = validate(<NaiveEmail {...order} />).diagnostics.filter((d) => d.severity === "error");
  const n = naive.theme.colors as Record<string, string>;
  $("naive").innerHTML = `
    <p class="verdict ${refused.length ? "bad" : "ok"}">${refused.length ? `Refused by Hyper Elements: ${refused.length} error${refused.length > 1 ? "s" : ""}` : "Passes for this colour"}</p>
    <ul class="diags">${refused.map((d) => `<li><code>${d.code}</code> ${escapeHtml(d.message.replace(/ \(required by.*$/, ""))}</li>`).join("")}</ul>
    <ul class="pairs">
      ${pairRow("Button text", n.primaryForeground!, n.primary!, 4.5)}
      ${pairRow("Link on page", n.link!, n.surface!, 4.5)}
      ${pairRow("Button edge on card", n.buttonEdge!, "#ffffff", 3)}
    </ul>`;

  // Any Brand: derived, then rendered. render() throws if any rule fails, so a rendered email is a passing one.
  const brand = deriveBrand(raw);
  const c = brand.theme.colors as Record<string, string>;
  const Email = receiptEmail(brand) as any;
  const Pdf = receiptPdf(brand) as any;
  try {
    const email = await render(<Email {...order} />);
    frame.srcdoc = email.html;
    const doc = await render(<Pdf {...order} />);
    if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    pdfUrl = URL.createObjectURL(new Blob([doc.html], { type: "text/html" }));
    $<HTMLAnchorElement>("pdf").href = pdfUrl;
    $("derived").innerHTML = `
      <p class="verdict ok">Passes every rule: contrast, text size, language, link text, overflow, link domains</p>
      <ul class="pairs">
        ${pairRow("Button text", c.primaryForeground!, c.primary!, 4.5)}
        ${pairRow("Link on page", c.link!, c.surface!, 4.5)}
        ${pairRow("Button edge on card", c.buttonEdge!, "#ffffff", 3)}
      </ul>`;
  } catch (e: any) {
    const diags = e?.diagnostics?.filter((d: any) => d.severity === "error") ?? [];
    $("derived").innerHTML = `<p class="verdict bad">Refused</p><ul class="diags">${diags.map((d: any) => `<li><code>${d.code}</code> ${escapeHtml(d.message)}</li>`).join("") || escapeHtml(String(e))}</ul>`;
  }
  $("dir").textContent = brand.dir === "rtl" ? "Right to left" : "Left to right";
}

// Controls.
let timer = 0;
const soon = () => {
  clearTimeout(timer);
  timer = window.setTimeout(update, 120);
};
colorIn.addEventListener("input", () => {
  hexIn.value = colorIn.value;
  soon();
});
hexIn.addEventListener("input", () => /^#[0-9a-f]{6}$/i.test(hexIn.value) && soon());
for (const el of [nameIn, localeIn]) el.addEventListener("input", soon);
logoIn.addEventListener("input", soon);

$("presets").innerHTML = PRESETS.map((p) => `<button type="button" class="preset" style="background:${p}" data-c="${p}" aria-label="Use ${p}"></button>`).join("");
$("presets").addEventListener("click", (e) => {
  const c = (e.target as HTMLElement).dataset.c;
  if (!c) return;
  hexIn.value = colorIn.value = c;
  update();
});

$("surprise").addEventListener("click", () => {
  const t = tenant(Math.floor(Math.random() * 1e6), Math.floor(Math.random() * 1000));
  receipt = t.receipt;
  nameIn.value = t.raw.name;
  hexIn.value = colorIn.value = t.raw.color;
  localeIn.value = t.raw.locale;
  generatedLogo = t.raw.logo;
  logoIn.value = t.raw.logo ? "generated" : "none";
  update();
});

for (const b of document.querySelectorAll<HTMLButtonElement>("[data-width]"))
  b.addEventListener("click", () => {
    frame.style.width = `${b.dataset.width}px`;
    document.querySelectorAll("[data-width]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  });

localeIn.innerHTML = (Object.keys(COPY) as Locale[])
  .map((l) => `<option value="${l}">${new Intl.DisplayNames(["en"], { type: "language" }).of(l)} · ${new Intl.DisplayNames([l], { type: "language" }).of(l)}</option>`)
  .join("");
localeIn.value = "ar";
update();
