# Pre-Accounting Database Schema & Backup Manifest (Phase 1 Baseline)

**Snapshot Timestamp:** 2026-12-17  
**Firebase Project:** `gen-lang-client-0224613684`  
**Firestore Named Database ID:** `ai-studio-android-fleetcrm-61d992d8-92f0-4625-8171-eaeac1d244ea`  
**Backup Location:** `/backups/pre_accounting_phase1/` (verified via `BACKUP_MANIFEST.sha256`)

---

## 1. Pre-Change Backup Inventory & SHA-256 Checksums

All critical codebase, Firebase schema/rules, sync, and UI files were snapshotted verbatim before any accounting changes:

| File | SHA-256 | Backup Path |
|---|---|---|
| `firestore.rules` | `b16af2dced0aa666f8a9c34787d016d541ec336ee8b7ccb5203d2bfc79314637` | `backups/pre_accounting_phase1/firestore.rules` |
| `firebase-blueprint.json` | `e89e072422f195b515cd4dd43fce5a6579ceabd1138366f51c6e1a299b1a65f6` | `backups/pre_accounting_phase1/firebase-blueprint.json` |
| `firestore.indexes.json` | `6742255415c36daf631b52f233039190af819205cc41fa58d07dd7d9e180c2b9` | `backups/pre_accounting_phase1/firestore.indexes.json` |
| `package.json` | `491ede026e060f9c0b61f5b7d2b54d7f5101246257460518ee78fc2e13892705` | `backups/pre_accounting_phase1/package.json` |
| `public/sync-core.js` | `516d59ac7e638d93032b350fbf87ac7960048d1a07a45b67a7a0bdda582f83d6` | `backups/pre_accounting_phase1/public/sync-core.js` |
| `public/firebase-sync.js` | `aae5d93ce1f68c86a945192c83242a9fc787b7eb683fff3517d075aee83a1495` | `backups/pre_accounting_phase1/public/firebase-sync.js` |
| `public/app.js` | `89736bc88aa87b8a5336cffb5a7da879b77bbced27d15ad1bb4d05231b6c65bd` | `backups/pre_accounting_phase1/public/app.js` |
| `public/styles.css` | `43828f1fc54ce9de1fd7c4a6aef409ba1e38c22b6d9e576e6af5cd0460ab1cfd` | `backups/pre_accounting_phase1/public/styles.css` |
| `public/index.html` | `8651c68a16ad3fd10871768e5664ed2e775db125e6d1bc482a575774b976a483` | `backups/pre_accounting_phase1/public/index.html` |
| `public/sw.js` | `d5a01d7e355c09d46e0820d2cbd8cf9298e0d2b9f673d0fd18a07718e6c39898` | `backups/pre_accounting_phase1/public/sw.js` |

---

## 2. Existing Cloud Firestore Schema (7 Tenant-Scoped Subcollections)

