import fs from "fs/promises";
import yargs from "yargs";
import { hideBin } from "yargs/helpers";
import chalk from "chalk";
import { normHeader } from "./core/normalize.js";

const argv = yargs(hideBin(process.argv))
  .option("inspect", { type: "string", demandOption: true, describe: "Path to _inspect.json" })
  .option("config", { type: "string", demandOption: true, describe: "Path to mapping.json" })
  .option("apply", { type: "boolean", default: false, describe: "Write updates back to mapping.json" })
  .parse();

function scoreHeaderMatch(headerNorm, keyNorm) {
  // Simple heuristic scoring:
  // - exact match = 100
  // - contains all key tokens = 80
  // - contains any token = 40
  // - otherwise 0
  if (headerNorm === keyNorm) return 100;

  const keyTokens = keyNorm.split(" ").filter(Boolean);
  const head = headerNorm;

  const all = keyTokens.every((t) => head.includes(t));
  if (all) return 80;

  const any = keyTokens.some((t) => head.includes(t));
  if (any) return 40;

  return 0;
}

function suggestHeadersForKey(headers, key) {
  const keyNorm = normHeader(key);

  const ranked = headers
    .map((h) => ({ h, hn: normHeader(h), s: scoreHeaderMatch(normHeader(h), keyNorm) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.h.localeCompare(b.h));

  // Return top 6
  return ranked.slice(0, 6).map((x) => x.h);
}

function uniqPreserve(arr) {
  const out = [];
  const seen = new Set();
  for (const a of arr) {
    const t = String(a);
    if (!t) continue;
    if (seen.has(t)) continue;
    seen.add(t);
    out.push(t);
  }
  return out;
}

function mergePrepend(existing, suggestions) {
  return uniqPreserve([...(suggestions ?? []), ...(existing ?? [])]);
}

function printHeaderList(title, headers, samples) {
  console.log(chalk.cyan(`\n${title} headers (${headers.length})`));
  headers.forEach((h, i) => {
    const ex = (samples?.[h] ?? []).slice(0, 3);
    const exTxt = ex.length ? chalk.gray(`  e.g. ${ex.join(" | ")}`) : "";
    console.log(`${String(i + 1).padStart(3, " ")}. ${h}${exTxt}`);
  });
}

function showMapSection(sectionName, mapObj, headers, samples) {
  console.log(chalk.magenta(`\n=== ${sectionName} mapping help ===`));

  const patch = {};
  for (const key of Object.keys(mapObj)) {
    const existing = mapObj[key] ?? [];
    const suggestions = suggestHeadersForKey(headers, key);

    const matchesExisting = existing.filter((c) => headers.includes(c));
    const matchesSuggested = suggestions.filter((c) => headers.includes(c));

    console.log(chalk.yellow(`\n${key}`));
    console.log(`  current candidates: ${existing.length ? existing.join(", ") : "(none)"}`);

    if (matchesExisting.length) {
      console.log(chalk.green(`  ✅ current candidates found in headers: ${matchesExisting.join(", ")}`));
    } else {
      console.log(chalk.red(`  ⚠️ none of the current candidates exist in headers`));
    }

    if (matchesSuggested.length) {
      const preview = matchesSuggested.slice(0, 3).map((h) => {
        const ex = (samples?.[h] ?? []).slice(0, 2);
        return ex.length ? `${h} (e.g. ${ex.join(" | ")})` : h;
      });
      console.log(chalk.cyan(`  💡 suggested headers: ${preview.join(", ")}`));
    } else {
      console.log(chalk.gray(`  💡 no suggestions found (you will choose manually from header list)`));
    }

    patch[key] = mergePrepend(existing, matchesSuggested);
  }

  return patch;
}

const inspect = JSON.parse(await fs.readFile(argv.inspect, "utf8"));
const mapping = JSON.parse(await fs.readFile(argv.config, "utf8"));

function requirePrimary(section) {
  const primary = section?.primary;
  if (!primary) throw new Error(`No primary file found in inspect JSON for section: ${section?.label ?? "unknown"}`);
  return primary;
}

// Contacts
const contactsPrimary = requirePrimary(inspect.contacts);
const contactsHeaders = contactsPrimary.headers;
printHeaderList("Contacts", contactsHeaders, contactsPrimary.samples);

const contactsPatch = showMapSection(
  "contactsMap",
  mapping.contactsMap ?? {},
  contactsHeaders,
  contactsPrimary.samples
);

// Invoices
const invoicesPrimary = requirePrimary(inspect.invoices);
const invoicesHeaders = invoicesPrimary.headers;
printHeaderList("Invoices", invoicesHeaders, invoicesPrimary.samples);

const invoicesPatch = showMapSection(
  "invoicesMap",
  mapping.invoicesMap ?? {},
  invoicesHeaders,
  invoicesPrimary.samples
);

// Payments (derived from invoices)
const paymentsPrimary = inspect.payments ? requirePrimary(inspect.payments) : invoicesPrimary;
const paymentsHeaders = paymentsPrimary.headers;
printHeaderList("Payments", paymentsHeaders, paymentsPrimary.samples);

const paymentsPatch = showMapSection(
  "paymentsMap",
  mapping.paymentsMap ?? {},
  paymentsHeaders,
  paymentsPrimary.samples
);

// Print a ready-to-paste snippet
console.log(chalk.green(`\n\n=== Suggested mapping.json snippet (paste/compare) ===\n`));
console.log(
  JSON.stringify(
    { contactsMap: contactsPatch, invoicesMap: invoicesPatch, paymentsMap: paymentsPatch },
    null,
    2
  )
);

if (argv.apply) {
  mapping.contactsMap = contactsPatch;
  mapping.invoicesMap = invoicesPatch;
  mapping.paymentsMap = paymentsPatch;
  await fs.writeFile(argv.config, JSON.stringify(mapping, null, 2), "utf8");
  console.log(chalk.green(`\nApplied updates to:`), argv.config);
} else {
  console.log(chalk.gray(`\nDry run only. Use "npm run map:apply" to write changes.`));
}

