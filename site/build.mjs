// npm run site: bundles the playground (Hyper Elements running in the browser) and writes the static site to site/dist.
import { build } from "esbuild";
import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises";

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

const report = JSON.parse(await readFile("out/fuzz/report.json", "utf8"));
const pct = (n) => `${((100 * n) / report.brands).toFixed(1)}%`;
const keys = [...new Set([...Object.keys(report.naive.by), ...Object.keys(report.derived.by)])].sort((a, b) => (report.naive.by[b] ?? 0) - (report.naive.by[a] ?? 0));
const table = `<table>
  <thead><tr><th>Check (brands failing, of ${report.brands.toLocaleString("en")})</th><th class="n">Naive</th><th class="n">Any Brand</th></tr></thead>
  <tbody>
    <tr><td><strong>Any check</strong></td><td class="n"><strong>${report.naive.failed} (${pct(report.naive.failed)})</strong></td><td class="n"><strong>${report.derived.failed}</strong></td></tr>
    ${keys.map((k) => `<tr><td><code>${k}</code></td><td class="n">${report.naive.by[k] ?? 0}</td><td class="n">${report.derived.by[k] ?? 0}</td></tr>`).join("\n    ")}
  </tbody>
</table>`;
const html = (await readFile("site/index.html", "utf8")).replace("{{REPORT_TABLE}}", table).replace("{{NAIVE_PCT}}", pct(report.naive.failed));
await writeFile(`${out}/index.html`, html);
for (const f of ["contact-sheet.png", "outlook-rtl.png"]) await copyFile(`docs/${f}`, `${out}/${f}`);
console.log(`site → ${out}`);
