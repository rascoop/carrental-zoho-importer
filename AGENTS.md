# Agent Notes: carrental-zoho-importer

## Purpose
Convert CarRental Excel exports into Zoho Books import CSVs (contacts + invoices), with mapping driven by config and template headers.

## Typical workflow
- Put XLSX exports in `inputs/` and template CSVs in `templates/`.
- Run `npm run inspect:json` to generate `out/_inspect.json`.
- Run `npm run map:help` to see mapping suggestions.
- Run `npm run build` to generate `out/contacts.csv`, `out/invoices.csv`, `out/_diagnostics.json`.

## Key files
- `src/cli.js`: CLI wrapper, loads Excel + mapping + templates, writes outputs.
- `src/core/index.js`: orchestration for contacts + invoices.
- `src/core/contacts.js`: builds contacts; uses currency normalization + defaults.
- `src/core/invoices.js`: builds invoice line items; enforces contact currency.
- `src/core/excel.js`: ExcelJS reader (header row + data rows).
- `src/core/discover.js`: picks columns from candidate lists (exact or fuzzy token match).
- `src/core/normalize.js`: header normalization, number/date parsing, currency normalization.
- `src/inspect.js`: scans XLSX headers + sample values.
- `src/map-help.js`: suggests column candidates based on inspect output.
- `config/mapping.json`: input globs, column candidates, output mapping, defaults.
- `templates/*.csv`: output column order is taken from header row here.

## Data flow summary
- `readExcelAsObjects` returns `{ header, rows }` for each input.
- `pickColumn` selects the first candidate that matches a normalized header.
- `buildContacts` maps rows to internal contact fields and builds a lookup by source id.
- `buildInvoiceLines` maps invoice rows to line items and uses contact currency.
- `projectRows` (CLI) maps internal fields to Zoho CSV columns defined by templates.

## Important behaviors
- Currency rule: invoice currency is forced to the matched contact currency (default if missing).
- If a contact is missing for an invoice, a warning is added and output still happens.
- `Tax Name` can be fixed or derived via `mapping.derived.invoices.taxName`.
- Output columns that do not map to an internal key are emitted as blank strings.

## Gotchas / risks
- `mapping.fixed.invoices.quantity` is the key used in code, but `mapping.json` currently has `fixed.invoices.lineQty`. That means the fixed quantity override is not applied unless the key is renamed.
- `readCsvHeaderColumns` uses naive CSV splitting, so quoted headers with commas would need a parser upgrade.
- Fuzzy header matching uses token containment, which can select unintended headers if names overlap.

## Fast debug checklist
- Verify `inputs` glob patterns match filenames.
- Confirm sheet index/name and header row in `config/mapping.json`.
- Run `npm run inspect:json` then `npm run map:help` and review `out/_inspect.json`.
- Check `out/_diagnostics.json` for picked columns and warnings.
