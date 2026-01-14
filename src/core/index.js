import { buildContacts } from "./contacts.js";
import { buildInvoiceLines } from "./invoices.js";
import { buildPayments } from "./payments.js";

export function runCore({ contactsData, invoicesData, mapping, startDate }) {
  const diagnostics = {
    picks: { contacts: {}, invoices: {}, payments: {} },
    warnings: [],
    contactsHeader: contactsData.header,
    invoicesHeader: invoicesData.header
  };

  const { contacts, bySourceId } = buildContacts({
    contactRows: contactsData.rows,
    mapping,
    diagnostics
  });

  const { invoiceLines } = buildInvoiceLines({
    invoiceRows: invoicesData.rows,
    mapping,
    diagnostics,
    contactsBySourceId: bySourceId,
    startDate
  });

  const { payments } = buildPayments({
    invoiceRows: invoicesData.rows,
    mapping,
    diagnostics,
    contactsBySourceId: bySourceId,
    startDate
  });

  return { contacts, invoiceLines, payments, diagnostics };
}

