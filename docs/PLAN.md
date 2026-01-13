# CarRental → Zoho Books Importer (Plan)

## Goal
Transform CarRental exports into Zoho Books import CSVs:
- Contacts (customers) CSV
- Invoices CSV (flattened: one row per line item)
Optionally later:
- Payments CSV
- Commissions (bills/vendor credits) CSV

Critical constraint:
- Each customer has a currency field; invoices for that customer MUST use the same currency.

## Inputs (current)
From an input folder:
- carrental.contacts*.xlsx
- carrental.invoices*.xlsx
- carrental.reservationpayments*.xlsx
- carrental.tocommissions*.xlsx

## Outputs (current)
To an output folder:
- contacts.csv  (Zoho import format)
- invoices.csv  (Zoho import format)
- _diagnostics.json (stats + warnings + missing mappings)
- _errors.csv (optional human-readable list)

Output column order and naming is driven by template CSV headers:
- templates/sample_contacts_new.csv
- templates/sample_zoho_invoices.csv

## Architecture
Split into two layers:

### 1) Core (pure-ish)
- Reads Excel files → arrays of objects
- Normalizes fields (dates, currency codes, numbers)
- Joins:
  - invoices → contacts (by customer id or name)
  - optionally payments/commissions later
- Produces:
  - contacts rows for Zoho CSV
  - invoice line rows for Zoho CSV
  - diagnostics structure

Core is designed to be called by:
- CLI (v1)
- Web UI controller / API endpoint (v2)
- Zoho API posting pipeline (v3)

### 2) CLI (thin wrapper)
- Locates input files via glob patterns
- Loads mapping config JSON
- Loads template CSV headers (for output column ordering)
- Calls core
- Writes CSV outputs + diagnostics

## Mapping Strategy
We do NOT hardcode your Excel column names.

We use:
- config/mapping.json with:
  - input globs + sheet index/name + header row
  - candidate column names for each required field
  - output column mapping (Zoho column -> internal field)
  - currency normalization map (e.g., NAf -> ANG)

Plus:
- auto-detect helper:
  - fuzzy matches headers like "E-mail" vs "Email"
  - prints a “what I picked” summary into diagnostics

## Currency Rule
1) Determine each contact’s currency from contacts export.
2) When building invoices:
   - find invoice’s customer
   - set invoice currency to contact currency
   - if invoice has its own currency and it differs:
     - warn + force to contact currency (or configurable fail-fast)

## Validation & Diagnostics
- Missing customer match → add warning; optionally create stub contact
- Missing required output values → add warning + write empty cell
- Produce `_diagnostics.json`:
  - counts: contacts read, invoices read, invoices written, etc.
  - column picks (auto-detect decisions)
  - currency mismatch warnings
  - unmapped columns seen in input

## Future Versions
### V2 (Web UI)
- Upload XLSX files
- Preview normalized contacts/invoices
- Edit mappings in UI and save mapping.json
- Download CSV outputs

### V3 (Zoho API)
- Add Zoho OAuth + token store
- Create/update contacts first
- Create invoices
- Optionally apply payments
- Store source→zoho ID mappings in a small DB table
