# FleetCRM — Travel CRM & Admin Operations Command Center

[![Deploy Travel CRM Website](https://github.com/devireddykrishna/Travel-Crm/actions/workflows/depoly.yml/badge.svg)](https://github.com/devireddykrishna/Travel-Crm/actions/workflows/depoly.yml)
[![Build Travel CRM Android APK](https://github.com/devireddykrishna/Travel-Crm/actions/workflows/android-apk.yml/badge.svg)](https://github.com/devireddykrishna/Travel-Crm/actions/workflows/android-apk.yml)

**FleetCRM** is a complete Travel Agency & Fleet Operations CRM platform built for Indian travel operators and fleet managers. It brings together the **Tenant Web Portal**, the **Master Admin SaaS Dashboard**, and the native **Android Kotlin & Jetpack Compose** application backed by a shared **Cloud Firestore** database for real-time cross-device synchronisation.

---

## 🌐 Live Website Links (GitHub Pages)

- **Tenant Login (Main Travel CRM Website):**
  👉 **[Open Tenant Login Portal](https://devireddykrishna.github.io/Travel-Crm/)** (`https://devireddykrishna.github.io/Travel-Crm/`)
- **Master Admin Login (Platform Administration Portal):**
  👉 **[Open Master Admin Portal](https://devireddykrishna.github.io/Travel-Crm/master-admin/)** (`https://devireddykrishna.github.io/Travel-Crm/master-admin/`)

---

## ⚙️ GitHub Actions Workflows

- **Website Deployment Workflow (`depoly.yml`):**
  👉 **[View Website Deployment Runs & Logs](https://github.com/devireddykrishna/Travel-Crm/actions/workflows/depoly.yml)**
- **Android APK Build Workflow (`android-apk.yml`):**
  👉 **[View Android APK Build Runs & Logs](https://github.com/devireddykrishna/Travel-Crm/actions/workflows/android-apk.yml)**
- **All Repository Actions & Build History:**
  👉 **[Open GitHub Actions Dashboard](https://github.com/devireddykrishna/Travel-Crm/actions)**

---

## 📲 Android APK Download Instructions

GitHub Actions automatically synchronizes the latest tenant website from `public/` into `android/app/src/main/assets/travel-crm-website/` (excluding `master-admin/` and design screenshots), builds the verified Android Debug APK (`:app:assembleDebug`), uploads it as a **Workflow Artifact** (`Travel-CRM-Android-APK`, retained for 30 days), and publishes a **GitHub Release** with the predictable filename **`FleetCRM-debug.apk`**.

- **Direct Latest APK Download (GitHub Release):**
  👉 **[Download Latest FleetCRM-debug.apk](https://github.com/devireddykrishna/Travel-Crm/releases/latest/download/FleetCRM-debug.apk)**
- **All Android APK Releases:**
  👉 **[View GitHub Releases](https://github.com/devireddykrishna/Travel-Crm/releases)**
- **Build History & Complete Logs:**
  👉 **[View Android APK Build History & Logs](https://github.com/devireddykrishna/Travel-Crm/actions/workflows/android-apk.yml)**

### Alternative: Download from GitHub Actions Artifact
1. Open the **[Android APK Build Workflow](https://github.com/devireddykrishna/Travel-Crm/actions/workflows/android-apk.yml)**.
2. Click the latest workflow run marked with a **green checkmark** (`Build Travel CRM Android APK`).
3. Scroll down to the **Artifacts** section at the bottom of the run summary.
4. Click **`Travel-CRM-Android-APK`** to download the ZIP archive, extract `FleetCRM-debug.apk`, and install it on your Android device.

---

## 📖 Project Documentation

### 1. Travel CRM Overview
FleetCRM is designed to manage end-to-end travel agency operations—from customer enquiries and vehicle/driver dispatch to GST invoicing, trip expense settlement, and multi-tenant SaaS administration—using a unified data model across Web and Android:

```text
public/               → Original Tenant Travel CRM Web Application
public/master-admin/  → Original Master Admin SaaS Portal
android/              → Native Android Kotlin + Jetpack Compose Application
.github/workflows/    → Independent Website Deployment & Android APK CI Pipelines
```

### 2. Tenant Admin Features (`public/`)
- **Dashboard Overview:** Live operational summary cards, revenue insights, pending collections, and compliance reminders.
- **Leads & Follow-up Alarms:** Lead capture, quote tracking, follow-up alarm notifications, and lead-to-booking conversion.
- **Booking History & Booking Forms:** Full trip booking lifecycle (`Upcoming`, `Active`, `Completed`, `Cancelled`), pickup/drop routing, and integrated fare/expense entry.
- **Invoices History & Printable GST Invoices:** Automated invoice generation, PDF/print-ready GST tax invoices with CGST/SGST splits, and payment status tracking.
- **GST Tax Details:** Dedicated GST ledger supporting `0%`, `5%`, `12%`, and `18%` tax slabs.
- **Vehicles Maintenance:** Fleet inventory, service schedules, next-service notes, and Insurance / Fitness / PUC compliance tracking.
- **Driver Roster:** Chauffeur directory, licence/KYC details, vehicle assignments, and duty status management.
- **Trip Details & Expenses:** Trip-level settlement tracking fuel, driver bata, toll, parking, and miscellaneous expenses.
- **Payments Ledger:** Receipts and operational expense ledger (EMIs, vehicle expenses, maintenance, office, and other expenses).
- **Customer Data:** Saved customer & corporate GSTIN profiles with booking history and receivable balances.
- **Reports & Export / System Settings:** Financial reports, backup/export tools, subscription overview, and workspace configuration.

### 3. Master Admin Features (`public/master-admin/`)
- **Overview Dashboard & Analytics:** Platform-wide KPIs for company registrations, active tenants, monthly revenue, user growth, and booking statistics.
- **Companies & Subscriptions Management:** Onboard, activate, suspend, or renew tenant travel agencies and monitor subscription renewals.
- **Users, Plans & Pricing:** Manage platform users, role-based access control (RBAC), and subscription plans.
- **Payments & Cloud Storage Monitoring:** Track platform billing and monthly/yearly Firestore/storage utilisation.
- **Reports, Notifications & Support Tickets:** Operational reporting, platform-wide notifications, and tenant support ticket resolution.
- **Platform Settings:** Admin credentials, email/SMS configuration, PDF/invoice defaults, and security/backup logs.

### 4. Firebase Integration
Both the Tenant Web Portal (`public/firebase-sync.js`, `public/sync-core.js`) and the Android application (`android/`) connect to the same Firebase backend for real-time synchronisation:
- **Firebase Project ID:** `gen-lang-client-0224613684`
- **Cloud Firestore Database ID:** `ai-studio-android-fleetcrm-61d992d8-92f0-4625-8171-eaeac1d244ea`
- **Services Used:** Firebase Authentication (Google Sign-In and operator access), Cloud Firestore with strict user-scoped security rules (`firestore.rules`), and schema definitions (`firebase-blueprint.json`, `firestore.indexes.json`).

### 5. Android Application Details (`android/`)
- **Tech Stack:** Kotlin, Jetpack Compose (Material 3), Cloud Firestore, Room local database, and Google Sign-In (`CredentialManager`).
- **Package / Application ID:** `com.aistudio.travelcrm.vxqplm`
- **SDK & Build Toolchain:** `minSdk 24`, `targetSdk 36`, `compileSdk 36`, JDK `21`, Gradle Wrapper `9.3.1`.
- **Key Capabilities:** Offline-first Room persistence with bidirectional Firestore sync, GST PDF invoice generation, Excel financial exports, booking/lead reminder alarms, and bundled local web assets.

---

## 🚀 Deployment & Build Instructions

### Website Deployment (GitHub Pages)
1. In your GitHub repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
2. Any push to `main` modifying website files (outside `android/**` and `.github/workflows/android-apk.yml`) automatically triggers **[Deploy Travel CRM Website](https://github.com/devireddykrishna/Travel-Crm/actions/workflows/depoly.yml)**.
3. The workflow packages `public/` (including `public/master-admin/`), excludes reference screenshots and temporary archives, verifies all required assets, and publishes to GitHub Pages.
4. You can also trigger a deployment manually via **Actions → Deploy Travel CRM Website → Run workflow**.

### Android Debug APK Build (GitHub Actions)
1. Ensure the repository secret **`GOOGLE_SERVICES_JSON`** is configured under **Settings → Secrets and variables → Actions** with the Firebase Android configuration for `com.aistudio.travelcrm.vxqplm` (including the Web OAuth client `client_type: 3` for `R.string.default_web_client_id`).
2. Ensure the repository secret **`DEBUG_KEYSTORE_BASE64`** is configured with a single base64-encoded `debug.keystore` (`alias: androiddebugkey`, `storepass: android`). The workflow enforces this stable signing key and refuses to generate random per-build keys so updates install cleanly without signature mismatches.
3. Any push or pull request to `main` affecting `android/**`, `public/**`, or `.github/workflows/android-apk.yml` automatically runs **[Build Travel CRM Android APK](https://github.com/devireddykrishna/Travel-Crm/actions/workflows/android-apk.yml)**: it runs `android/scripts/sync-web-assets.sh`, builds `./gradlew :app:assembleDebug`, verifies package ID `com.aistudio.travelcrm.vxqplm` and the Accounts module, uploads `FleetCRM-debug.apk` as an Artifact, and publishes the latest GitHub Release (on `push` / `workflow_dispatch`).
4. To build manually at any time, open the workflow page and click **Run workflow**.
