import path from "path";
import fg from "fast-glob";
import yargs from "yargs";
import { hideBin } from "yargs/helpers";
import fs from "fs/promises";
import chalk from "chalk";

import { readExcelAsObjects } from "./core/excel.js";
import { readCsvHeaderColumns } from "./core/templateHeaders.js";
import { writeCsv } from "./core/csv.js";
import { runCore } from "./core/index.js";
import { toISODate } from "./core/normalize.js";

const argv = yargs(hideBin(process.argv))
  .option("in", { type: "string", demandOption: true })
  .option("out", { type: "string", demandOption: true })
  .option("templates", { type: "string", demandOption: true })
  .option("config", { type: "string", demandOption: true })
  .option("startDate", {
    type: "string",
    demandOption: false,
    describe: "Only export invoices on/after this date (YYYY-MM-DD)"
  })
  .option("saveLast", {
    type: "string",
    demandOption: false,
    describe: "Write last exported invoice date/number JSON to this path"
  })
  .parse();

const inDir = argv.in;
const outDir = argv.out;
const templatesDir = argv.templates;

const mapping = JSON.parse(await fs.readFile(argv.config, "utf8"));

const startDate = argv.startDate ? toISODate(argv.startDate) : "";
if (argv.startDate && !startDate) {
  throw new Error(`Invalid --startDate value: ${argv.startDate}`);
}

async function loadFirstExcel(label, inputCfg) {
  const files = await fg(inputCfg.glob, { cwd: inDir, absolute: true });
  if (files.length === 0) throw new Error(`No files matched for ${label}: ${inputCfg.glob}`);
  // Start simple: pick newest by filename sort; upgrade later if needed
  files.sort();
  const pick = files[files.length - 1];

  console.log(chalk.cyan(`${label}:`), path.basename(pick));
  return readExcelAsObjects(pick, inputCfg.sheet, inputCfg.headerRow);
}

const contactsData = await loadFirstExcel("contacts", mapping.inputs.contacts);
const invoicesData = await loadFirstExcel("invoices", mapping.inputs.invoices);

// Later: reservationPayments + commissions can be loaded and joined, but not required for v1 outputs.
const { contacts, invoiceLines, payments, diagnostics } = runCore({
  contactsData,
  invoicesData,
  mapping,
  startDate
});

// Output columns driven by templates
const contactsTemplate = path.join(templatesDir, mapping.output.contacts.templateCsv);
const invoicesTemplate = path.join(templatesDir, mapping.output.invoices.templateCsv);
const paymentsTemplate = path.join(templatesDir, mapping.output.payments.templateCsv);

const contactCols = await readCsvHeaderColumns(contactsTemplate);
const invoiceCols = await readCsvHeaderColumns(invoicesTemplate);
const paymentCols = await readCsvHeaderColumns(paymentsTemplate);

// Map internal row -> output row shape based on config.output.*.columns
function projectRows(rows, colMap, outputCols) {
  return rows.map((r) => {
    const out = {};
    for (const outCol of outputCols) {
      const internalKey = colMap[outCol];
      out[outCol] = internalKey ? (r[internalKey] ?? "") : "";
    }
    return out;
  });
}

const contactsOutRows = projectRows(contacts, mapping.output.contacts.columns, contactCols);
const invoicesOutRows = projectRows(invoiceLines, mapping.output.invoices.columns, invoiceCols);
const paymentsOutRows = projectRows(payments, mapping.output.payments.columns, paymentCols);

await fs.mkdir(outDir, { recursive: true });

await writeCsv(path.join(outDir, "contacts.csv"), contactCols, contactsOutRows);
await writeCsv(path.join(outDir, "invoices.csv"), invoiceCols, invoicesOutRows);
await writeCsv(path.join(outDir, "payments.csv"), paymentCols, paymentsOutRows);
await fs.writeFile(path.join(outDir, "_diagnostics.json"), JSON.stringify(diagnostics, null, 2), "utf8");

console.log(chalk.green(`\nWrote:`));
console.log(`- ${path.join(outDir, "contacts.csv")}`);
console.log(`- ${path.join(outDir, "invoices.csv")}`);
console.log(`- ${path.join(outDir, "payments.csv")}`);
console.log(`- ${path.join(outDir, "_diagnostics.json")}`);


function computeLastInvoiceInfo(lines) {
  let lastInvoiceDate = "";
  let lastInvoiceNumber = "";

  for (const line of lines) {
    const date = line.invoiceDate || "";
    const number = String(line.invoiceNumber ?? "");

    if (date) {
      if (date > lastInvoiceDate || (date === lastInvoiceDate && number > lastInvoiceNumber)) {
        lastInvoiceDate = date;
        lastInvoiceNumber = number;
      }
      continue;
    }

    if (!lastInvoiceDate && number > lastInvoiceNumber) {
      lastInvoiceNumber = number;
    }
  }

  return {
    lastInvoiceDate: lastInvoiceDate || null,
    lastInvoiceNumber: lastInvoiceNumber || null
  };
}

if (argv.saveLast) {
  const savePath = argv.saveLast;
  const info = computeLastInvoiceInfo(invoiceLines);
  await fs.mkdir(path.dirname(savePath), { recursive: true });
  await fs.writeFile(
    savePath,
    JSON.stringify(
      { generatedAt: new Date().toISOString(), startDate: startDate || null, ...info },
      null,
      2
    ),
    "utf8"
  );
  console.log(`- ${savePath}`);
}

if (diagnostics.warnings.length) {
  console.log(chalk.yellow(`\nWarnings: ${diagnostics.warnings.length} (see _diagnostics.json)`));
}
