package com.example.data

import com.google.firebase.firestore.FieldValue

/**
 * Canonical Firestore document payload builders aligned 1:1 with firestore.rules
 * and public/travel-crm-website/sync-core.js.
 *
 * Guarantees:
 * - Never includes an "id" key inside document data (protects Android @DocumentId).
 * - Clamps string lengths and non-negative numeric bounds to match firestore.rules.
 * - Normalizes enum values so Android and Chrome records remain 100% interchangeable.
 * - Increments monotonic `version` and stamps `clientUpdatedAtMs` + server timestamps.
 */
object FirestorePayloadMapper {

  private fun bound(value: String, maxLen: Int): String = value.trim().take(maxLen)

  private fun nonNeg(value: Long, maxVal: Long): Long = value.coerceIn(0L, maxVal)

  private fun normalizeVehicleCategory(raw: String): String = when (raw.trim().lowercase()) {
    "sedan", "sedans" -> "Sedan"
    "compact suv", "compact suvs" -> "Compact SUVs"
    "suv", "suvs" -> "SUVs"
    "tourist traveller", "tourist travellers", "tempo traveller" -> "Tourist Travellers"
    else -> "Sedan"
  }

  private fun normalizeTripStatus(raw: String): String = when (raw.trim().lowercase()) {
    "completed" -> "Completed"
    "cancelled", "canceled" -> "Cancelled"
    "active" -> "Active"
    "en route", "enroute" -> "En Route"
    else -> "Completed"
  }

  private fun normalizePaymentStatus(raw: String): String =
    if (raw.trim().equals("Paid", ignoreCase = true)) "Paid" else "Pending"

  private fun normalizeDriverStatus(raw: String): String = when (raw.trim().lowercase()) {
    "available" -> "Available"
    "on trip", "ontrip" -> "On Trip"
    "off duty", "offduty" -> "Off Duty"
    else -> "Available"
  }

  private fun normalizeVehicleStatus(raw: String): String = when (raw.trim().lowercase()) {
    "available" -> "Available"
    "on trip", "ontrip" -> "On Trip"
    "maintenance" -> "Maintenance"
    else -> "Available"
  }

  fun bookingBaseFields(b: Booking, nextVersion: Long, nowMs: Long): MutableMap<String, Any> {
    val safeFuel = nonNeg(b.fuelExpense, 100_000_000L)
    val safeBata = nonNeg(b.driverBata, 100_000_000L)
    val safeToll = nonNeg(b.tollExpense, 100_000_000L)
    val safeParking = nonNeg(b.parkingExpense, 100_000_000L)
    val safeOther = nonNeg(b.otherExpense, 100_000_000L)
    val exactTripExpenseTotal = safeFuel + safeBata + safeToll + safeParking + safeOther

    return linkedMapOf(
      "customerName" to bound(b.customerName, 120),
      "companyName" to bound(b.companyName, 120),
      "customerAddress" to bound(b.customerAddress, 300),
      "customerPhone" to bound(b.customerPhone, 30),
      "pickupLocation" to bound(b.pickupLocation, 140),
      "dropLocation" to bound(b.dropLocation, 140),
      "tripPackage" to bound(b.tripPackage.ifBlank { "One-Way Cab" }, 60),
      "vehicleCategory" to normalizeVehicleCategory(b.vehicleCategory),
      "vehicleModel" to bound(b.vehicleModel, 80),
      "vehicleNumber" to bound(b.vehicleNumber, 40),
      "driverName" to bound(b.driverName, 100),
      "driverPhone" to bound(b.driverPhone, 30),
      "tripStatus" to normalizeTripStatus(b.tripStatus),
      "paymentStatus" to normalizePaymentStatus(b.paymentStatus),
      "paymentChannel" to bound(b.paymentChannel.ifBlank { "UPI" }, 40),
      "baseAmount" to nonNeg(b.baseAmount, 100_000_000L),
      "tollCharges" to nonNeg(b.tollCharges, 100_000_000L),
      "parkingCharges" to nonNeg(b.parkingCharges, 100_000_000L),
      "gstAmount" to nonNeg(b.gstAmount, 100_000_000L),
      "gstPercent" to nonNeg(b.gstPercent, 28L),
      "totalAmount" to nonNeg(b.totalAmount, 200_000_000L),
      "expenseAmount" to nonNeg(exactTripExpenseTotal, 100_000_000L),
      "fuelExpense" to safeFuel,
      "driverBata" to safeBata,
      "tollExpense" to safeToll,
      "parkingExpense" to safeParking,
      "otherExpense" to safeOther,
      "expenseNotes" to bound(b.expenseNotes, 400),
      "distanceKm" to nonNeg(b.distanceKm, 1_000_000L),
      "tripDate" to bound(b.tripDate, 40),
      "pickupTime" to bound(b.pickupTime, 40),
      "version" to nextVersion.coerceAtLeast(1L),
      "clientUpdatedAtMs" to nowMs.coerceAtLeast(0L),
      "updatedAt" to FieldValue.serverTimestamp(),
    )
  }

