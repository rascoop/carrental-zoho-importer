import fs from "fs/promises";
import path from "path";

function csvEscape(value) {
  const s = value === null || value === undefined ? "" : String(value);
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export async function writeCsv(filePath, columns, rows) {
  const headerLine = columns.map(csvEscape).join(",");
  const lines = [headerLine];

  for (const r of rows) {
    const line = columns.map((c) => csvEscape(r[c] ?? "")).join(",");
    lines.push(line);
  }

  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, lines.join("\n"), "utf8");
}
