package com.example.data

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class CloudSyncMigratorTest {

  @Test
  fun sanitizeDocId_preservesValidIdsAndCleansUnsafeChars() {
    assertEquals("bk_12345-abc", CloudSyncMigrator.sanitizeDocId("bk_12345-abc", "bk"))
    assertEquals("bk_hello_world", CloudSyncMigrator.sanitizeDocId("bk/hello world", "bk"))
    val generated = CloudSyncMigrator.sanitizeDocId("   ", "bk")
    assertTrue(generated.startsWith("bk_"))
    assertTrue(generated.length > 5)
  }

  @Test
  fun planSafeMigration_skipsExistingCloudIdsAndNaturalKeyDuplicatesAndDefaults() {
    val cloudBookings = listOf(
      Booking(
        id = "cloud-1",
        customerName = "Srinivas Rao",
        customerPhone = "+91 98450 77889",
        pickupLocation = "Hyderabad Airport",
        dropLocation = "Jubilee Hills",
        baseAmount = 2500L,
        totalAmount = 2625L,
        tripDate = "15-12-2026"
      )
    )
    val localBookings = listOf(
      // Same ID as cloud -> must skip (never overwrite cloud)
      Booking(
        id = "cloud-1",
        customerName = "Older Local Copy",
        customerPhone = "9845077889",
        pickupLocation = "Hyderabad Airport",
        dropLocation = "Jubilee Hills",
        baseAmount = 2000L,
        totalAmount = 2000L,
        tripDate = "15-12-2026"
      ),
      // Different ID, same natural-key fingerprint -> must skip (prevent duplicates)
      Booking(
        id = "local-dup-id",
        customerName = "  srinivas   rao ",
        customerPhone = "9845077889",
        pickupLocation = "Hyderabad Airport",
        dropLocation = "Jubilee Hills",
        baseAmount = 2500L,
        totalAmount = 2625L,
        tripDate = "15-12-2026"
      ),
      // Genuinely missing local record -> must upload
      Booking(
        id = "local-new-1",
        customerName = "Kavitha Reddy",
        customerPhone = "9900112233",
        pickupLocation = "Secunderabad",
        dropLocation = "Warangal",
        baseAmount = 4200L,
        totalAmount = 4410L,
        tollExpense = 350L,
        expenseAmount = 350L,
        tripDate = "16-12-2026"
      ),
      // Duplicate inside local candidates itself -> only first uploaded
      Booking(
        id = "local-new-1-dup",
        customerName = "Kavitha Reddy",
        customerPhone = "+91 99001 12233",
        pickupLocation = "Secunderabad",
        dropLocation = "Warangal",
        baseAmount = 4200L,
        totalAmount = 4410L,
        tripDate = "16-12-2026"
      ),
      // Blank/default record -> must skip
      Booking(id = "blank-1", customerName = "", companyName = "", pickupLocation = "")
    )

    val plan = CloudSyncMigrator.planSafeMigration(
      localRecords = localBookings,
      cloudRecords = cloudBookings,
      idPrefix = "bk",
      idSelector = { it.id },
      fingerprintSelector = { CloudSyncMigrator.bookingFingerprint(it) },
      isDefaultOrBlank = { it.customerName.isBlank() && it.pickupLocation.isBlank() }
    )

    assertEquals(1, plan.size)
    assertEquals("local-new-1", plan[0].first)
    assertEquals("Kavitha Reddy", plan[0].second.customerName)
    assertEquals(350L, plan[0].second.tollExpense)
    assertEquals(0L, plan[0].second.driverBata)
  }

  @Test
  fun shouldIncomingWin_resolvesConflictsByTimestampThenVersion() {
    assertTrue(CloudSyncMigrator.shouldIncomingWin(1000L, 2L, 2000L, 1L))
    assertFalse(CloudSyncMigrator.shouldIncomingWin(2000L, 1L, 1000L, 5L))
    assertTrue(CloudSyncMigrator.shouldIncomingWin(2000L, 2L, 2000L, 3L))
    assertFalse(CloudSyncMigrator.shouldIncomingWin(2000L, 3L, 2000L, 2L))
  }

  @Test
  fun bookingPayloadMapper_neverIncludesIdKeyAndPreservesExactTripExpenses() {
    val booking = Booking(
      id = "bk_999",
      customerName = "Meenakshi Travels",
      tollExpense = 450L,
      driverBata = 0L,
      parkingExpense = 0L,
      fuelExpense = 0L,
      otherExpense = 0L,
      baseAmount = 3000L,
      totalAmount = 3150L,
      version = 2L
    )
    val createMap = FirestorePayloadMapper.bookingCreatePayload(booking, "uid-123", 1734200000000L)
    assertFalse("Create payload must never include 'id' key", createMap.containsKey("id"))
    assertEquals("uid-123", createMap["userId"])
    assertEquals(450L, createMap["tollExpense"])
    assertEquals(0L, createMap["driverBata"])
    assertEquals(0L, createMap["parkingExpense"])
    assertEquals(450L, createMap["expenseAmount"])
    assertEquals(2L, createMap["version"])

    val updateMap = FirestorePayloadMapper.bookingUpdatePayload(booking, 1734200005000L)
    assertFalse("Update payload must never include 'id' key", updateMap.containsKey("id"))
    assertFalse("Update payload must not modify immutable userId", updateMap.containsKey("userId"))
    assertFalse("Update payload must not modify immutable createdAt", updateMap.containsKey("createdAt"))
    assertEquals(3L, updateMap["version"])
  }
}