  fun bookingCreatePayload(b: Booking, uid: String, nowMs: Long = System.currentTimeMillis()): Map<String, Any> {
    return bookingBaseFields(b, b.version.coerceAtLeast(1L), nowMs).apply {
      put("userId", uid)
      put("createdAt", FieldValue.serverTimestamp())
    }
  }

  fun bookingUpdatePayload(b: Booking, nowMs: Long = System.currentTimeMillis()): Map<String, Any> {
    return bookingBaseFields(b, b.version.coerceAtLeast(1L) + 1L, nowMs)
  }

  fun driverBaseFields(d: Driver, nextVersion: Long, nowMs: Long): MutableMap<String, Any> = linkedMapOf(
    "name" to bound(d.name, 100),
    "phone" to bound(d.phone, 30),
    "address" to bound(d.address, 250),
    "licenseNumber" to bound(d.licenseNumber, 60),
    "aadharNumber" to bound(d.aadharNumber, 40),
    "selfiePhotoUri" to bound(d.selfiePhotoUri, 500),
    "documentsUploaded" to bound(d.documentsUploaded, 500),
    "assignedVehicle" to bound(d.assignedVehicle, 120),
    "vehicleCategory" to normalizeVehicleCategory(d.vehicleCategory),
    "status" to normalizeDriverStatus(d.status),
    "tripsCompleted" to nonNeg(d.tripsCompleted, 1_000_000L),
    "earningsTotal" to nonNeg(d.earningsTotal, 1_000_000_000L),
    "version" to nextVersion.coerceAtLeast(1L),
    "clientUpdatedAtMs" to nowMs.coerceAtLeast(0L),
    "updatedAt" to FieldValue.serverTimestamp(),
  )

  fun driverCreatePayload(d: Driver, uid: String, nowMs: Long = System.currentTimeMillis()): Map<String, Any> =
    driverBaseFields(d, d.version.coerceAtLeast(1L), nowMs).apply {
      put("userId", uid)
      put("createdAt", FieldValue.serverTimestamp())
    }

  fun driverUpdatePayload(d: Driver, nowMs: Long = System.currentTimeMillis()): Map<String, Any> =
    driverBaseFields(d, d.version.coerceAtLeast(1L) + 1L, nowMs)

  fun vehicleBaseFields(v: Vehicle, nextVersion: Long, nowMs: Long): MutableMap<String, Any> = linkedMapOf(
    "registrationNumber" to bound(v.registrationNumber, 40),
    "modelName" to bound(v.modelName, 100),
    "manufacturingYear" to bound(v.manufacturingYear, 20),
    "category" to normalizeVehicleCategory(v.category),
    "status" to normalizeVehicleStatus(v.status),
    "maintenanceCost" to nonNeg(v.maintenanceCost, 100_000_000L),
    "serviceDate" to bound(v.serviceDate, 40),
    "nextServiceDate" to bound(v.nextServiceDate, 40),
    "serviceKilometers" to nonNeg(v.serviceKilometers, 10_000_000L),
    "presentRunningKilometers" to nonNeg(v.presentRunningKilometers, 10_000_000L),
    "nextServiceKilometers" to nonNeg(v.nextServiceKilometers, 10_000_000L),
    "partsChanged" to bound(v.partsChanged, 250),
    "insuranceDetails" to bound(v.insuranceDetails, 120),
    "insuranceExpiryDate" to bound(v.insuranceExpiryDate, 40),
    "fitnessDetails" to bound(v.fitnessDetails, 120),
    "fitnessExpiryDate" to bound(v.fitnessExpiryDate, 40),
    "pollutionDetails" to bound(v.pollutionDetails, 120),
    "pollutionExpiryDate" to bound(v.pollutionExpiryDate, 40),
    "serviceNotes" to bound(v.serviceNotes, 500),
    "version" to nextVersion.coerceAtLeast(1L),
    "clientUpdatedAtMs" to nowMs.coerceAtLeast(0L),
    "updatedAt" to FieldValue.serverTimestamp(),
  )

