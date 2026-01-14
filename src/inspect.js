import path from "path";
import fg from "fast-glob";
import yargs from "yargs";
import { hideBin } from "yargs/helpers";
import fs from "fs/promises";
import chalk from "chalk";
import { readExcelAsObjects } from "./core/excel.js";
import { toText } from "./core/normalize.js";

const argv = yargs(hideBin(process.argv))
  .option("in", { type: "string", demandOption: true })
  .option("config", { type: "string", demandOption: true })
  .option("out", { type: "string", demandOption: false }) // NEW
  .parse();

const inDir = argv.in;
const configPath = argv.config;

const mapping = JSON.parse(await fs.readFile(configPath, "utf8"));

function buildSamples(header, rows, maxPerCol = 5, scanRows = 50) {
  const samples = {};
  for (const h of header) samples[h] = [];

  const limit = Math.min(rows.length, scanRows);
  for (let i = 0; i < limit; i++) {
    const r = rows[i];
    for (const h of header) {
      if (samples[h].length >= maxPerCol) continue;
      const v = toText(r[h]);
      if (!v) continue;
      if (!samples[h].includes(v)) samples[h].push(v);
    }
  }
  return samples;
}

async function inspectOne(label, cfg) {
  const matches = await fg(cfg.glob, { cwd: inDir, absolute: true });

  console.log(chalk.cyan(`\n== ${label} ==`));
  console.log(`glob: ${cfg.glob}`);
  console.log(`files: ${matches.length}`);

  const filesInfo = [];

  for (const file of matches) {
    console.log(chalk.yellow(`\n- ${path.basename(file)}`));
    const data = await readExcelAsObjects(file, cfg.sheet, cfg.headerRow);

    console.log(`sheet: ${data.sheetName}`);
    console.log(`headers (${data.header.length}):`);
    console.log(data.header.map((h) => `  - ${h}`).join("\n"));
    console.log(`rows: ${data.rows.length}`);

    const samples = buildSamples(data.header, data.rows);
    const info = {
      file: file,
      fileName: path.basename(file),
      sheet: data.sheetName,
      headerRow: cfg.headerRow,
      headers: data.header,
      rowCount: data.rows.length,
      samples
    };

    filesInfo.push(info);
  }

  // Choose a "primary" file (last by name) for downstream tooling.
  const primary =
    filesInfo.length === 0
      ? null
      : [...filesInfo].sort((a, b) => a.fileName.localeCompare(b.fileName))[filesInfo.length - 1];

  return { label, glob: cfg.glob, files: filesInfo, primary };
}

const contactsInspect = await inspectOne("contacts", mapping.inputs.contacts);
const invoicesInspect = await inspectOne("invoices", mapping.inputs.invoices);
const paymentsInspect = {
  ...invoicesInspect,
  label: "payments"
};

const result = {
  generatedAt: new Date().toISOString(),
  inputDir: inDir,
  contacts: contactsInspect,
  invoices: invoicesInspect,
  payments: paymentsInspect,
  reservationPayments: await inspectOne("reservationPayments", mapping.inputs.reservationPayments),
  commissions: await inspectOne("commissions", mapping.inputs.commissions)
};


if (argv.out) {
  await fs.mkdir(path.dirname(argv.out), { recursive: true });
  await fs.writeFile(argv.out, JSON.stringify(result, null, 2), "utf8");
  console.log(chalk.green(`\nWrote inspect JSON:`), argv.out);
}

console.log(chalk.green(`\nDone. Use the printed headers to adjust config/mapping.json.`));
console.log(chalk.gray(`Tip: run "npm run inspect:json" then "npm run map:help".`));
