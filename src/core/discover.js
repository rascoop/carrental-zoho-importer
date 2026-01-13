import { normHeader, toText } from "./normalize.js";

export function pickColumn(headers, candidates) {
  // headers = original header strings
  // candidates = array of strings (exact) OR allow fuzzy
  const hNorm = headers.map((h) => ({ raw: h, norm: normHeader(h) }));

  for (const c of candidates ?? []) {
    const cNorm = normHeader(c);
    const exact = hNorm.find((h) => h.norm === cNorm);
    if (exact) return exact.raw;
  }

  // fuzzy: candidate words contained
  for (const c of candidates ?? []) {
    const cNorm = normHeader(c);
    const parts = cNorm.split(" ").filter(Boolean);
    const fuzzy = hNorm.find((h) => parts.every((p) => h.norm.includes(p)));
    if (fuzzy) return fuzzy.raw;
  }

  return null;
}

export function getValue(row, headerName) {
  if (!headerName) return "";
  return toText(row[headerName]);
}