  fun vehicleCreatePayload(v: Vehicle, uid: String, nowMs: Long = System.currentTimeMillis()): Map<String, Any> =
    vehicleBaseFields(v, v.version.coerceAtLeast(1L), nowMs).apply {
      put("userId", uid)
      put("createdAt", FieldValue.serverTimestamp())
    }

  fun vehicleUpdatePayload(v: Vehicle, nowMs: Long = System.currentTimeMillis()): Map<String, Any> =
    vehicleBaseFields(v, v.version.coerceAtLeast(1L) + 1L, nowMs)

  fun leadBaseFields(l: Lead, nextVersion: Long, nowMs: Long): MutableMap<String, Any> = linkedMapOf(
    "clientName" to bound(l.clientName, 120),
    "clientPhone" to bound(l.clientPhone, 30),
    "customerAddress" to bound(l.customerAddress, 300),
    "clientEmail" to bound(l.clientEmail, 120),
    "pickupLocation" to bound(l.pickupLocation, 140),
    "dropLocation" to bound(l.dropLocation, 140),
    "routeSummary" to bound(l.routeSummary, 160),
    "travelDateTime" to bound(l.travelDateTime, 60),
    "tripType" to bound(l.tripType.ifBlank { "One-Way Cab" }, 60),
    "preferredCategory" to bound(l.preferredCategory.ifBlank { "AC Sedan (Dzire / Aura / Amaze)" }, 80),
    "quotedAmount" to nonNeg(l.quotedAmount, 100_000_000L),
    "status" to bound(l.status.ifBlank { "New (Fresh Inquiry)" }, 60),
    "priority" to bound(l.priority.ifBlank { "Medium" }, 30),
    "passengersCount" to nonNeg(l.passengersCount.coerceAtLeast(1L), 500L),
    "tripNotes" to bound(l.tripNotes, 500),
    "source" to bound(l.source.ifBlank { "Direct Phone Call" }, 60),
    "referrerName" to bound(l.referrerName, 120),
    "referrerPhone" to bound(l.referrerPhone, 30),
    "referrerOrganization" to bound(l.referrerOrganization, 120),
    "referralCommission" to bound(l.referralCommission, 60),
    "commissionStatus" to bound(l.commissionStatus.ifBlank { "None (No Commission)" }, 60),
    "referenceNotes" to bound(l.referenceNotes, 500),
    "version" to nextVersion.coerceAtLeast(1L),
    "clientUpdatedAtMs" to nowMs.coerceAtLeast(0L),
    "updatedAt" to FieldValue.serverTimestamp(),
  )

  fun leadCreatePayload(l: Lead, uid: String, nowMs: Long = System.currentTimeMillis()): Map<String, Any> =
    leadBaseFields(l, l.version.coerceAtLeast(1L), nowMs).apply {
      put("userId", uid)
      put("createdAt", FieldValue.serverTimestamp())
    }

  fun leadUpdatePayload(l: Lead, nowMs: Long = System.currentTimeMillis()): Map<String, Any> =
    leadBaseFields(l, l.version.coerceAtLeast(1L) + 1L, nowMs)

  fun customerBaseFields(c: Customer, nextVersion: Long, nowMs: Long): MutableMap<String, Any> = linkedMapOf(
    "name" to bound(c.name, 120),
    "address" to bound(c.address, 300),
    "phone" to bound(c.phone, 30),
    "email" to bound(c.email, 120),
    "companyName" to bound(c.companyName, 120),
    "gstin" to bound(c.gstin, 40),
    "totalBookings" to nonNeg(c.totalBookings, 1_000_000L),
    "totalBilled" to nonNeg(c.totalBilled, 1_000_000_000L),
    "pendingBalance" to nonNeg(c.pendingBalance, 1_000_000_000L),
    "version" to nextVersion.coerceAtLeast(1L),
    "clientUpdatedAtMs" to nowMs.coerceAtLeast(0L),
    "updatedAt" to FieldValue.serverTimestamp(),
  )

  fun customerCreatePayload(c: Customer, uid: String, nowMs: Long = System.currentTimeMillis()): Map<String, Any> =
    customerBaseFields(c, c.version.coerceAtLeast(1L), nowMs).apply {
      put("userId", uid)
      put("createdAt", FieldValue.serverTimestamp())
    }

  fun customerUpdatePayload(c: Customer, nowMs: Long = System.currentTimeMillis()): Map<String, Any> =
    customerBaseFields(c, c.version.coerceAtLeast(1L) + 1L, nowMs)

