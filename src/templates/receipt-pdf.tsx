/** The same receipt as an A4 PDF, for download or accounting: same fields, same brand derivation, same rules. */
import { Column, Document, Heading, Image, Link, PageFooter, PageNumber, Row, Table, TableCell, TableRow, Text, token } from "@hyper-elements/react";
import { template } from "@hyper-elements/react/template";
import type { Brand } from "../brand";
import { COPY, longDate, money } from "../copy";
import { receiptFields, sampleReceipt } from "../fields";

export function receiptPdf(brand: Brand) {
  const t = COPY[brand.locale];
  const end = brand.dir === "rtl" ? "left" : "right";
  const start = brand.dir === "rtl" ? "right" : "left";
  const small = { fontSize: 10, color: token("colors.muted") } as const;
  return template({
    id: "anybrand.ReceiptPdf",
    version: "1.0.0",
    label: "Order receipt PDF (white-label)",
    description: "The order receipt as an A4 document in any tenant's brand and language",
    root: "Document",
    fields: receiptFields,
    rules: {
      // Lint's contrast rule runs on Emails and Pages only: the PDF's colours come from the same derived theme the
      // email proves, and the fuzzer audits every colour pair independently.
      require: { core: ["layout/overflow"] },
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
        <Document
          size="A4"
          margin={48}
          title={`${brand.name} ${t.order} ${v.orderNumber}`}
          lang={brand.locale}
          dir={brand.dir}
          theme={brand.theme}
          style={{ fontSize: 12, lineHeight: 1.5, gap: token("spacing.lg") }}
        >
          <Column style={{ height: 6, backgroundColor: token("colors.primary") }} />
          <Row style={{ alignItems: "center" }}>
            <Column>
              {brand.logo ? (
                <Image src={{ src: brand.logo.src, width: brand.logo.width, height: brand.logo.height }} alt={brand.logo.alt} style={{ width: brand.logo.width }} />
              ) : (
                <Text style={{ fontSize: 20, fontWeight: 700 }}>{brand.name}</Text>
              )}
            </Column>
            <Column>
              <Text style={{ textAlign: end, fontSize: 20, fontWeight: 700 }}>{t.order} {v.orderNumber}</Text>
              <Text field="date" style={{ ...small, textAlign: end }}>{t.placed}: {longDate(v.date, brand.locale)}</Text>
            </Column>
          </Row>
          <Heading level={1} field="customer" style={{ fontSize: 22 }}>{t.thanks(v.customer)}</Heading>
          <Table style={{ cellPadding: [8, 0], rowBorder: { width: 1, style: "solid", color: token("colors.border") } }}>
            <TableRow header>
              <TableCell style={{ ...small, textAlign: start }}>{t.item}</TableCell>
              <TableCell style={{ ...small, textAlign: end }}>{t.qty}</TableCell>
              <TableCell style={{ ...small, textAlign: end }}>{t.price}</TableCell>
            </TableRow>
            {v.items.map((item, i) => (
              <TableRow key={i}>
                <TableCell field={`items[${i}].name`} style={{ textAlign: start }}>{item.name}</TableCell>
                <TableCell field={`items[${i}].quantity`} style={{ textAlign: end }}>{String(item.quantity)}</TableCell>
                <TableCell field={`items[${i}].price`} style={{ textAlign: end }}>{fmt(item.price)}</TableCell>
              </TableRow>
            ))}
          </Table>
          <Table style={{ cellPadding: [6, 0] }}>
            {line(t.subtotal, subtotal)}
            {(v.shipping ?? 0) > 0 && line(t.shipping, v.shipping!)}
            {(v.tax ?? 0) > 0 && line(t.tax, v.tax!)}
            {line(t.total, total, true)}
          </Table>
          <Row style={{ gap: token("spacing.lg") }}>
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
          <Text style={small}>
            <Link href={v.orderLink} style={{ color: token("colors.link") }}>{t.view}</Link>
          </Text>
          <PageFooter>
            <Text style={{ ...small, textAlign: "center" }}>
              {brand.name} · {brand.address} · <PageNumber />/<PageNumber total />
            </Text>
          </PageFooter>
        </Document>
      );
    },
  });
}
