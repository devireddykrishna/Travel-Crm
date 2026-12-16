# FleetCRM — Travel CRM & Admin Operations Command Center

React + TypeScript + Tailwind CSS web application for travel agencies and fleet operators.

## Core Modules

- **Command Center Overview**: Gross billed revenue, GST collected, net trip margin, pending receivables, live fleet readiness, category revenue breakdown, and statutory vehicle compliance alerts.
- **Bookings & GST Billing**: Trip lifecycle management (`Active`, `Completed`, `Cancelled`), GST slab computation (`0%–28%`), printable GST Tax Invoices with CGST/SGST split, and exact 5-field trip operating expenses (`fuelExpense`, `driverBata`, `tollExpense`, `parkingExpense`, `otherExpense`).
- **Drivers Roster**: Chauffeur directory with commercial license & KYC tracking, vehicle assignments, duty status cycling (`Available`, `On Trip`, `Off Duty`), trip counts, and allowance earnings.
- **Fleet & Maintenance**: Vehicle inventory across `Sedans`, `Compact SUVs`, `SUVs`, and `Tourist Travellers` with odometer schedules, maintenance spend, and Insurance / Fitness / PUC expiry monitoring.
- **Leads Pipeline**: Travel inquiry management (`New`, `Quoted`, `Converted`, `Lost`), referral commission tracking, and 1-click conversion into active bookings.
- **Customers & Corporate Accounts**: Corporate GSTIN billing profiles, cumulative bookings, billed totals, and pending receivable balances.
- **Operational Payments Ledger**: Standalone tracking for EMIs, driver advances, salaries, office rent, and workshop repairs with optional booking linkage.
- **Workspace Settings & Backup**: Agency GSTIN and invoice prefix configuration, subscription plan summary, and deduplicated JSON backup/import.

## Development

```bash
npm install
npm run dev
```
