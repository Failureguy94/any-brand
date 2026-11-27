/**
 * The live playground. Everything runs in the visitor's browser: Hyper Elements renders and validates the receipt
 * templates client-side, with no server. Pick a colour, a language, a logo (or upload yours); see what the naive
 * white-label approach gets refused for, the colours Any Brand derives, and the email, text, PDF, theme and code.
 */
import { render, validate } from "@hyper-elements/react";
import { deriveBrand, naiveBrand, type RawBrand } from "../src/brand";
import { contrast } from "../src/color";
import { COPY, type Locale } from "../src/copy";
import type { Receipt } from "../src/fields";
import { logo, rng, tenant } from "../src/generate";
import { sampleOrder } from "../src/samples";
import { receiptEmail } from "../src/templates/receipt-email";
import { receiptPdf } from "../src/templates/receipt-pdf";

type MapCell = { c: string; naive: string | null };
declare global {
  interface Window { COLORMAP: { hues: number; rows: number; cells: MapCell[] } }
}

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const nameIn = $<HTMLInputElement>("name");
const colorIn = $<HTMLInputElement>("color");
const hexIn = $<HTMLInputElement>("hex");
const localeIn = $<HTMLSelectElement>("locale");
const logoIn = $<HTMLSelectElement>("logo");
const fileIn = $<HTMLInputElement>("logofile");
const frame = $<HTMLIFrameElement>("frame");
const pdfFrame = $<HTMLIFrameElement>("pdfframe");

const PRESETS = ["#ffd400", "#a1f4c6", "#f0d8eb", "#e99196", "#df2efb", "#24dc7a", "#5d58cc", "#120e1c", "#ff6a00", "#00c2a8"];
const DOMAIN = "shop.example";
const HEX = /^#[0-9a-f]{6}$/i;

/** A generated tenant's order after "Surprise me"; otherwise the sample order in the chosen language. */
let generated: { receipt: Receipt; logo: RawBrand["logo"] } | undefined;
let uploaded: RawBrand["logo"];
let current = { emailHtml: "", text: "", pdfHtml: "", theme: "", code: "" };

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function toast(msg: string) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 1800);
}

async function copy(text: string, what: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast(`${what} copied`);
  } catch {
    toast("Couldn't copy: select and copy it by hand");
  }
}