All Firestore documents are tenant-isolated under `/users/{userId}/...` using `isOwner(userId)` (`request.auth != null && request.auth.uid == userId`), `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars), strict `keys().hasAll(...)`, `keys().hasOnly(...)`, `diff(existing()).affectedKeys().hasOnly(...)`, immutable `userId`/`createdAt`, and server `request.time` bounds.

**Guarantee:** Phase 1 & Phase 2 **DO NOT** alter, drop, or add fields to any of these 7 collections. Existing Android (`CrmModels.kt`, `CrmRepository.kt`, `FirestorePayloadMapper.kt`) and Web records remain 100% untouched.

### 2.1 `/users/{userId}/workspace/profile` (`WorkspaceProfile`)
- **Operations:** `get`, `list`, `create`, `update` (`delete: false`, `docId == 'profile'`).
- **Required fields:** `userId`, `agencyName`, `agencyGstin`, `defaultGstPercent`, `createdAt`, `updatedAt`.
- **Optional fields:** `companyName`, `businessType`, `fleetSize`, `website`, `ownerName`, `ownerDesignation`, `ownerPhone`, `companyAddress`, `city`, `state`, `pincode`, `cityState`, `mobileNumber`, `alternatePhone`, `businessEmail`, `whatsappNumber`, `panNumber`, `invoicePrefix`, `paymentMethod`, `selectedPlanId`, `registeredAtMillis`, `subPlanId`, `subPlanName`, `subPriceInr`, `subIsTrial`, `subCouponCode`, `subActivatedAtMillis`, `subExpiresAtMillis`, `version`, `clientUpdatedAtMs`.

### 2.2 `/users/{userId}/bookings/{bookingId}` (`Booking`)
- **Operations:** `get`, `list`, `create`, `update`, `delete`.
- **Required fields:** `userId`, `customerName`, `customerPhone`, `pickupLocation`, `dropLocation`, `vehicleCategory`, `vehicleNumber`, `driverName`, `tripStatus` (`Active|Completed|Cancelled`), `paymentStatus` (`Paid|Pending`), `paymentChannel`, `baseAmount`, `gstAmount`, `totalAmount`, `expenseAmount`, `distanceKm`, `tripDate`, `createdAt`, `updatedAt`.
- **Optional fields:** `companyName`, `customerAddress`, `tripPackage`, `pickupTime`, `vehicleModel`, `driverPhone`, `tollCharges`, `parkingCharges`, `gstPercent` (`0..28`), `fuelExpense`, `driverBata`, `tollExpense`, `parkingExpense`, `otherExpense`, `expenseNotes`, `version`, `clientUpdatedAtMs`.
- **Accounting Source Role:** Primary source for Booking Revenue, Customer Receivables (`Pending`), Output GST, and Direct Trip Operating Expenses (`fuelExpense`, `driverBata`, `tollExpense`, `parkingExpense`, `otherExpense`).

### 2.3 `/users/{userId}/payments/{paymentId}` (`PaymentRecord`)
- **Operations:** `get`, `list`, `create`, `update`, `delete`.
- **Required fields:** `userId`, `paymentCategory`, `paymentNotes`, `amount`, `paymentChannel`, `paymentStatus` (`Paid|Pending`), `paymentDate`, `createdAt`, `updatedAt`.
- **Optional fields:** `paidTo`, `recipientPhone`, `referenceNumber`, `bookingId`, `version`, `clientUpdatedAtMs`.
- **Accounting Source Role:** Source for EMI Payments, Driver/Staff Salaries, Rent, Vehicle/Maintenance/Office/Other Operational Expenses, Advances, and Incoming Customer Receipts (distinguished via `isIncomingCustomerReceipt` so receipts are never treated as expenses).

### 2.4 `/users/{userId}/vehicles/{vehicleId}` (`Vehicle`)
- **Operations:** `get`, `list`, `create`, `update`, `delete`.
- **Required fields:** `userId`, `registrationNumber`, `modelName`, `category`, `status` (`Available|On Trip|Maintenance`), `maintenanceCost`, `nextServiceDate`, `serviceNotes`, `createdAt`, `updatedAt`.
- **Optional fields:** `manufacturingYear`, `serviceDate`, `serviceKilometers`, `presentRunningKilometers`, `nextServiceKilometers`, `partsChanged`, `insuranceDetails`, `insuranceExpiryDate`, `fitnessDetails`, `fitnessExpiryDate`, `pollutionDetails`, `pollutionExpiryDate`, `version`, `clientUpdatedAtMs`.
- **Web-Only Local Extensions (not pushed directly to Firestore `vehicles` doc):** `serviceHistory` (array of service records `{ id, serviceDate, odometerKm, serviceDetails, cost, note }`), `uploadedDocs`.
- **Accounting Source Role:** Source for Fleet Fixed Assets (when registered in Asset Register for depreciation) and Fleet Maintenance Expenses (cross-checked against `Maintenance Expenses` payment records to flag potential duplicates for review).

### 2.5 `/users/{userId}/drivers/{driverId}` (`Driver`)
- **Required fields:** `userId`, `name`, `phone`, `licenseNumber`, `assignedVehicle`, `vehicleCategory`, `status` (`Available|On Trip|Off Duty`), `tripsCompleted`, `earningsTotal`, `createdAt`, `updatedAt`.
- **Optional fields:** `address`, `aadharNumber`, `selfiePhotoUri`, `documentsUploaded`, `version`, `clientUpdatedAtMs`.
- **Web-Only Local Extensions:** `uploadedDocs` (data URLs / metadata).

### 2.6 `/users/{userId}/customers/{customerId}` (`Customer`)
- **Required fields:** `userId`, `name`, `phone`, `email`, `companyName`, `gstin`, `totalBookings`, `totalBilled`, `pendingBalance`, `createdAt`, `updatedAt`.
- **Optional fields:** `address`, `version`, `clientUpdatedAtMs`.

### 2.7 `/users/{userId}/leads/{leadId}` (`Lead`)
- **Required fields:** `userId`, `clientName`, `clientPhone`, `routeSummary`, `preferredCategory`, `quotedAmount`, `status`, `source`, `createdAt`, `updatedAt`.
- **Optional fields:** `customerAddress`, `clientEmail`, `pickupLocation`, `dropLocation`, `travelDateTime`, `tripType`, `priority`, `passengersCount`, `tripNotes`, `referrerName`, `referrerPhone`, `referrerOrganization`, `referralCommission`, `commissionStatus`, `referenceNotes`, `version`, `clientUpdatedAtMs`.
- **Accounting Role:** Non-posting pipeline data (excluded from P&L/Balance Sheet until converted to a Booking).

---

## 3. Existing Web `localStorage` & Master Admin Data Layout

- **`fleetcrm_email_accounts`**: Account credentials & team role mappings.
- **`fleetcrm_google_accounts`**: Cached Google OAuth account display entries.
- **`fleetcrm_active_account_session`**: Current active tenant email/provider session.
- **`fleetcrm_user_data_<workspaceKey>`**: Full tenant workspace JSON `{ bookings, drivers, vehicles, leads, customers, payments, teamUsers, storageFiles, subscription, companyRegistration, settings }`.
- **`travel_crm_master_admin_local_db_v1`**: Master Admin local database (companies, subscriptions, payments, invoices, storage telemetry, audit logs).
- **`POST /api/sync/crm-snapshot`**: Telemetry push from Web CRM to Master Admin (`source`, `email`, `company_name`, `subscription`, `bookings`, `storage`, `storage_files`, `stats`).

---

## 4. Phase 1 & 2 Additive Isolation Strategy

All new Financial Accounting, Loan/EMI Schedule, Fixed Asset, Configurable FY/AY Tax & Depreciation Rules, Double-Entry Journals, Review Queue Decisions, and Immutable Audit Logs will be persisted:
1. Locally inside `fleetcrm_user_data_<workspaceKey>.accounting` (never mutating `bookings`, `payments`, `vehicles`, `customers`, `drivers`, or `leads`).
2. In Cloud Firestore under **new, additive subcollections** under `/users/{userId}/`:
   - `/users/{userId}/accounting_config/{docId}` (`default` — FY setup, opening balances, configurable FY/AY tax & depreciation rulesets, loans & fixed asset registers, review confirmation decisions).
   - `/users/{userId}/accounting_journals/{entryId}` (posted double-entry journal vouchers & auditable manual/override adjustment vouchers with idempotent `sourceKey`).
   - `/users/{userId}/accounting_audit_logs/{logId}` (append-only immutable accounting audit trail — `update` and `delete` strictly denied in `firestore.rules`).
