/** The receipt's fields: what changes from one order to the next. The same for the email and the PDF. */
import { prop } from "@hyper-elements/react";

export const receiptFields = {
  orderNumber: prop.text({ label: "Order number", required: true, pattern: "^[A-Z0-9][A-Z0-9-]{3,19}$", guidance: "Capitals, digits and dashes: A-10482" }),
  date: prop.date({ label: "Order date", required: true }),
  customer: prop.text({ label: "Customer's name", required: true, maxLength: 60, guidance: "As they gave it: any script, up to 60 characters" }),
  currency: prop.choice(["USD", "EUR", "GBP", "JPY", "INR", "SAR", "ILS"], { label: "Currency", default: "USD" }),
  items: prop.list(
    prop.object(
      {
        name: prop.text({ label: "Item", required: true, maxLength: 80 }),
        quantity: prop.number({ label: "Quantity", required: true, min: 1, max: 999 }),
        price: prop.number({ label: "Line total", required: true, min: 0 }),
      },
      { label: "Line" },
    ),
    { label: "Items", required: true, min: 1, max: 12 },
  ),
  shipping: prop.number({ label: "Shipping", default: 0, min: 0 }),
  tax: prop.number({ label: "Tax", default: 0, min: 0 }),
  paymentMethod: prop.text({ label: "Paid with", required: true, maxLength: 40, guidance: "Visa ending 4242" }),
  shipTo: prop.list(prop.text({ label: "Line", required: true, maxLength: 60 }), { label: "Shipping address", min: 0, max: 5 }),
  orderLink: prop.link({ label: "Order page", required: true, guidance: "The order on the tenant's own domain" }),
};

export type Receipt = {
  orderNumber: string;
  date: string;
  customer: string;
  currency: "USD" | "EUR" | "GBP" | "JPY" | "INR" | "SAR" | "ILS";
  items: { name: string; quantity: number; price: number }[];
  shipping?: number;
  tax?: number;
  paymentMethod: string;
  shipTo?: string[];
  orderLink: string;
};

export const sampleReceipt: Receipt = {
  orderNumber: "A-10482",
  date: "2026-11-24",
  customer: "Ada Lovelace",
  currency: "USD",
  items: [
    { name: "Linen shirt, sand, M", quantity: 1, price: 48 },
    { name: "Canvas tote", quantity: 2, price: 36 },
  ],
  shipping: 6,
  tax: 7.2,
  paymentMethod: "Visa ending 4242",
  shipTo: ["Ada Lovelace", "12 St James's Square", "London SW1Y 4JH"],
  orderLink: "https://shop.example/orders/A-10482",
};