function download(name: string, text: string, type: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function brandFromInputs(): RawBrand {
  const color = HEX.test(hexIn.value) ? hexIn.value.toLowerCase() : colorIn.value;
  const name = nameIn.value.trim() || "Your Shop";
  const shape = logoIn.value;
  const mark =
    shape === "uploaded" ? uploaded
    : shape === "generated" ? generated?.logo
    : shape === "none" ? undefined
    : logo(rng(7), color, Number(shape), name);
  return { name, color, locale: localeIn.value as Locale, domain: DOMAIN, address: SAMPLE_ADDRESS[localeIn.value as Locale], logo: mark };
}

const SAMPLE_ADDRESS: Record<Locale, string> = {
  en: "1 Main Street, Springfield",
  de: "Hauptstraße 12, 10115 Berlin",
  fr: "8 rue de Rivoli, 75004 Paris",
  es: "Calle Mayor 5, 28013 Madrid",
  ar: "شارع الملك فهد، الرياض",
  he: "רחוב הרצל 10, תל אביב",
  ja: "東京都千代田区丸の内2-1",
  hi: "एमजी रोड 21, बेंगलुरु",
};

function pairRow(label: string, fg: string, bg: string, min: number) {
  const ratio = contrast(fg, bg);
  const ok = ratio >= min;
  return `<li class="pair ${ok ? "ok" : "bad"}">
    <span class="chip" style="background:${bg};color:${fg}">Aa</span>
    <span class="pair-label">${label}</span>
    <span class="pair-ratio">${ratio.toFixed(2)}:1</span>
    <span class="pair-verdict">${ok ? "✓ passes" : "✗ fails"}: needs ${min}:1</span>
  </li>`;
}

/** The receipt's button and help link, drawn with each set of colours: what a reader would actually see. */
function glance(c: Record<string, string>, label: string, words: { view: string }) {
  return `<div class="glance-card" style="background:${c.surface}">
    <span class="glance-tag">${label}</span>
    <div class="glance-inner">
      <span class="glance-btn" style="background:${c.primary};color:${c.primaryForeground};border-color:${c.buttonEdge}">${esc(words.view)}</span>
      <span class="glance-link" style="color:${c.link}">${DOMAIN}/help</span>
    </div>
  </div>`;
}

function syncUrl(raw: RawBrand) {
  const p = new URLSearchParams({ c: raw.color.slice(1), l: raw.locale, n: raw.name, g: logoIn.value === "uploaded" || logoIn.value === "generated" ? "2.5" : logoIn.value });
  history.replaceState(null, "", `#${p}`);
}

function readUrl() {
  const p = new URLSearchParams(location.hash.slice(1));
  const c = p.get("c");
  if (c && HEX.test(`#${c}`)) hexIn.value = colorIn.value = `#${c.toLowerCase()}`;
  const l = p.get("l");
  if (l && l in COPY) localeIn.value = l;
  const n = p.get("n");
  if (n) nameIn.value = n.slice(0, 60);
  const g = p.get("g");
  if (g && [...logoIn.options].some((o) => o.value === g && !o.hidden)) logoIn.value = g;
}

async function update() {
  const raw = brandFromInputs();
  const locale = raw.locale;
  // A generated tenant's order links to the tenant's own domain; here every brand lives on DOMAIN, so the link moves
  // with it (the template's link rule would otherwise, rightly, refuse it).
  const order: Receipt = generated
    ? { ...generated.receipt, orderLink: `https://${DOMAIN}/orders/${generated.receipt.orderNumber}` }
    : sampleOrder(locale, DOMAIN);
  hexIn.value = colorIn.value = raw.color;
  document.documentElement.style.setProperty("--brand", raw.color);
  syncUrl(raw);
  const words = { view: COPY[locale].view };

  // Naive: what most white-label code ships. The template refuses it, and says why.
  const naive = naiveBrand(raw);
  const NaiveEmail = receiptEmail(naive) as any;
  const refused = validate(<NaiveEmail {...order} />).diagnostics.filter((d) => d.severity === "error");
  const n = naive.theme.colors as Record<string, string>;
  $("naive").innerHTML = `
    <p class="verdict ${refused.length ? "bad" : "ok"}">${refused.length ? `✗ Refused by Hyper Elements: ${refused.length} error${refused.length > 1 ? "s" : ""}` : "✓ Passes for this colour"}</p>
    <ul class="diags">${refused.map((d) => `<li><code>${d.code}</code> ${esc(d.message.replace(/ \(required by.*$/, ""))}</li>`).join("")}</ul>
    <ul class="pairs">
      ${pairRow("Button text", n.primaryForeground!, n.primary!, 4.5)}
      ${pairRow("Link on page", n.link!, n.surface!, 4.5)}
      ${pairRow("Button edge on card", n.buttonEdge!, "#ffffff", 3)}
    </ul>`;

  // Any Brand: derived, then rendered. render() throws if any rule fails, so a rendered email is a passing one.
  const brand = deriveBrand(raw);
  const c = brand.theme.colors as Record<string, string>;
  $("glance").innerHTML = glance(n, refused.length ? "Naive ✗" : "Naive", words) + glance(c, "Any Brand ✓", words);
  const Email = receiptEmail(brand) as any;
  const Pdf = receiptPdf(brand) as any;
  try {
    const email = await render(<Email {...order} />);
    const doc = await render(<Pdf {...order} />);
    frame.srcdoc = email.html;
    pdfFrame.srcdoc = doc.html;
    $("text").textContent = email.text;
    const theme = {
      name: raw.name,
      locale,
      dir: brand.dir,
      colors: {
        primary: c.primary, primaryForeground: c.primaryForeground, link: c.link, buttonEdge: c.buttonEdge,
        surface: c.surface, border: c.border, foreground: c.foreground, muted: c.muted, background: c.background,
      },
      contrast: {
        buttonText: +contrast(c.primaryForeground!, c.primary!).toFixed(2),
        linkOnPage: +contrast(c.link!, c.surface!).toFixed(2),
        buttonEdge: +contrast(c.buttonEdge!, "#ffffff").toFixed(2),
      },
    };
    const code = `import { render } from "@hyper-elements/react";
import { deriveBrand } from "./src/brand";
import { receiptEmail } from "./src/templates/receipt-email";

// Once per tenant: one colour in, a theme where every pair passes WCAG AA.
const brand = deriveBrand({
  name: ${JSON.stringify(raw.name)},
  color: ${JSON.stringify(raw.color)},
  locale: ${JSON.stringify(locale)},
  domain: ${JSON.stringify(DOMAIN)},
  address: ${JSON.stringify(raw.address)},
});
const Receipt = receiptEmail(brand);

// Per order. render() throws, with diagnostics, if any rule fails.
const { html, text } = await render(<Receipt {...order} />);`;
    current = { emailHtml: email.html, text: email.text, pdfHtml: doc.html, theme: JSON.stringify(theme, null, 2), code };
    $("theme").textContent = current.theme;
    $("code").textContent = code;
    $("derived").innerHTML = `
      <p class="verdict ok">✓ Passes every rule: contrast, text size, language, link text, overflow, link domains</p>
      <ul class="pairs">
        ${pairRow("Button text", c.primaryForeground!, c.primary!, 4.5)}
        ${pairRow("Link on page", c.link!, c.surface!, 4.5)}
        ${pairRow("Button edge on card", c.buttonEdge!, "#ffffff", 3)}
      </ul>`;
  } catch (e: any) {
    const diags = e?.diagnostics?.filter((d: any) => d.severity === "error") ?? [];
    $("derived").innerHTML = `<p class="verdict bad">✗ Refused</p><ul class="diags">${diags.map((d: any) => `<li><code>${d.code}</code> ${esc(d.message)}</li>`).join("") || esc(String(e))}</ul>`;
  }
  $("dir").textContent = `${new Intl.DisplayNames(["en"], { type: "language" }).of(locale)} · ${brand.dir === "rtl" ? "right to left" : "left to right"}`;
}

// ---- Controls --------------------------------------------------------------------------------------------------
let timer = 0;
const soon = () => {
  clearTimeout(timer);
  timer = window.setTimeout(update, 120);
};
const setColor = (c: string) => {
  hexIn.value = colorIn.value = c;
  update();
};
colorIn.addEventListener("input", () => {
  hexIn.value = colorIn.value;
  soon();
});
hexIn.addEventListener("input", () => {
  const v = hexIn.value.startsWith("#") ? hexIn.value : `#${hexIn.value}`;
  if (HEX.test(v)) {
    hexIn.value = v;
    soon();
  }
});
nameIn.addEventListener("input", soon);
localeIn.addEventListener("input", () => {
  if (logoIn.value === "generated") logoIn.value = "2.5";
  generated = undefined;
  soon();
});
logoIn.addEventListener("input", () => {
  if (logoIn.value !== "generated") generated = generated && { ...generated, logo: undefined };
  if (logoIn.value === "uploaded" && !uploaded) fileIn.click();
  else soon();
});

$("presets").innerHTML = PRESETS.map((p) => `<button type="button" class="preset" style="background:${p}" data-c="${p}" aria-label="Use ${p}" title="${p}"></button>`).join("");
$("presets").addEventListener("click", (e) => {
  const c = (e.target as HTMLElement).dataset.c;
  if (c) setColor(c);
});

$("upload").addEventListener("click", () => fileIn.click());
fileIn.addEventListener("change", () => {
  const file = fileIn.files?.[0];
  if (!file) return;
  if (file.size > 2_000_000) return toast("Logo must be under 2 MB");
  const reader = new FileReader();
  reader.onload = () => {
    const src = String(reader.result);
    const img = new window.Image();
    img.onload = () => {
      uploaded = { src, width: img.naturalWidth || 400, height: img.naturalHeight || 100, alt: nameIn.value || "Logo" };
      const opt = logoIn.querySelector<HTMLOptionElement>('option[value="uploaded"]')!;
      opt.hidden = false;
      opt.textContent = `Your logo (${file.name})`;
      logoIn.value = "uploaded";
      toast(`Logo loaded: ${uploaded.width}×${uploaded.height}`);
      update();
    };
    img.onerror = () => toast("That file isn't an image the browser can read");
    img.src = src;
  };
  reader.readAsDataURL(file);
});

$("surprise").addEventListener("click", () => {
  const t = tenant(Math.floor(Math.random() * 1e6), Math.floor(Math.random() * 1000));
  generated = { receipt: t.receipt, logo: t.raw.logo };
  nameIn.value = t.raw.name;
  hexIn.value = colorIn.value = t.raw.color;
  localeIn.value = t.raw.locale;
  const opt = logoIn.querySelector<HTMLOptionElement>('option[value="generated"]')!;
  logoIn.value = t.raw.logo ? "generated" : "none";
  opt.hidden = !t.raw.logo;
  if (!t.raw.logo) generated.logo = undefined;
  update();
  toast(`Tenant from the fuzzer: ${t.raw.name}`);
});

$("share").addEventListener("click", () => copy(location.href, "Link to this brand"));

// Viewer tabs.
const tabs = [...document.querySelectorAll<HTMLButtonElement>("[role=tab]")];
for (const tab of tabs)
  tab.addEventListener("click", () => {
    for (const t of tabs) {
      const on = t === tab;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      $(t.getAttribute("aria-controls")!).hidden = !on;
    }
    $("widths").hidden = tab.id !== "tab-email";
  });
for (const b of document.querySelectorAll<HTMLButtonElement>("[data-width]"))
  b.addEventListener("click", () => {
    frame.style.width = `${b.dataset.width}px`;
    document.querySelectorAll("[data-width]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  });
$("dl-html").addEventListener("click", () => download("receipt-email.html", current.emailHtml, "text/html"));
$("dl-txt").addEventListener("click", () => download("receipt-email.txt", current.text, "text/plain"));
$("print").addEventListener("click", () => {
  const w = window.open(URL.createObjectURL(new Blob([current.pdfHtml], { type: "text/html" })), "_blank");
  w?.addEventListener("load", () => w.print());
});
$("copy-theme").addEventListener("click", () => copy(current.theme, "Theme"));
$("copy-code").addEventListener("click", () => copy(current.code, "Code"));

// ---- Colour map -----------------------------------------------------------------------------------------------
const map = window.COLORMAP;
const grid = $("map");
grid.style.gridTemplateColumns = `repeat(${map.hues}, 1fr)`;
grid.innerHTML = map.cells
  .map((cell) => `<button type="button" class="cell${cell.naive ? " fail" : ""}" style="background:${cell.c}" data-c="${cell.c}" title="${cell.c}${cell.naive ? `: naive fails (${esc(cell.naive)})` : ": naive passes"}. Any Brand passes." aria-label="${cell.c}"></button>`)
  .join("");
const failing = map.cells.filter((c) => c.naive).length;
$("map-count").textContent = String(map.cells.length);
const showMode = (mode: "naive" | "anybrand") => {
  grid.dataset.mode = mode;
  document.querySelectorAll<HTMLButtonElement>("[data-mode]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === mode)));
  $("map-caption").innerHTML =
    mode === "naive"
      ? `<strong class="bad-t">${failing} of ${map.cells.length}</strong> colours are refused with the naive approach (struck through).`
      : `<strong class="ok-t">0 of ${map.cells.length}</strong> colours fail with Any Brand.`;
};
document.querySelectorAll<HTMLButtonElement>("[data-mode]").forEach((b) => b.addEventListener("click", () => showMode(b.dataset.mode as "naive" | "anybrand")));
showMode("naive");
grid.addEventListener("click", (e) => {
  const c = (e.target as HTMLElement).dataset.c;
  if (!c) return;
  setColor(c);
  $("try").scrollIntoView({ behavior: "smooth" });
  toast(`Trying ${c}`);
});

// ---- Start ----------------------------------------------------------------------------------------------------
const displayNames = new Intl.DisplayNames(["en"], { type: "language" });
localeIn.innerHTML = (Object.keys(COPY) as Locale[])
  .map((l) => {
    const en = displayNames.of(l)!;
    const own = new Intl.DisplayNames([l], { type: "language" }).of(l)!;
    return `<option value="${l}">${en === own ? en : `${en} · ${own}`}</option>`;
  })
  .join("");
localeIn.value = "en";
readUrl();
update();
