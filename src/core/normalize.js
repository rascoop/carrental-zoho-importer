export function normHeader(s) {
  return String(s ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[_-]+/g, " ");
}

export function toText(v) {
  if (v === null || v === undefined) return "";
  if (typeof v === "string") return v.trim();
  if (typeof v === "number") return String(v);
  if (v instanceof Date) return v.toISOString();
  // exceljs sometimes returns { text, richText, result, ... }
  if (typeof v === "object") {
    if (typeof v.text === "string") return v.text.trim();
    if (typeof v.result === "string") return v.result.trim();
    if (typeof v.result === "number") return String(v.result);
  }
  return String(v).trim();
}

export function toNumber(v) {
  const t = toText(v);
  if (!t) return null;
  const cleaned = t.replace(/,/g, "");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

export function toISODate(v) {
  // Returns YYYY-MM-DD or ""
  if (v instanceof Date && !isNaN(v)) return v.toISOString().slice(0, 10);

  const t = toText(v);
  if (!t) return "";

  // Already ISO-like
  const iso = t.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;

  // Common formats: dd/mm/yyyy, mm/dd/yyyy, dd-mm-yyyy
  const m = t.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (m) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    const y = Number(m[3]);

    // Heuristic: if a > 12 => dd/mm/yyyy else assume mm/dd/yyyy (configurable later)
    const mm = a > 12 ? b : a;
    const dd = a > 12 ? a : b;

    const pad = (x) => String(x).padStart(2, "0");
    return `${y}-${pad(mm)}-${pad(dd)}`;
  }

  return "";
}

export function normalizeCurrency(codeRaw, currencyMap, fallback = "USD") {
  const t = toText(codeRaw).toUpperCase();
  if (!t) return fallback;
  if (currencyMap && currencyMap[t]) return currencyMap[t];
  return t;
}
