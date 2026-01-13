import fs from "fs/promises";

export async function readCsvHeaderColumns(csvPath) {
  const content = await fs.readFile(csvPath, "utf8");
  const firstLine = content.split(/\r?\n/).find((l) => l.trim().length > 0) ?? "";
  // naive CSV split (good enough if headers are simple; samples usually are)
  // If your header contains commas inside quotes, we can upgrade this later.
  return firstLine
    .split(",")
    .map((s) => s.replace(/^"|"$/g, "").trim())
    .filter(Boolean);
}