  fun paymentBaseFields(p: PaymentRecord, nextVersion: Long, nowMs: Long): MutableMap<String, Any> = linkedMapOf(
    "paymentCategory" to bound(p.paymentCategory.ifBlank { "EMI Payment" }, 60),
    "paymentNotes" to bound(p.paymentNotes, 300),
    "amount" to nonNeg(p.amount, 1_000_000_000L),
    "paidTo" to bound(p.paidTo, 120),
    "recipientPhone" to bound(p.recipientPhone, 30),
    "paymentChannel" to bound(p.paymentChannel.ifBlank { "UPI" }, 40),
    "paymentStatus" to normalizePaymentStatus(p.paymentStatus),
    "paymentDate" to bound(p.paymentDate, 40),
    "referenceNumber" to bound(p.referenceNumber, 80),
    "bookingId" to bound(p.bookingId, 120),
    "version" to nextVersion.coerceAtLeast(1L),
    "clientUpdatedAtMs" to nowMs.coerceAtLeast(0L),
    "updatedAt" to FieldValue.serverTimestamp(),
  )

  fun paymentCreatePayload(p: PaymentRecord, uid: String, nowMs: Long = System.currentTimeMillis()): Map<String, Any> =
    paymentBaseFields(p, p.version.coerceAtLeast(1L), nowMs).apply {
      put("userId", uid)
      put("createdAt", FieldValue.serverTimestamp())
    }

  fun paymentUpdatePayload(p: PaymentRecord, nowMs: Long = System.currentTimeMillis()): Map<String, Any> =
    paymentBaseFields(p, p.version.coerceAtLeast(1L) + 1L, nowMs)

  fun workspaceProfileBaseFields(p: WorkspaceProfile, nextVersion: Long, nowMs: Long): MutableMap<String, Any> = linkedMapOf(
    "agencyName" to bound(p.agencyName, 140),
    "agencyGstin" to bound(p.agencyGstin, 40),
    "defaultGstPercent" to nonNeg(p.defaultGstPercent, 28L),
    "companyName" to bound(p.companyName, 140),
    "businessType" to bound(p.businessType.ifBlank { "Tours & Travels" }, 80),
    "fleetSize" to bound(p.fleetSize, 40),
    "website" to bound(p.website, 160),
    "ownerName" to bound(p.ownerName, 120),
    "ownerDesignation" to bound(p.ownerDesignation.ifBlank { "Proprietor" }, 60),
    "ownerPhone" to bound(p.ownerPhone, 30),
    "companyAddress" to bound(p.companyAddress, 300),
    "city" to bound(p.city, 80),
    "state" to bound(p.state, 80),
    "pincode" to bound(p.pincode, 20),
    "cityState" to bound(p.cityState, 160),
    "mobileNumber" to bound(p.mobileNumber, 30),
    "alternatePhone" to bound(p.alternatePhone, 30),
    "businessEmail" to bound(p.businessEmail, 120),
    "whatsappNumber" to bound(p.whatsappNumber, 30),
    "panNumber" to bound(p.panNumber, 30),
    "invoicePrefix" to bound(p.invoicePrefix.ifBlank { "INV" }, 16),
    "paymentMethod" to bound(p.paymentMethod.ifBlank { "UPI" }, 40),
    "selectedPlanId" to bound(p.selectedPlanId.ifBlank { "MONTHLY_99" }, 40),
    "registeredAtMillis" to p.registeredAtMillis.coerceAtLeast(0L),
    "subPlanId" to bound(p.subPlanId, 40),
    "subPlanName" to bound(p.subPlanName, 80),
    "subPriceInr" to nonNeg(p.subPriceInr, 1_000_000L),
    "subIsTrial" to p.subIsTrial,
    "subCouponCode" to bound(p.subCouponCode, 40),
    "subActivatedAtMillis" to p.subActivatedAtMillis.coerceAtLeast(0L),
    "subExpiresAtMillis" to p.subExpiresAtMillis.coerceAtLeast(0L),
    "version" to nextVersion.coerceAtLeast(1L),
    "clientUpdatedAtMs" to nowMs.coerceAtLeast(0L),
    "updatedAt" to FieldValue.serverTimestamp(),
  )

  fun workspaceProfileCreatePayload(
    p: WorkspaceProfile,
    uid: String,
    nowMs: Long = System.currentTimeMillis(),
  ): Map<String, Any> = workspaceProfileBaseFields(p, p.version.coerceAtLeast(1L), nowMs).apply {
    put("userId", uid)
    put("createdAt", FieldValue.serverTimestamp())
  }

  fun workspaceProfileUpdatePayload(
    p: WorkspaceProfile,
    nowMs: Long = System.currentTimeMillis(),
  ): Map<String, Any> = workspaceProfileBaseFields(p, p.version.coerceAtLeast(1L) + 1L, nowMs)
}
