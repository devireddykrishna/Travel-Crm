package com.example.data

import java.util.UUID

/**
 * Pure, unit-testable helper for safe local-to-cloud migration, natural-key deduplication,
 * Firestore-safe document ID sanitization, and optimistic conflict resolution.
 * Mirrors the exact logic in public/travel-crm-website/sync-core.js.
 */
object CloudSyncMigrator {

  private val VALID_ID_REGEX = Regex("^[a-zA-Z0-9_\\-]{1,128}$")
  private val INVALID_ID_CHARS = Regex("[^a-zA-Z0-9_\\-]")

  fun sanitizeDocId(rawId: String, prefix: String = "rec"): String {
    val trimmed = rawId.trim()
    if (trimmed.isNotEmpty() && VALID_ID_REGEX.matches(trimmed)) {
      return trimmed
    }
    val cleaned = trimmed.replace(INVALID_ID_CHARS, "_").take(120)
    if (cleaned.isNotEmpty() && VALID_ID_REGEX.matches(cleaned)) {
      return cleaned
    }
    return "${prefix}_${UUID.randomUUID().toString().replace("-", "").take(16)}"
  }

  private fun normText(value: String): String =
    value.trim().lowercase().replace(Regex("\\s+"), " ")

  private fun normPhone(value: String): String {
    val digits = value.replace(Regex("\\D"), "")
    return if (digits.length > 10 && digits.startsWith("91")) digits.takeLast(10) else digits
  }

  fun bookingFingerprint(b: Booking): String = listOf(
    normText(b.customerName),
    normPhone(b.customerPhone),
    normText(b.tripDate),
    normText(b.pickupLocation),
    normText(b.dropLocation),
    b.totalAmount.toString(),
    b.baseAmount.toString(),
  ).joinToString("|")

  fun customerFingerprint(c: Customer): String = listOf(
    normText(c.name),
    normPhone(c.phone),
    normText(c.address),
  ).joinToString("|")

  fun driverFingerprint(d: Driver): String = listOf(
    normText(d.name),
    normPhone(d.phone),
    normText(d.licenseNumber),
  ).joinToString("|")

  fun vehicleFingerprint(v: Vehicle): String = listOf(
    normText(v.registrationNumber),
    normText(v.modelName),
  ).joinToString("|")

  fun leadFingerprint(l: Lead): String = listOf(
    normText(l.clientName),
    normPhone(l.clientPhone),
    normText(l.routeSummary.ifBlank { "${l.pickupLocation} to ${l.dropLocation}" }),
    normText(l.travelDateTime),
  ).joinToString("|")

  fun paymentFingerprint(p: PaymentRecord): String = listOf(
    normText(p.paymentCategory),
    normText(p.paidTo),
    p.amount.toString(),
    normText(p.paymentDate),
    normText(p.referenceNumber),
    normText(p.bookingId),
  ).joinToString("|")

  /**
   * Optimistic last-write-wins conflict resolution using client timestamp + monotonic version.
   * Returns true if the incoming record should supersede the existing record.
   */
  fun shouldIncomingWin(
    existingUpdatedMs: Long,
    existingVersion: Long,
    incomingUpdatedMs: Long,
    incomingVersion: Long,
  ): Boolean {
    if (incomingUpdatedMs > existingUpdatedMs) return true
    if (incomingUpdatedMs < existingUpdatedMs) return false
    return incomingVersion >= existingVersion
  }

  /**
   * Plans a safe, idempotent migration from local records to cloud records:
   * - Filters out seeded/default records
   * - Never overwrites any existing cloud record (matched by ID or natural-key fingerprint)
   * - Deduplicates local candidates so zero duplicates are created
   */
  fun <T> planSafeMigration(
    localRecords: List<T>,
    cloudRecords: List<T>,
    idPrefix: String,
    idSelector: (T) -> String,
    fingerprintSelector: (T) -> String,
    isDefaultOrBlank: (T) -> Boolean,
  ): List<Pair<String, T>> {
    val existingIds = mutableSetOf<String>()
    val existingFingerprints = mutableSetOf<String>()

    for (cloudItem in cloudRecords) {
      val cid = idSelector(cloudItem).trim()
      if (cid.isNotEmpty()) existingIds.add(cid)
      val fp = fingerprintSelector(cloudItem)
      if (fp.replace("|", "").isNotEmpty()) existingFingerprints.add(fp)
    }

    val toUpload = mutableListOf<Pair<String, T>>()
    for (localItem in localRecords) {
      if (isDefaultOrBlank(localItem)) continue
      val safeId = sanitizeDocId(idSelector(localItem), idPrefix)
      val fp = fingerprintSelector(localItem)
      if (safeId in existingIds) continue
      if (fp.replace("|", "").isNotEmpty() && fp in existingFingerprints) continue

      existingIds.add(safeId)
      if (fp.replace("|", "").isNotEmpty()) existingFingerprints.add(fp)
      toUpload.add(safeId to localItem)
    }
    return toUpload
  }
}
