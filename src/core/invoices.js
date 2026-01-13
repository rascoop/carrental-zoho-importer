import { pickColumn, getValue } from "./discover.js";
import { normalizeCurrency, toISODate, toNumber, toText } from "./normalize.js";

function parseNumberish(v) {
  const t = toText(v);
  if (!t) return null;
  // removes commas and currency symbols; keeps digits, dot, minus
  const cleaned = t.replace(/,/g, "").replace(/[^\d.\-]/g, "");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function computeTaxName({ row, headers, mapping, fallbackFromColumn }) {
  // 1) Fixed override wins
  const fixedTax = mapping.fixed?.invoices?.taxName;
  if (typeof fixedTax === "string") return fixedTax;

  const rule = mapping.derived?.invoices?.taxName;
  if (!rule) return fallbackFromColumn;

  const sourceCol = pickColumn(headers, rule.source ?? []);
  const raw = sourceCol ? row[sourceCol] : null;

  switch (rule.type) {
    case "amountToTaxName": {
      const amt = parseNumberish(raw);
      return amt && amt > 0 ? (rule.taxNameIfPositive ?? "VAT") : "";
    }

    case "percentToTaxName": {
      const pct = parseNumberish(raw);
      if (!pct || pct <= 0) return "";
      const mapped = rule.map?.[String(pct)];
      if (mapped !== undefined) return mapped;
      return rule.defaultPositive ?? "VAT";
    }

    default:
      return fallbackFromColumn;
  }
}

export function buildInvoiceLines({
  invoiceRows,
  mapping,
  diagnostics,
  contactsBySourceId,
  startDate
}) {
  const headers = diagnostics.invoicesHeader;
  const m = mapping.invoicesMap;
  const col = (key) => pickColumn(headers, m[key]);

  const cInvNo = col("invoiceNumber");
  const cInvDate = col("invoiceDate");
  const cDue = col("dueDate");
  const cCustId = col("customerId");
  const cCustName = col("customerName");
  const cDesc = col("lineDescription");
  const cQty = col("lineQty"); // still allowed, but fixed override can win
  const cRate = col("lineRate");
  const cTax = col("lineTax"); // still allowed as fallback

  diagnostics.picks.invoices = {
    invoiceNumber: cInvNo,
    invoiceDate: cInvDate,
    dueDate: cDue,
    customerId: cCustId,
    customerName: cCustName,
    lineDescription: cDesc,
    lineQty: cQty,
    lineRate: cRate,
    lineTax: cTax
  };

  const lines = [];
  const warnings = diagnostics.warnings;

  const fixedQty = mapping.fixed?.invoices?.quantity;

  for (const r of invoiceRows) {
    const invoiceNumber = getValue(r, cInvNo);
    if (!invoiceNumber) continue;

    const invoiceDate = toISODate(r[cInvDate]) || toISODate(getValue(r, cInvDate));
    if (startDate) {
      if (!invoiceDate) {
        warnings.push({
          type: "SKIP_MISSING_INVOICE_DATE",
          invoiceNumber,
          message: `Invoice skipped because startDate=${startDate} and invoice date is missing.`
        });
        continue;
      }
      if (invoiceDate < startDate) continue;
    }

    const customerId = getValue(r, cCustId);
    const rawCustomerName = getValue(r, cCustName);

    const contact = customerId ? contactsBySourceId.get(customerId) : null;

    const customerName =
      contact?.contactName || rawCustomerName || customerId || "UNKNOWN";

    const contactCurrency =
      contact?.currency || mapping.defaults.contactCurrency;

    const currency = normalizeCurrency(
      contactCurrency,
      mapping.currencyMap,
      mapping.defaults.contactCurrency
    );

    const dueDate = toISODate(r[cDue]) || "";

    // Quantity: fixed override -> else from column -> else default 1
    const quantity =
      typeof fixedQty === "number"
        ? fixedQty
        : (toNumber(r[cQty]) ?? 1);

    const rate = toNumber(r[cRate]) ?? "";

    const taxFallback = getValue(r, cTax);
    const taxName = computeTaxName({
      row: r,
      headers,
      mapping,
      fallbackFromColumn: taxFallback
    });

    if (!contact && customerId) {
      warnings.push({
        type: "MISSING_CONTACT_MATCH",
        invoiceNumber,
        customerId,
        message: `Invoice references customerId=${customerId} but no contact matched.`
      });
    }

    lines.push({
      invoiceNumber,
      customerName,
      invoiceDate,
      dueDate,
      currency,
      itemName: mapping.defaults.invoiceItemName,
      itemDescription: getValue(r, cDesc),
      quantity,
      rate,
      taxName
    });
  }

  return { invoiceLines: lines };
}
