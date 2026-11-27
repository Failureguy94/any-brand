/**
 * A white-label order receipt email. One template, any tenant's brand: `receiptEmail(brand)` makes it.
 * Locked: the layout, the order of sections, every fixed word (in the tenant's language), the footer.
 * Open: the order's fields. Checked: contrast, text size, link text, language, overflow, and links only to the tenant's domain.
 */
import { Button, Column, Divider, Email, Heading, Image, Link, Row, Table, TableCell, TableRow, Text, token } from "@hyper-elements/react";
import { template } from "@hyper-elements/react/template";
import { lint } from "@hyper-elements/lint";
import type { Brand } from "../brand";
import { COPY, longDate, money } from "../copy";
import { receiptFields, sampleReceipt } from "../fields";

export function receiptEmail(brand: Brand) {
  const t = COPY[brand.locale];
  const end = brand.dir === "rtl" ? "left" : "right";
  const start = brand.dir === "rtl" ? "right" : "left";
  const small = { fontSize: token("fontSizes.small"), color: token("colors.muted") } as const;
  return template({
    id: "anybrand.ReceiptEmail",
    version: "1.0.0",
    label: "Order receipt email (white-label)",
    description: "An order receipt in any tenant's brand and language: logo or wordmark, the items, totals, payment, address and one button",
    root: "Email",
    fields: receiptFields,
    rules: {
      plugins: { lint: lint({ kind: "transactional" }) },
      require: { lint: ["preview-text", "link-text", "contrast", "text-size", "lang"], core: ["layout/overflow"] },
      links: { domains: [brand.domain, `*.${brand.domain}`], tags: "deny" },
    },
    example: { ...sampleReceipt, orderLink: `https://${brand.domain}/orders/A-10482` },
    render: (v) => {
      const fmt = (n: number) => money(n, v.currency, brand.locale);
      const subtotal = v.items.reduce((s, i) => s + i.price, 0);
      const total = subtotal + (v.shipping ?? 0) + (v.tax ?? 0);
      const line = (label: string, amount: number, strong = false) => (
        <TableRow>
          <TableCell style={{ textAlign: start, fontWeight: strong ? 700 : 400 }}>{label}</TableCell>
          <TableCell style={{ textAlign: end, fontWeight: strong ? 700 : 400 }}>{fmt(amount)}</TableCell>
        </TableRow>
      );
      return (
        <Email
          width={600}
          title={`${brand.name}: ${t.order} ${v.orderNumber}`}
          previewText={`${t.intro} ${t.total}: ${fmt(total)}`}
          lang={brand.locale}
          dir={brand.dir}
          theme={brand.theme}
          style={{ backgroundColor: token("colors.surface"), fontSize: token("fontSizes.body"), lineHeight: token("lineHeights.body") }}
        >
          <Column style={{ padding: [token("spacing.xl"), token("spacing.md")], gap: token("spacing.lg") }}>
            <Column style={{ padding: [0, token("spacing.sm")] }}>
              {brand.logo ? (
                <Image src={{ src: brand.logo.src, width: brand.logo.width, height: brand.logo.height }} alt={brand.logo.alt} style={{ width: brand.logo.width }} />
              ) : (
                <Text style={{ fontSize: 22, fontWeight: 700, color: token("colors.foreground") }}>{brand.name}</Text>
              )}
            </Column>
            <Column
              style={{
                backgroundColor: token("colors.background"),
                borderRadius: token("radii.md"),
                border: { width: 1, style: "solid", color: token("colors.border") },
                padding: token("spacing.xl"),
                gap: token("spacing.lg"),
              }}
            >
              <Column style={{ gap: token("spacing.sm") }}>
                <Heading level={1} field="customer">{t.thanks(v.customer)}</Heading>
                <Text style={{ color: token("colors.muted") }}>{t.intro}</Text>
              </Column>

              <Row style={{ gap: token("spacing.md") }}>
                <Column style={{ gap: 2 }}>
                  <Text style={small}>{t.order}</Text>
                  <Text field="orderNumber" style={{ fontWeight: 700 }}>{v.orderNumber}</Text>
                </Column>
                <Column style={{ gap: 2 }}>
                  <Text style={small}>{t.placed}</Text>
                  <Text field="date" style={{ fontWeight: 700 }}>{longDate(v.date, brand.locale)}</Text>
                </Column>
              </Row>

              <Table style={{ cellPadding: [10, 0], rowBorder: { width: 1, style: "solid", color: token("colors.border") } }}>
                <TableRow header>
                  <TableCell style={{ ...small, textAlign: start }}>{t.item}</TableCell>
                  <TableCell style={{ ...small, textAlign: end }}>{t.price}</TableCell>
                </TableRow>
                {v.items.map((item, i) => (
                  <TableRow key={i}>
                    <TableCell field={`items[${i}].name`} style={{ textAlign: start }}>
                      {item.quantity > 1 ? `${item.name} × ${item.quantity}` : item.name}
                    </TableCell>
                    <TableCell field={`items[${i}].price`} style={{ textAlign: end }}>{fmt(item.price)}</TableCell>
                  </TableRow>
                ))}
                {line(t.subtotal, subtotal)}
                {(v.shipping ?? 0) > 0 && line(t.shipping, v.shipping!)}
                {(v.tax ?? 0) > 0 && line(t.tax, v.tax!)}
                {line(t.total, total, true)}
              </Table>

              <Row style={{ gap: token("spacing.md") }}>
                <Column style={{ gap: 2 }}>
                  <Text style={small}>{t.paidWith}</Text>
                  <Text field="paymentMethod">{v.paymentMethod}</Text>
                </Column>
                {(v.shipTo?.length ?? 0) > 0 && (
                  <Column style={{ gap: 2 }}>
                    <Text style={small}>{t.shipTo}</Text>
                    {v.shipTo!.map((l, i) => (
                      <Text key={i} field={`shipTo[${i}]`}>{l}</Text>
                    ))}
                  </Column>
                )}
              </Row>

              <Button
                href={v.orderLink}
                style={{
                  backgroundColor: token("colors.primary"),
                  color: token("colors.primaryForeground"),
                  borderRadius: token("radii.sm"),
                  border: { width: 2, style: "solid", color: token("colors.buttonEdge") },
                }}
              >
                {t.view}
              </Button>
            </Column>

            <Column style={{ padding: [0, token("spacing.sm")], gap: token("spacing.xs") }}>
              <Divider />
              <Text style={{ ...small, textAlign: "center" }}>
                {t.help} <Link href={`https://${brand.domain}/help`} style={{ color: token("colors.link") }}>{brand.domain}/help</Link>
              </Text>
              <Text style={{ ...small, textAlign: "center" }}>{t.why(brand.name)}</Text>
              <Text style={{ ...small, textAlign: "center" }}>{brand.name} · {brand.address}</Text>
            </Column>
          </Column>
        </Email>
      );
    },
  });
}
