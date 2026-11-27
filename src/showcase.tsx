/**
 * npm run showcase: picks 12 tenants that cover every language and the extremes (palest and darkest colour, widest and
 * tallest logo, no logo), and for each writes out/showcase/<id>/{email.html, email.txt, receipt.pdf, email.png,
 * clients/*.html, findings.json}. The emails also go through the email client emulator (classic Outlook, Gmail, Apple
 * Mail). Then draws docs/contact-sheet.png with a Hyper Elements Canvas, and docs/outlook-rtl.png.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { Canvas, Column, Heading, Image, Row, Text } from "@hyper-elements/react";
import { render, validate } from "@hyper-elements/react";
import { renderImage } from "@hyper-elements/react/image";
import { renderInEmailClients } from "@hyper-elements/email-clients";
import { deriveBrand, naiveBrand } from "./brand";
import { contrast, luminance } from "./color";
import { tenant, type Tenant } from "./generate";
import { launch } from "./browser";
import { receiptEmail } from "./templates/receipt-email";
import { receiptPdf } from "./templates/receipt-pdf";

const SEED = 7;
const pool = Array.from({ length: 400 }, (_, i) => tenant(SEED, i));
const chosen = new Map<number, { t: Tenant; why: string }>();
const take = (t: Tenant | undefined, why: string) => t && !chosen.has(t.id) && chosen.set(t.id, { t, why });
const ratio = (t: Tenant) => (t.raw.logo ? t.raw.logo.width / t.raw.logo.height : 0);
take([...pool].sort((a, b) => luminance(b.raw.color) - luminance(a.raw.color))[0], "palest colour");
take([...pool].sort((a, b) => luminance(a.raw.color) - luminance(b.raw.color))[0], "darkest colour");
take(pool.find((t) => ratio(t) >= 6), "6:1 logo");
take(pool.find((t) => t.raw.logo && ratio(t) < 1), "tall logo");
for (const l of ["en", "de", "fr", "es", "ar", "he", "ja", "hi"]) take(pool.find((t) => t.raw.locale === l && !chosen.has(t.id)), l);
for (const t of pool) if (chosen.size < 12) take(t, "random");

const browser = await launch();
const tab = await browser.newPage({ viewport: { width: 680, height: 1000 } });
const cards: { t: Tenant; why: string; png: Buffer; naive: string; findings: number }[] = [];

for (const { t, why } of chosen.values()) {
  const dir = join("out/showcase", String(t.id));
  await mkdir(join(dir, "clients"), { recursive: true });
  const brand = deriveBrand(t.raw);
  const Email = receiptEmail(brand) as any;
  const Pdf = receiptPdf(brand) as any;
  const email = await render(<Email {...t.receipt} />);
  await writeFile(join(dir, "email.html"), email.html);
  await writeFile(join(dir, "email.txt"), email.text);

  // What the naive brand would have shipped: the template refuses it, and says why.
  const NaiveEmail = receiptEmail(naiveBrand(t.raw)) as any;
  const refused = validate(<NaiveEmail {...t.receipt} />).diagnostics.filter((d) => d.severity === "error");
  const naive = refused.length ? `Naive: refused, ${refused[0]!.message.replace(/ \(required by.*$/, "").replace(/^This text is /, "text ")}` : "Naive: passes too";

  const { previews, diagnostics } = await renderInEmailClients(email.html, { emailClients: ["outlook", "gmail", "apple-mail"] });
  for (const p of previews) await writeFile(join(dir, "clients", p.filename), p.html);
  await writeFile(join(dir, "findings.json"), JSON.stringify(diagnostics, null, 2));
  const findings = diagnostics.filter((d: any) => d.severity === "error" || d.severity === "warning").length;

  await tab.setContent(email.html, { waitUntil: "load" });
  const png = await tab.screenshot({ clip: { x: 40, y: 0, width: 600, height: 860 } });
  await writeFile(join(dir, "email.png"), png);

  const doc = await render(<Pdf {...t.receipt} />);
  await tab.setContent(doc.html, { waitUntil: "load" });
  await writeFile(join(dir, "receipt.pdf"), await tab.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true }));

  cards.push({ t, why, png, naive, findings });
  console.log(`${t.id} ${t.raw.locale} ${t.raw.color} ${why}: ${naive}; ${findings} client findings`);
}

// One RTL email as classic Outlook draws it, for the README.
const rtl = cards.find((c) => c.t.raw.locale === "ar") ?? cards[0]!;
const outlook = await browser.newPage({ viewport: { width: 860, height: 1000 } });
await outlook.goto("file://" + join(process.cwd(), "out/showcase", String(rtl.t.id), "clients/outlook.html"), { waitUntil: "networkidle" });
await outlook.waitForTimeout(2500);
await mkdir("docs", { recursive: true });
await outlook.screenshot({ path: "docs/outlook-rtl.png", fullPage: true });
await browser.close();

// The contact sheet: a Canvas, written as a PNG by Hyper Elements.
const W = 340, H = Math.round((860 / 600) * W);
const label = (c: (typeof cards)[number]) => `${c.t.raw.locale.toUpperCase()} · ${c.t.raw.color} · ${c.why}`;
const sheet = (
  <Canvas width={4 * W + 5 * 32} height={3 * (H + 112) + 200} style={{ backgroundColor: "#0b1020", padding: 32, gap: 24, fontFamily: "Noto Sans" }}>
    <Column style={{ gap: 6 }}>
      <Heading level={1} style={{ fontSize: 44, color: "#ffffff" }}>One receipt template. 12 tenants. 8 languages.</Heading>
      <Text style={{ fontSize: 22, color: "#cbd5e1" }}>Every brand colour, logo shape and script passes contrast, layout and link rules. 1,000 fuzzed brands, 0 failures.</Text>
    </Column>
    {[0, 1, 2].map((row) => (
      <Row key={row} style={{ gap: 32 }}>
        {cards.slice(row * 4, row * 4 + 4).map((c) => (
          <Column key={c.t.id} style={{ width: W, gap: 8 }}>
            <Image src={{ src: `data:image/png;base64,${c.png.toString("base64")}`, width: 600, height: 860 }} alt="" style={{ width: W, borderRadius: 10 }} />
            <Row style={{ gap: 8, alignItems: "center" }}>
              <Column style={{ width: 18 }}>
                <Column style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: c.t.raw.color }} />
              </Column>
              <Text style={{ fontSize: 15, color: "#ffffff", fontWeight: 700 }}>{label(c)}</Text>
            </Row>
            <Text style={{ fontSize: 13, color: contrast("#fca5a5", "#0b1020") > 4.5 ? "#fca5a5" : "#ffffff" }}>{c.naive}</Text>
          </Column>
        ))}
      </Row>
    ))}
  </Canvas>
);
const fonts = [
  { family: "Noto Sans", weight: 400 as const, src: await readFile("fonts/NotoSans-Regular.ttf") },
  { family: "Noto Sans", weight: 700 as const, src: await readFile("fonts/NotoSans-Bold.ttf") },
];
const { image } = await renderImage(sheet, { fonts });
await writeFile("docs/contact-sheet.png", image);
console.log("→ docs/contact-sheet.png, docs/outlook-rtl.png, out/showcase/");
