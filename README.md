# CarRental → Zoho Books Importer

Transforms CarRental Excel exports into Zoho Books import CSV files.

Current outputs (v1):
- `contacts.csv`
- `invoices.csv`
- `payments.csv`
- `_diagnostics.json`

Future-ready design:
- V2: Web UI for uploading files + editing mappings
- V3: Post directly to Zoho Books via API

---

## Requirements

- Node.js 18+ recommended
- npm 9+ recommended

---

## Folder structure

```
carrental-zoho-importer/
  inputs/        # put your carrental.*.xlsx exports here
  templates/     # your Zoho sample CSV templates (headers define output columns)
  config/        # mapping.json lives here
  out/           # generated files
```

---

## Setup

1) Put your input Excel exports in `./inputs/`:
- `carrental.contacts*.xlsx`
- `carrental.invoices*.xlsx`
- (optional later) `carrental.reservationpayments*.xlsx`
- (optional later) `carrental.tocommissions*.xlsx`

2) Put your Zoho template CSV samples in `./templates/`:
- `sample_contacts_new.csv`
- `sample_invoices.csv`
- `sample_payments.csv`

3) Create your mapping config:
- Copy `config/mapping.example.json` → `config/mapping.json`

4) Install:
```bash
npm install
```

> You may see npm "deprecated" warnings from transitive dependencies. These are warnings, not errors.

---

## Workflow (recommended)

### Step 1 — Inspect the XLSX headers + sample values

Human-readable output:
```bash
npm run inspect
```

Machine-readable JSON (recommended for mapping helper tooling):
```bash
npm run inspect:json
```

This writes:
- `out/_inspect.json`

That file contains, per input type:
- file chosen (primary)
- sheet name
- headers
- sample values per column

---

### Step 2 — Generate mapping suggestions from `_inspect.json`

Show suggestions (does NOT modify `mapping.json`):
```bash
npm run map:help
```

Apply suggestions (updates `config/mapping.json`):
```bash
npm run map:apply
```

What it does:
- compares your `contactsMap`, `invoicesMap`, and `paymentsMap` candidate lists to the actual XLSX headers
- finds best matches via heuristics
- prepends suggested headers to each candidate list (non-destructive)
- prints a ready-to-paste JSON snippet in the console

---

### Step 3 — Build Zoho CSV outputs

```bash
npm run build
```

Writes to `./out/`:
- `contacts.csv`
- `invoices.csv`
- `payments.csv`
- `_diagnostics.json`

---

### Optional: filter invoices + save progress

Filter invoices on/after a date and write a JSON checkpoint with the last output invoice date/number:

```bash
npm run build -- --startDate 2024-01-01 --saveLast out/_last.json
```

Notes:
- `--startDate` keeps only invoices where the invoice date is on/after the given date.
- Invoices missing a date are skipped (with a warning) when `--startDate` is used.
- `--saveLast` writes `{ lastInvoiceDate, lastInvoiceNumber }` plus metadata.

---

## Mapping concepts

### 1) Column candidate lists (`contactsMap`, `invoicesMap`)
The importer never hardcodes column names. Instead it uses candidate lists like:

```json
"invoicesMap": {
  "invoiceNumber": ["Invoice Number", "Invoice #", "invoice_number", "number"]
}
```

The system will pick the first candidate that exists in your XLSX headers.

---

### 2) Output mapping (`output.contacts.columns`, `output.invoices.columns`, `output.payments.columns`)
Zoho output columns are driven by your template CSV headers.
You map each Zoho column to an internal field name:

```json
"output": {
  "invoices": {
    "templateCsv": "sample_invoices.csv",
    "columns": {
      "Invoice Number": "invoiceNumber",
      "Customer Name": "customerName",
      "Quantity": "quantity",
      "Tax Name": "taxName"
    }
  },
  "payments": {
    "templateCsv": "sample_payments.csv",
    "columns": {
      "Payment Number": "paymentNumber",
      "Customer Name": "customerName",
      "Amount": "amount"
    }
  }
}
```

---

## Constants and derived fields (NEW)

Sometimes fields are not literal Excel columns:
- Quantity might always be `1`
- Tax Name might be derived from a tax amount or tax %

You can define these in `mapping.json` using `fixed` and `derived`.

### Fixed values

Example: force invoice quantity to always be `1`

```json
"fixed": {
  "invoices": {
    "quantity": 1
  }
}
```

If `fixed.invoices.quantity` exists, it overrides any column-based quantity.

---

### Derived values

#### A) Derive `taxName` from a tax *amount* column

If your export has a tax amount column (e.g. `Total Tax`), set:

```json
"derived": {
  "invoices": {
    "taxName": {
      "type": "amountToTaxName",
      "source": ["Total Tax", "total_tax", "Tax Amount", "VAT Amount"],
      "taxNameIfPositive": "VAT"
    }
  }
}
```

Behavior:
- if tax amount > 0 → `Tax Name = VAT`
- else → blank

#### B) Derive `taxName` from a tax *percentage* column

If your export has a tax % column (e.g. `VAT %`):

```json
"derived": {
  "invoices": {
    "taxName": {
      "type": "percentToTaxName",
      "source": ["Tax %", "VAT %", "tax_percent", "tax_rate"],
      "map": { "0": "", "9": "VAT 9%" },
      "defaultPositive": "VAT"
    }
  }
}
```

Behavior:
- if percent is `0` → blank
- if percent is `9` → `VAT 9%`
- otherwise if > 0 → `VAT` (defaultPositive)

> You can adjust names to match the tax setup inside Zoho Books.

---

## Currency rule

Invoices always use the **customer currency** from the contacts export.

- The contact currency is read from the mapped contacts currency column.
- The invoice currency is set to the matched contact currency.

If an invoice references a customer that cannot be matched:
- a warning is written to `_diagnostics.json`
- invoice still outputs (currency uses default)

---

## Payments output

`payments.csv` is generated from the invoice export (same input file). The importer:
- maps payment-related fields using `paymentsMap`
- falls back to invoice fields when a payment column is missing
- computes a payment amount from line rate × quantity when needed
- fills required branch name from `fixed.payments.branchName` or `defaults.branchName`

## Diagnostics

`out/_diagnostics.json` includes:
- chosen column picks for contacts/invoices/payments
- warnings (e.g. missing customer match)
- headers detected

If something looks off, start with:
1) `npm run inspect:json`
2) `npm run map:help`
3) check `_diagnostics.json`

---

## Common troubleshooting

### “No files matched”
Your `config/mapping.json` `inputs.*.glob` patterns must match filenames in `./inputs`.

### “Worksheet not found”
Your file may have multiple sheets. Update:
- `inputs.<type>.sheet`
to the correct sheet index or name.

### Wrong or empty fields in output
- Run `npm run inspect:json`
- Then `npm run map:help`
- Confirm `mapping.json` candidates include the exact header names printed by inspect.

---

## Field reference

See `docs/zoho-import-fields.md` for Zoho field specs and required columns.

## Commands summary

```bash
npm run inspect         # print headers to console
npm run inspect:json     # write out/_inspect.json for tooling
npm run map:help         # suggest mapping candidates (dry run)
npm run map:apply        # apply mapping suggestions to config/mapping.json
npm run build            # generate out/contacts.csv + out/invoices.csv + out/payments.csv
```
