import { pickColumn, getValue } from "./discover.js";
import { toISODate, toNumber, toText } from "./normalize.js";

function resolveText(value) {
  const t = toText(value);
  return t || "";
}

function resolveNumber(value) {
  const n = toNumber(value);
  return n ?? "";
}

function resolveNumberWithFixed(value, fixedValue) {
  if (typeof fixedValue === "number") return fixedValue;
  return resolveNumber(value);
}

export function buildPayments({
  invoiceRows,
  mapping,
  diagnostics,
  contactsBySourceId,
  startDate
}) {
  const headers = diagnostics.invoicesHeader;
  const paymentsMap = mapping.paymentsMap ?? {};
  const invoicesMap = mapping.invoicesMap ?? {};
  const fixedPayments = mapping.fixed?.payments ?? {};
  const fixedInvoiceQty = mapping.fixed?.invoices?.quantity;

  const col = (key, fallbackKey = key) =>
    pickColumn(headers, paymentsMap[key] ?? invoicesMap[fallbackKey]);

  const cInvNo = col("invoiceNumber");
  const cInvDate = col("invoiceDate");
  const cCustId = col("customerId");
  const cCustName = col("customerName");

  const cPaymentNumber = col("paymentNumber", "invoiceNumber");
  const cPaymentNumberPrefix = col("paymentNumberPrefix");
  const cPaymentNumberSuffix = col("paymentNumberSuffix");
  const cPaymentDate = col("paymentDate", "dueDate");
  const cPaymentMode = col("paymentMode");
  const cExchangeRate = col("exchangeRate");
  const cAmount = col("amount");
  const cDescription = col("description");
  const cBankCharges = col("bankCharges");
  const cReferenceNumber = col("referenceNumber");
  const cInvoiceAmount = col("invoiceAmount");
  const cWithholdingTaxAmount = col("withholdingTaxAmount");
  const cBranchName = col("branchName");
  const cDepositTo = col("depositTo");
  const cCustomFieldSample = col("customFieldSample");

  const cLineQty = col("lineQty", "lineQty");
  const cLineRate = col("lineRate", "lineRate");

  diagnostics.picks.payments = {
    invoiceNumber: cInvNo,
    invoiceDate: cInvDate,
    customerId: cCustId,
    customerName: cCustName,
    paymentNumber: cPaymentNumber,
    paymentNumberPrefix: cPaymentNumberPrefix,
    paymentNumberSuffix: cPaymentNumberSuffix,
    paymentDate: cPaymentDate,
    paymentMode: cPaymentMode,
    exchangeRate: cExchangeRate,
    amount: cAmount,
    description: cDescription,
    bankCharges: cBankCharges,
    referenceNumber: cReferenceNumber,
    invoiceAmount: cInvoiceAmount,
    withholdingTaxAmount: cWithholdingTaxAmount,
    branchName: cBranchName,
    depositTo: cDepositTo,
    customFieldSample: cCustomFieldSample,
    lineQty: cLineQty,
    lineRate: cLineRate
  };

  const warnings = diagnostics.warnings;
  const paymentsByInvoice = new Map();

  for (const r of invoiceRows) {
    const invoiceNumber = getValue(r, cInvNo);
    if (!invoiceNumber) continue;

    const invoiceDate =
      toISODate(r[cInvDate]) || toISODate(getValue(r, cInvDate)) || "";

    if (startDate) {
      if (!invoiceDate) {
        warnings.push({
          type: "SKIP_MISSING_PAYMENT_INVOICE_DATE",
          invoiceNumber,
          message: `Payment skipped because startDate=${startDate} and invoice date is missing.`
        });
        continue;
      }
      if (invoiceDate < startDate) continue;
    }

    const customerId = getValue(r, cCustId);
    const rawCustomerName = getValue(r, cCustName);
    const contact = customerId ? contactsBySourceId.get(customerId) : null;
    const customerName = contact?.contactName || rawCustomerName || customerId || "UNKNOWN";

    if (!contact && customerId) {
      warnings.push({
        type: "MISSING_CONTACT_MATCH_PAYMENT",
        invoiceNumber,
        customerId,
        message: `Payment references customerId=${customerId} but no contact matched.`
      });
    }

    const existing = paymentsByInvoice.get(invoiceNumber);
    const paymentNumber =
      resolveText(getValue(r, cPaymentNumber)) ||
      resolveText(fixedPayments.paymentNumber) ||
      invoiceNumber;

    const base = existing ?? {
      invoiceNumber,
      paymentNumber,
      paymentNumberPrefix:
        resolveText(getValue(r, cPaymentNumberPrefix)) ||
        resolveText(fixedPayments.paymentNumberPrefix),
      paymentNumberSuffix:
        resolveText(getValue(r, cPaymentNumberSuffix)) ||
        resolveText(fixedPayments.paymentNumberSuffix),
      customerName,
      paymentDate:
        toISODate(r[cPaymentDate]) ||
        toISODate(getValue(r, cPaymentDate)) ||
        toISODate(fixedPayments.paymentDate) ||
        invoiceDate,
      paymentMode:
        resolveText(getValue(r, cPaymentMode)) || resolveText(fixedPayments.mode),
      exchangeRate: resolveNumberWithFixed(r[cExchangeRate], fixedPayments.exchangeRate),
      amount: "",
      description:
        resolveText(getValue(r, cDescription)) || resolveText(fixedPayments.description),
      bankCharges: resolveNumberWithFixed(r[cBankCharges], fixedPayments.bankCharges),
      referenceNumber:
        resolveText(getValue(r, cReferenceNumber)) || resolveText(fixedPayments.referenceNumber),
      invoiceAmount: "",
      withholdingTaxAmount: resolveNumberWithFixed(
        r[cWithholdingTaxAmount],
        fixedPayments.withholdingTaxAmount
      ),
      branchName:
        resolveText(getValue(r, cBranchName)) ||
        resolveText(fixedPayments.branchName) ||
        resolveText(mapping.defaults?.branchName),
      depositTo:
        resolveText(getValue(r, cDepositTo)) || resolveText(fixedPayments.depositTo),
      customFieldSample:
        resolveText(getValue(r, cCustomFieldSample)) ||
        resolveText(fixedPayments.customFieldSample),
      _computedTotal: 0
    };

    const explicitAmount = toNumber(r[cAmount]);
    if (explicitAmount !== null) {
      if (base.amount === "") {
        base.amount = explicitAmount;
      } else if (explicitAmount !== base.amount) {
        warnings.push({
          type: "PAYMENT_AMOUNT_MISMATCH",
          invoiceNumber,
          message: `Multiple payment amounts found for invoice ${invoiceNumber}. Using first value.`
        });
      }
    }

    const explicitInvoiceAmount = toNumber(r[cInvoiceAmount]);
    if (explicitInvoiceAmount !== null) {
      if (base.invoiceAmount === "") {
        base.invoiceAmount = explicitInvoiceAmount;
      } else if (explicitInvoiceAmount !== base.invoiceAmount) {
        warnings.push({
          type: "PAYMENT_INVOICE_AMOUNT_MISMATCH",
          invoiceNumber,
          message: `Multiple invoice amounts found for invoice ${invoiceNumber}. Using first value.`
        });
      }
    }

    const lineQty =
      typeof fixedInvoiceQty === "number"
        ? fixedInvoiceQty
        : toNumber(r[cLineQty]);
    const lineRate = toNumber(r[cLineRate]);
    if (lineRate !== null && lineQty !== null) {
      base._computedTotal += lineRate * lineQty;
    }

    paymentsByInvoice.set(invoiceNumber, base);
  }

  const payments = [];
  for (const payment of paymentsByInvoice.values()) {
    if (payment.amount === "" && payment._computedTotal) {
      payment.amount = payment._computedTotal;
    }
    if (payment.invoiceAmount === "") {
      payment.invoiceAmount = payment.amount;
    }
    if (payment.exchangeRate === "") {
      payment.exchangeRate = 1;
    }
    delete payment._computedTotal;
    payments.push(payment);
  }

  return { payments };
}
