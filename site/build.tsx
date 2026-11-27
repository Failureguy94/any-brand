/**
 * npm run site: bundles the playground (Hyper Elements running in the browser), computes the colour map with
 * validate(), and writes the static site to site/dist. Fails if any colour on the map fails with Any Brand.
 */
import { build } from "esbuild";
import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { validate } from "@hyper-elements/react";
import { deriveBrand, naiveBrand, type RawBrand } from "../src/brand";
import { sampleOrder } from "../src/samples";
import { receiptEmail } from "../src/templates/receipt-email";

const out = "site/dist";
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await build({
  entryPoints: ["site/app.tsx"],
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  jsx: "automatic",
  minify: true,
  define: { "process.env.NODE_ENV": '"production"' },
  outfile: `${out}/app.js`,
  logLevel: "warning",
});

// The colour map: 24 hues × 12 lightness steps, each checked with Hyper Elements, naive and derived.
const hsl = (h: number, s: number, l: number) => {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return "#" + [f(0), f(8), f(4)].map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("");
};
const HUES = 24, ROWS = 12;
const order = sampleOrder("en", "shop.example");
const cells: { c: string; naive: string | null }[] = [];
for (let row = 0; row < ROWS; row++) {
  const l = 0.93 - (row * (0.93 - 0.1)) / (ROWS - 1);
  for (let h = 0; h < HUES; h++) {
    const c = hsl(h * (360 / HUES), 0.9, l);
    const raw: RawBrand = { name: "Shop", color: c, locale: "en", domain: "shop.example", address: "1 Main Street" };
    const errs = (b: ReturnType<typeof deriveBrand>) => {
      const T = receiptEmail(b) as any;
      return validate(<T {...order} />).diagnostics.filter((d) => d.severity === "error");
    };
    const derived = errs(deriveBrand(raw));
    if (derived.length) throw new Error(`Any Brand fails ${c}: ${derived.map((d) => d.message).join("; ")}`);
    const naive = errs(naiveBrand(raw));
    cells.push({ c, naive: naive.length ? naive[0]!.message.replace(/ \(required by.*$/, "").replace(/^This text is /, "") : null });
  }
}
const colormap = { hues: HUES, rows: ROWS, cells };

const report = JSON.parse(await readFile("out/fuzz/report.json", "utf8"));
const pct = (n: number) => `${((100 * n) / report.brands).toFixed(1)}%`;
const keys = [...new Set([...Object.keys(report.naive.by), ...Object.keys(report.derived.by)])].sort((a, b) => (report.naive.by[b] ?? 0) - (report.naive.by[a] ?? 0));
const table = `<table>
  <thead><tr><th>Check (brands failing, of ${report.brands.toLocaleString("en")})</th><th class="n">Naive</th><th class="n">Any Brand</th></tr></thead>
  <tbody>
    <tr><td><strong>Any check</strong></td><td class="n"><strong>${report.naive.failed} (${pct(report.naive.failed)})</strong></td><td class="n"><strong>${report.derived.failed}</strong></td></tr>
    ${keys.map((k) => `<tr><td><code>${k}</code></td><td class="n">${report.naive.by[k] ?? 0}</td><td class="n">${report.derived.by[k] ?? 0}</td></tr>`).join("\n    ")}
  </tbody>
</table>`;
const html = (await readFile("site/index.html", "utf8"))
  .replace("{{REPORT_TABLE}}", table)
  .replace("{{NAIVE_PCT}}", pct(report.naive.failed))
  .replace("{{COLORMAP}}", JSON.stringify(colormap).replace(/</g, "\\u003c"));
await writeFile(`${out}/index.html`, html);
for (const f of ["contact-sheet.png", "outlook-rtl.png"]) await copyFile(`docs/${f}`, `${out}/${f}`);
console.log(`site → ${out} (colour map: ${cells.filter((c) => c.naive).length}/${cells.length} naive failures, 0 Any Brand)`);
