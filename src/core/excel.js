import ExcelJS from "exceljs";
import { toText } from "./normalize.js";

export async function readExcelAsObjects(filePath, sheetSel = 0, headerRow = 1) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(filePath);

  const ws =
    typeof sheetSel === "number"
      ? wb.worksheets[sheetSel]
      : wb.getWorksheet(sheetSel);

  if (!ws) {
    throw new Error(`Worksheet not found (sheet=${sheetSel}) in ${filePath}`);
  }

  const header = ws.getRow(headerRow).values.slice(1).map((h) => toText(h));
  const objects = [];

  for (let r = headerRow + 1; r <= ws.rowCount; r++) {
    const row = ws.getRow(r);
    if (!row || row.cellCount === 0) continue;

    const obj = {};
    let any = false;

    header.forEach((h, idx) => {
      const cell = row.getCell(idx + 1);
      const v = cell?.value;

      // Keep raw types for date/number parsing later
      obj[h] = v;

      if (v !== null && v !== undefined && toText(v) !== "") any = true;
    });

    if (any) objects.push(obj);
  }

  return { header, rows: objects, sheetName: ws.name };
}
