# Any Brand

**A white-label receipt template that survives any customer's brand. Proven against 1,000 of them.**

**Live playground: [any-brand.vercel.app](https://any-brand.vercel.app).** Hyper Elements renders and validates the receipt in your browser as you type, with no server:

- Pick any colour, one of 8 languages, a logo shape, or **upload your own logo**, and see what the naive approach gets refused for, side by side with what Any Brand derives.
- Tabs for the **email** (desktop and phone), **plain text**, **printable PDF**, the derived **theme** JSON, and the **code** to use it, with downloads.
- **Surprise me** loads a random tenant from the fuzzer, and **Copy link** shares your exact brand.
- A **colour map** of 288 brand colours, checked with `validate()` at build time: the naive approach fails 181, Any Brand 0. Click any one to try it.

If you run a platform (a shop builder, a booking tool, a CRM), you send emails on behalf of thousands of customers, each in their own brand. They pick the colour, upload the logo and choose the language. Then one picks yellow, and white button text becomes unreadable. Another uploads a 6:1 logo, writes in Arabic, or has a 40-character company name.

Any Brand is a [Hyper Elements](https://github.com/hyper-elements/hyper-elements) template pack (an order receipt email and its PDF) built for exactly that. It takes a brand the way a customer gives it (a name, **one colour**, a logo of any shape, a language) and derives everything else so that every combination passes. Then it proves it: a fuzzer generates 1,000 random tenants and runs every design through Hyper Elements' checks.

![12 tenants, 8 languages, one template](docs/contact-sheet.png)

*The same template for 12 generated tenants: the palest and darkest colours, a 6:1 logo, a tall logo, no logo, and all 8 languages, including Arabic and Hebrew (right to left), Japanese and Hindi. Under each card: what the usual white-label approach would have shipped. Drawn by a Hyper Elements `Canvas`.*

## The result

| 1,000 generated tenants, email + PDF each | Brands failing |
| --- | ---: |
| Naive white-label (brand colour as given, white text on it, brand colour as link) | **604 (60.4%)** |
| **Any Brand** | **0** |

The same holds for seeds 1, 2, 3, 7 and 42: about 60% naive failures every time, 0 with Any Brand. The full breakdown is in [`out/fuzz/REPORT.md`](out/fuzz/REPORT.md).

**The fuzzer caught bugs in my own code.** My first version tuned the link colour against the white card, but links also sit on the tinted page behind it. That failed 33% of brands. On some mid-tone colours, neither white nor my soft near-black reached 4.5:1. Both are fixed, with comments in [`src/brand.ts`](src/brand.ts). Without the fuzzer, both would have shipped.

## How it works

```text
customer's brand: name, #ffd400, logo (any shape), "ar"
        │
        ▼  deriveBrand()   src/brand.ts
theme:  button text  #101828 on #ffd400    12.40:1   (white would be 1.43:1)
        link         #8a7300 on #fffcf0     4.51:1   (hue kept, darkened until it reads)
        button edge  #aa8d00 on #ffffff     3.22:1   (WCAG 1.4.11: a pale button gets an outline)
        logo fitted into 168×44, direction rtl, copy in Arabic
        │
        ▼  receiptEmail(brand), receiptPdf(brand)   Hyper Elements template()
email HTML + plain text, PDF, all checked: contrast, text size, lang, link text, overflow, link domains
```

1. **Derive** (`src/brand.ts`, `src/color.ts`). Text on the brand colour uses whichever of white, near-black or black reaches 4.5:1. The link keeps the brand's hue but is darkened until it reads on the darkest background it sits on. A pale button gets an outline at 3:1. Surfaces and borders are tints of the brand. Logos of any shape are fitted into one box.
2. **Template** (`src/templates/`). Each is `template()` with typed fields (order number pattern, customer name up to 60 characters in any script, 1–12 line items, currency) and rules. Fixed words come from the template in the tenant's language (`src/copy.ts`, 8 languages). Money and dates are formatted with `Intl` in that language.
3. **Prove** (`src/fuzz.tsx`). Seeded random tenants (`src/generate.ts`) aim at what breaks white-label templates:
   - every hue, skewed to very pale and very dark colours
   - logos from 0.6:1 to 6:1, or none at all
   - names from "Ox" to "Donaudampfschifffahrtsgesellschaft"
   - all 8 languages, with customers and products in each

   Every design runs through `validate()`, plus an independent audit of every colour pair, including the button's edge, which no text rule sees.

## How Hyper Elements is used

| Need | Hyper Elements |
| --- | --- |
| One template, any brand | `template()` with typed `fields`, made per tenant: `receiptEmail(brand)` |
| Brand as data | `defineTheme()` and `token()`: no colour is hard-coded in a template |
| Catch unreadable colours on the laid-out design | `@hyper-elements/lint` `contrast` rule, required by the template's `rules` |
| Other quality rules | lint `text-size`, `lang`, `link-text`, `preview-text`, and core `layout/overflow` |
| A tenant can only link to its own domain | `rules.links: { domains: [tenant.domain, "*." + tenant.domain], tags: "deny" }` |
| Right to left | `dir` and `lang` on the `Email` and `Document` roots |
| Email and PDF from the same fields | `Email` and `Document` roots, rendered with `render()` |
| Machine-readable failures for the fuzzer | `validate()` diagnostics with `code`, `path` and `message` |
| Outlook, Gmail and Apple Mail | `@hyper-elements/email-clients` `renderInEmailClients()`: all 12 showcase emails, 0 errors or warnings |
| The contact sheet | `Canvas` rendered to PNG with `renderImage()` |

Every naive failure in the report was caught by Hyper Elements' own `email/lint-contrast` rule on the rendered design. The audit only adds the checks no text rule covers.

### Classic Outlook, right to left

The Arabic tenant's email as the emulator draws it in classic Outlook. Note the outline the pale mint button gets automatically:

![Arabic receipt in classic Outlook](docs/outlook-rtl.png)

## Run it

Node.js 20 or later. Screenshots and PDFs need Chrome or Chromium; it's found automatically, or set `CHROME_PATH`.

```bash
npm install
npm run fuzz                      # 1,000 tenants × email + PDF; exits 1 if any derived brand fails
npm run fuzz -- --brands 5000 --seed 42
npm run showcase                  # 12 tenants → out/showcase/<id>/ (email, text, PDF, client previews) + docs/
npm run try -- --name "Sunny Bakery" --color "#ffd400" --locale ar
npm run typecheck
npm run site                      # the playground → site/dist (deployed to Vercel from vercel.json)
```

### Try your own brand

```bash
npm run try -- --name "Your Shop" --color "#00c2a8" --locale de --logo ./logo.png --domain yourshop.com
```

It prints what the naive approach gets wrong for your colour and the colours Any Brand derives, with their contrast. It writes the email, a screenshot and the PDF to `out/try/`.

```text
Naive white-label: refused
  ✗ This text is 1.43:1 against its background (#ffffff on #ffd400): body text needs 4.5:1
  ✗ This text is 1.3:1 against its background (#ffd400 on #f4f4f5): body text needs 4.5:1

Any Brand derives:
  button text  #101828 on #ffd400  12.40:1
  link         #8a7300 on #fffcf0  4.51:1
  button edge  #aa8d00 on #ffffff  3.22:1
```

### Use it in a platform

```tsx
import { render } from "@hyper-elements/react";
import { deriveBrand } from "./src/brand";
import { receiptEmail } from "./src/templates/receipt-email";

const Receipt = receiptEmail(deriveBrand(tenant)); // once per tenant, cache it
const { html, text } = await render(<Receipt {...order} />); // throws, with diagnostics, if anything fails
```

## Files

```text
src/color.ts             WCAG luminance and contrast, mixing, darkening to a target
src/brand.ts             deriveBrand() and the naive baseline
src/copy.ts              fixed words in 8 languages, Intl money and dates
src/fields.ts            the receipt's fields, shared by email and PDF
src/templates/           receipt-email.tsx, receipt-pdf.tsx
src/generate.ts          seeded tenant generator
src/fuzz.tsx             the proof, and CI (.github/workflows/fuzz.yml)
src/showcase.tsx         12 tenants, email client previews, contact sheet
src/try.tsx              your own brand
site/                    the live playground: Hyper Elements bundled for the browser
fonts/                   Noto Sans (SIL OFL), for the contact sheet
```

## Notes

- Generated tenants use SVG `data:` logos so the fuzzer runs offline. In production, give a logo an `https` URL: Gmail doesn't show `data:` images in email.
- Lint's `contrast` rule runs on Emails and Pages, not Documents. The PDF uses the same derived theme as the email, and the fuzzer's colour audit covers it.
- Built with `@hyper-elements/react` 0.5.2. The `template()` API needs 0.5 or later.

MIT licensed.
