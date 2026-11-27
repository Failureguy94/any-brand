/**
 * npm run fuzz [-- --brands 1000 --seed 7]
 *
 * Generates N tenants and checks each one's receipt, email and PDF, twice: once with the colours as most white-label
 * code uses them (naive), once with Any Brand's derivation. Each design goes through Hyper Elements' validate(): the
 * template's field rules, layout/overflow, the lint plugin's contrast, text-size, link-text and lang rules, and the link
 * domain allowlist. An independent colour audit checks every colour pair the theme uses, including the button's edge
 * (WCAG 1.4.11), which no text rule sees. Writes out/fuzz/report.json and out/fuzz/REPORT.md. Exit 1 if any derived
 * brand fails.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { validate } from "@hyper-elements/react";
import { deriveBrand, naiveBrand, type Brand } from "./brand";
import { contrast } from "./color";
import { tenant, type Tenant } from "./generate";
import { receiptEmail } from "./templates/receipt-email";
import { receiptPdf } from "./templates/receipt-pdf";

const args = process.argv.slice(2);
const opt = (n: string, d: number) => (args.includes(`--${n}`) ? Number(args[args.indexOf(`--${n}`) + 1]) : d);
const N = opt("brands", 1000);
const SEED = opt("seed", 7);

/** Every text-on-background pair the templates draw, and the button's edge on its card. */
function audit(b: Brand) {
  const c = b.theme.colors as Record<string, string>;
  const pairs: [string, string, string, number][] = [
    ["button text", c.primaryForeground!, c.primary!, 4.5],
    ["link on card", c.link!, "#ffffff", 4.5],
    ["link on page", c.link!, c.surface!, 4.5],
    ["muted text on page", c.muted!, c.surface!, 4.5],
    ["body text on page", c.foreground!, c.surface!, 4.5],
    ["button edge on card", c.buttonEdge!, "#ffffff", 3],
  ];
  return pairs.filter(([, fg, bg, min]) => contrast(fg, bg) < min).map(([name, fg, bg, min]) => `${name}: ${contrast(fg, bg).toFixed(2)}:1 (${fg} on ${bg}, needs ${min}:1)`);
}

type Result = { id: number; failed: boolean; codes: string[]; audit: string[] };

function check(t: Tenant, mode: "naive" | "derived"): Result {
  const brand = mode === "naive" ? naiveBrand(t.raw) : deriveBrand(t.raw);
  const codes: string[] = [];
  for (const make of [receiptEmail, receiptPdf]) {
    const T = make(brand) as any;
    const r = validate(<T {...t.receipt} />);
    for (const d of r.diagnostics) if (d.severity === "error") codes.push(d.code);
  }
  const a = audit(brand);
  return { id: t.id, failed: codes.length > 0 || a.length > 0, codes, audit: a };
}

const started = Date.now();
const tenants = Array.from({ length: N }, (_, i) => tenant(SEED, i));
const results = { naive: [] as Result[], derived: [] as Result[] };
for (const t of tenants) {
  results.naive.push(check(t, "naive"));
  results.derived.push(check(t, "derived"));
}

const tally = (rs: Result[]) => {
  const by: Record<string, number> = {};
  for (const r of rs) {
    for (const c of new Set(r.codes)) by[c] = (by[c] ?? 0) + 1;
    for (const a of new Set(r.audit.map((x) => `audit: ${x.split(":")[0]}`))) by[a] = (by[a] ?? 0) + 1;
  }
  return { failed: rs.filter((r) => r.failed).length, by };
};
const naive = tally(results.naive);
const derived = tally(results.derived);
const locales = tenants.reduce<Record<string, number>>((m, t) => ((m[t.raw.locale] = (m[t.raw.locale] ?? 0) + 1), m), {});
const pct = (n: number) => `${((100 * n) / N).toFixed(1)}%`;

await mkdir("out/fuzz", { recursive: true });
await writeFile(
  "out/fuzz/report.json",
  JSON.stringify({ seed: SEED, brands: N, locales, naive, derived, failures: { naive: results.naive.filter((r) => r.failed), derived: results.derived.filter((r) => r.failed) } }, null, 2),
);
const rows = [...new Set([...Object.keys(naive.by), ...Object.keys(derived.by)])].sort((a, b) => (naive.by[b] ?? 0) - (naive.by[a] ?? 0));
const md = `# Brand fuzz report

Seed ${SEED} · ${N} generated tenants · 2 templates each (email, PDF) · ${Object.entries(locales).map(([l, n]) => `${l} ${n}`).join(", ")}

| | Brands failing | Share |
| --- | ---: | ---: |
| Naive (brand colour as given, white text on it) | ${naive.failed} | ${pct(naive.failed)} |
| **Any Brand (derived)** | **${derived.failed}** | **${pct(derived.failed)}** |

| Check | Naive | Any Brand |
| --- | ---: | ---: |
${rows.map((k) => `| \`${k}\` | ${naive.by[k] ?? 0} | ${derived.by[k] ?? 0} |`).join("\n")}
`;
await writeFile("out/fuzz/REPORT.md", md);
console.log(md);
console.log(`${N * 4} designs validated in ${((Date.now() - started) / 1000).toFixed(1)}s`);
process.exit(derived.failed > 0 ? 1 : 0);
