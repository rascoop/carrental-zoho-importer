import { buildContacts } from "./contacts.js";
import { buildInvoiceLines } from "./invoices.js";

export function runCore({ contactsData, invoicesData, mapping, startDate }) {
  const diagnostics = {
    picks: { contacts: {}, invoices: {} },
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

  return { contacts, invoiceLines, diagnostics };
}
