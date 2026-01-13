import { pickColumn, getValue } from "./discover.js";
import { normalizeCurrency, toText } from "./normalize.js";

export function buildContacts({ contactRows, mapping, diagnostics }) {
  const headers = diagnostics.contactsHeader;
  const m = mapping.contactsMap;

  const col = (key) => pickColumn(headers, m[key]);

  const cSourceId = col("sourceId");
  const cFirst = col("firstName");
  const cLast = col("lastName");
  const cCompany = col("company");
  const cEmail = col("email");
  const cPhone = col("phone");
  const cCurrency = col("currency");
  const cStreet = col("street");
  const cStreet2 = col("street2");
  const cCity = col("city");
  const cState = col("state");
  const cZip = col("zip");
  const cCountry = col("country");

  diagnostics.picks.contacts = {
    sourceId: cSourceId,
    firstName: cFirst,
    lastName: cLast,
    company: cCompany,
    email: cEmail,
    phone: cPhone,
    currency: cCurrency
  };

  const bySourceId = new Map();
  const contacts = [];

  for (const r of contactRows) {
    const sourceId = toText(r[cSourceId]);
    const firstName = getValue(r, cFirst);
    const lastName = getValue(r, cLast);
    const company = getValue(r, cCompany);

    const contactName =
      company ||
      [firstName, lastName].filter(Boolean).join(" ").trim() ||
      getValue(r, cEmail) ||
      sourceId ||
      "UNKNOWN";

    const currency = normalizeCurrency(
      r[cCurrency],
      mapping.currencyMap,
      mapping.defaults.contactCurrency
    );

    const contact = {
      sourceId,
      contactName,
      firstName,
      lastName,
      company,
      email: getValue(r, cEmail),
      phone: getValue(r, cPhone),
      street: getValue(r, cStreet),
      street2: getValue(r, cStreet2),
      city: getValue(r, cCity),
      state: getValue(r, cState),
      zip: getValue(r, cZip),
      country: getValue(r, cCountry) || mapping.defaults.country,
      currency
    };

    if (sourceId) bySourceId.set(sourceId, contact);
    contacts.push(contact);
  }

  return { contacts, bySourceId };
}
