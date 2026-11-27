/**
 * npm run try -- --name "Sunny Bakery" --color "#ffd400" --locale ar [--logo logo.png] [--domain sunny.example]
 *
 * Your own brand through the same templates: prints what the naive approach would get wrong, the colours Any Brand
 * derives and their contrast, then writes out/try/{email.html, email.txt, email.png, receipt.pdf}.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { extname } from "node:path";
import { render, validate } from "@hyper-elements/react";
import { deriveBrand, naiveBrand, type RawBrand } from "./brand";
import { contrast } from "./color";
import type { Locale } from "./copy";
import { sampleReceipt } from "./fields";
import { launch } from "./browser";
import { receiptEmail } from "./templates/receipt-email";
import { receiptPdf } from "./templates/receipt-pdf";

const args = process.argv.slice(2);
const arg = (n: string) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : undefined);
const color = arg("color") ?? "#ffd400";
if (!/^#[0-9a-f]{6}$/i.test(color)) throw new Error("--color must be a 6-digit hex colour, e.g. #ffd400");
const locale = (arg("locale") ?? "en") as Locale;
const domain = arg("domain") ?? "shop.example";
const name = arg("name") ?? "Sunny Bakery";

let logo: RawBrand["logo"];
const logoPath = arg("logo");
if (logoPath) {
  const bytes = await readFile(logoPath);
  const type = extname(logoPath).toLowerCase() === ".png" ? "png" : "jpeg";
  // PNG size from its header; JPEG callers pass --logo-size WxH.
  const [w, h] = type === "png" ? [bytes.readUInt32BE(16), bytes.readUInt32BE(20)] : (arg("logo-size") ?? "400x100").split("x").map(Number);
  logo = { src: `data:image/${type};base64,${bytes.toString("base64")}`, width: w!, height: h!, alt: name };
}
const raw: RawBrand = { name, color, locale, domain, address: arg("address") ?? "1 Main Street", logo };
const receipt = { ...sampleReceipt, orderLink: `https://${domain}/orders/A-10482` };

const NaiveEmail = receiptEmail(naiveBrand(raw)) as any;
const naive = validate(<NaiveEmail {...receipt} />).diagnostics.filter((d) => d.severity === "error");
console.log(naive.length ? `Naive white-label: refused\n${naive.map((d) => `  ✗ ${d.message}`).join("\n")}` : "Naive white-label: passes");

const brand = deriveBrand(raw);
const c = brand.theme.colors as Record<string, string>;
console.log(`\nAny Brand derives:`);
for (const [what, fg, bg] of [["button text", c.primaryForeground, c.primary], ["link", c.link, c.surface], ["button edge", c.buttonEdge, "#ffffff"]] as const)
  console.log(`  ${what.padEnd(12)} ${fg} on ${bg}  ${contrast(fg!, bg!).toFixed(2)}:1`);

const Email = receiptEmail(brand) as any;
const Pdf = receiptPdf(brand) as any;
const email = await render(<Email {...receipt} />);
await mkdir("out/try", { recursive: true });
await writeFile("out/try/email.html", email.html);
await writeFile("out/try/email.txt", email.text);
const browser = await launch();
const tab = await browser.newPage({ viewport: { width: 680, height: 1000 } });
await tab.setContent(email.html, { waitUntil: "load" });
await tab.screenshot({ path: "out/try/email.png", fullPage: true });
await tab.setContent((await render(<Pdf {...receipt} />)).html, { waitUntil: "load" });
await writeFile("out/try/receipt.pdf", await tab.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true }));
await browser.close();
console.log("\n✓ passes every rule → out/try/email.html, email.png, receipt.pdf");
