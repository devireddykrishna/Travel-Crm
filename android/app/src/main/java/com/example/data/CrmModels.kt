package com.example.data

import androidx.annotation.Keep
import com.google.firebase.Timestamp
import com.google.firebase.firestore.DocumentId
import com.google.firebase.firestore.IgnoreExtraProperties
import com.google.firebase.firestore.ServerTimestamp

sealed interface UiState<out T> {
  data object Loading : UiState<Nothing>
  data class Success<T>(val data: T) : UiState<T>
  data class Error(val message: String) : UiState<Nothing>
}

enum class CloudSyncMode {
  SYNCED,
  SYNCING,
  OFFLINE_PENDING,
  LOCAL_ONLY,
  ERROR,
}

data class CloudSyncStatus(
  val mode: CloudSyncMode = CloudSyncMode.LOCAL_ONLY,
  val hasPendingWrites: Boolean = false,
  val isFromCache: Boolean = false,
  val migratedCount: Int = 0,
  val lastError: String? = null,
)

enum class CrmSection(val title: String, val isSubheader: Boolean = false) {
  DASHBOARD("Dashboard Overview"),
  LEADS("Leads"),
  BOOKING_HISTORY("Booking History"),
  INVOICES_BILLING("Invoices History"),
  GST_TAX("GST Tax Details"),
  VEHICLES_MAINTENANCE("Vehicles Maintenance"),
  DRIVER_ROSTER("Driver Roster"),
  TRIP_EXPENSES("Trip Details and Trip Expenses"),
  PAYMENTS("Payments"),
  EARNINGS_HISTORY("Earnings History"),
  CUSTOMERS_ACCOUNTS("Customer Data"),
  USER_ROLES("User Accounts & Roles"),
  REPORTS_EXPORT("Reports & Export"),
  SUBSCRIPTION("Subscription"),
  SYSTEM_SETTINGS("System Settings"),
}

enum class InflowCategory(val label: String) {
  ALL_INFLOWS("All Inflows"),
  GST_TAX_TAB("GST Tax Tab"),
  REALIZED_PAID("Realized (Paid)"),
  PENDING_RECEIVABLES("Pending Receivables"),
  SEDANS("Sedans"),
  COMPACT_SUVS("Compact SUVs"),
  SUVS("SUVs"),
  TOURIST_TRAVELLERS("Tourist Travellers"),
}

/**
 * Normalizes any YYYY-MM-DD date string to DD-MM-YYYY (date-month-year) format.
 */
fun formatToDdMmYyyy(rawDate: String): String {
  val trimmed = rawDate.trim()
  val parts = trimmed.split("-")
  if (parts.size == 3 && parts[0].length == 4 && parts[2].length <= 2) {
    return "${parts[2].padStart(2, '0')}-${parts[1].padStart(2, '0')}-${parts[0]}"
  }
  return trimmed
}

/**
 * Normalizes customer text fields (name or address) for exact case-insensitive and whitespace-normalized matching.
 */
fun normalizeCustomerText(value: String): String {
  return value.trim().lowercase().replace(Regex("\\s+"), " ")
}

/**
 * Normalizes phone numbers to comparable digits (strips formatting and leading Indian 91 country code if > 10 digits).
 */
fun normalizeCustomerPhone(value: String): String {
  val digits = value.replace(Regex("\\D"), "")
  return if (digits.length > 10 && digits.startsWith("91")) {
    digits.takeLast(10)
  } else {
    digits
  }
}

/**
 * Checks whether a customer record matches the given booking customer details using the 3 priority conditions:
 * 1. Customer Name + Address + Phone Number match
 * 2. Customer Name + Address match
 * 3. Customer Name + Phone Number match
 * Returns the first matching existing Customer, or null if none of the 3 conditions match.
 */
fun findMatchingCustomer(
  customers: List<Customer>,
  customerName: String,
  customerAddress: String,
  customerPhone: String,
): Customer? {
  val bName = normalizeCustomerText(customerName)
  if (bName.isEmpty()) return null
  val bAddr = normalizeCustomerText(customerAddress)
  val bPhone = normalizeCustomerPhone(customerPhone)

  // Condition 1: Customer Name + Address + Phone Number match
  if (bAddr.isNotEmpty() && bPhone.isNotEmpty()) {
    val exactAll = customers.firstOrNull { c ->
      normalizeCustomerText(c.name) == bName &&
        normalizeCustomerText(c.address) == bAddr &&
        normalizeCustomerPhone(c.phone) == bPhone
    }
    if (exactAll != null) return exactAll
  }

  // Condition 2: Customer Name + Address match
  if (bAddr.isNotEmpty()) {
    val nameAndAddr = customers.firstOrNull { c ->
      normalizeCustomerText(c.name) == bName &&
        normalizeCustomerText(c.address) == bAddr
    }
    if (nameAndAddr != null) return nameAndAddr
  }

  // Condition 3: Customer Name + Phone Number match
  if (bPhone.isNotEmpty()) {
    val nameAndPhone = customers.firstOrNull { c ->
      normalizeCustomerText(c.name) == bName &&
        normalizeCustomerPhone(c.phone) == bPhone
    }
    if (nameAndPhone != null) return nameAndPhone
  }

  return null
}

/**
 * Returns true if a booking belongs to the given customer according to the 3 matching conditions.
 */
fun bookingMatchesCustomer(booking: Booking, customer: Customer): Boolean {
  val bName = normalizeCustomerText(booking.customerName)
  val cName = normalizeCustomerText(customer.name)
  if (bName.isEmpty() || bName != cName) return false

  val bAddr = normalizeCustomerText(booking.customerAddress)
  val cAddr = normalizeCustomerText(customer.address)
  val bPhone = normalizeCustomerPhone(booking.customerPhone)
  val cPhone = normalizeCustomerPhone(customer.phone)

  val addrMatch = bAddr.isNotEmpty() && cAddr.isNotEmpty() && bAddr == cAddr
  val phoneMatch = bPhone.isNotEmpty() && cPhone.isNotEmpty() && bPhone == cPhone

  return (addrMatch && phoneMatch) || addrMatch || phoneMatch
}

@Keep
@IgnoreExtraProperties
data class Booking(
  @DocumentId val id: String = "",
  val userId: String = "",
  val customerName: String = "",
  val companyName: String = "",
  val customerAddress: String = "",
  val customerPhone: String = "",
  val pickupLocation: String = "",
  val dropLocation: String = "",
  val tripPackage: String = "One-Way Cab",
  val vehicleCategory: String = "Sedan",
  val vehicleModel: String = "",
  val vehicleNumber: String = "",
  val driverName: String = "",
  val driverPhone: String = "",
  val tripStatus: String = "Completed",
  val paymentStatus: String = "Pending",
  val paymentChannel: String = "UPI",
  val baseAmount: Long = 0L,
  val tollCharges: Long = 0L,
  val parkingCharges: Long = 0L,
  val gstAmount: Long = 0L,
  val gstPercent: Long = 0L,
  val totalAmount: Long = 0L,
  val expenseAmount: Long = 0L,
  val fuelExpense: Long = 0L,
  val driverBata: Long = 0L,
  val tollExpense: Long = 0L,
  val parkingExpense: Long = 0L,
  val otherExpense: Long = 0L,
  val expenseNotes: String = "",
  val distanceKm: Long = 0L,
  val tripDate: String = "",
  val pickupTime: String = "",
  val version: Long = 1L,
  val clientUpdatedAtMs: Long = 0L,
  @ServerTimestamp val createdAt: Timestamp? = null,
  @ServerTimestamp val updatedAt: Timestamp? = null,
)

fun Booking.expenseBreakdownSum(): Long =
  fuelExpense.coerceAtLeast(0L) +
    driverBata.coerceAtLeast(0L) +
    tollExpense.coerceAtLeast(0L) +
    parkingExpense.coerceAtLeast(0L) +
    otherExpense.coerceAtLeast(0L)

/**
 * Returns the exact Total Trip Expenses for a booking: strictly the sum of the
 * user-entered Trip Expenses form fields (Fuel + Driver Bata + Toll Gate + Parking + Other).
 * Empty fields are treated as 0 and no amounts from other fields or categories are added.
 */
fun Booking.calculatedTripExpenses(): Long = expenseBreakdownSum()

fun Booking.hasIndividualExpenseBreakdown(): Boolean =
  fuelExpense > 0L ||
    driverBata > 0L ||
    tollExpense > 0L ||
    parkingExpense > 0L ||
    otherExpense > 0L

@Keep
@IgnoreExtraProperties
data class Driver(
  @DocumentId val id: String = "",
  val userId: String = "",
  val name: String = "",
  val phone: String = "",
  val address: String = "",
  val licenseNumber: String = "",
  val aadharNumber: String = "",
  val selfiePhotoUri: String = "",
  val documentsUploaded: String = "",
  val assignedVehicle: String = "",
  val vehicleCategory: String = "Sedan",
  val status: String = "Available",
  val tripsCompleted: Long = 0L,
  val earningsTotal: Long = 0L,
  val version: Long = 1L,
  val clientUpdatedAtMs: Long = 0L,
  @ServerTimestamp val createdAt: Timestamp? = null,
  @ServerTimestamp val updatedAt: Timestamp? = null,
)

@Keep
@IgnoreExtraProperties
data class Vehicle(
  @DocumentId val id: String = "",
  val userId: String = "",
  val registrationNumber: String = "",
  val modelName: String = "",
  val manufacturingYear: String = "",
  val category: String = "Sedan",
  val status: String = "Available",
  val maintenanceCost: Long = 0L,
  val serviceDate: String = "",
  val nextServiceDate: String = "",
  val serviceKilometers: Long = 0L,
  val presentRunningKilometers: Long = 0L,
  val nextServiceKilometers: Long = 0L,
  val partsChanged: String = "",
  val insuranceDetails: String = "",
  val insuranceExpiryDate: String = "",
  val fitnessDetails: String = "",
  val fitnessExpiryDate: String = "",
  val pollutionDetails: String = "",
  val pollutionExpiryDate: String = "",
  val serviceNotes: String = "",
  val version: Long = 1L,
  val clientUpdatedAtMs: Long = 0L,
  @ServerTimestamp val createdAt: Timestamp? = null,
  @ServerTimestamp val updatedAt: Timestamp? = null,
)

@Keep
@IgnoreExtraProperties
data class Lead(
  @DocumentId val id: String = "",
  val userId: String = "",
  val clientName: String = "",
  val clientPhone: String = "",
  val customerAddress: String = "",
  val clientEmail: String = "",
  val pickupLocation: String = "",
  val dropLocation: String = "",
  val routeSummary: String = "",
  val travelDateTime: String = "",
  val tripType: String = "One-Way Cab",
  val preferredCategory: String = "AC Sedan (Dzire / Aura / Amaze)",
  val quotedAmount: Long = 0L,
  val status: String = "New (Fresh Inquiry)",
  val priority: String = "Medium",
  val passengersCount: Long = 1L,
  val tripNotes: String = "",
  val source: String = "Direct Phone Call",
  val referrerName: String = "",
  val referrerPhone: String = "",
  val referrerOrganization: String = "",
  val referralCommission: String = "",
  val commissionStatus: String = "None (No Commission)",
  val referenceNotes: String = "",
  val version: Long = 1L,
  val clientUpdatedAtMs: Long = 0L,
  @ServerTimestamp val createdAt: Timestamp? = null,
  @ServerTimestamp val updatedAt: Timestamp? = null,
)

@Keep
@IgnoreExtraProperties
data class Customer(
  @DocumentId val id: String = "",
  val userId: String = "",
  val name: String = "",
  val address: String = "",
  val phone: String = "",
  val email: String = "",
  val companyName: String = "",
  val gstin: String = "",
  val totalBookings: Long = 0L,
  val totalBilled: Long = 0L,
  val pendingBalance: Long = 0L,
  val version: Long = 1L,
  val clientUpdatedAtMs: Long = 0L,
  @ServerTimestamp val createdAt: Timestamp? = null,
  @ServerTimestamp val updatedAt: Timestamp? = null,
)

@Keep
@IgnoreExtraProperties
data class PaymentRecord(
  @DocumentId val id: String = "",
  val userId: String = "",
  val paymentCategory: String = "EMI Payment",
  val paymentNotes: String = "",
  val amount: Long = 0L,
  val paidTo: String = "",
  val recipientPhone: String = "",
  val paymentChannel: String = "UPI",
  val paymentStatus: String = "Paid",
  val paymentDate: String = "",
  val referenceNumber: String = "",
  val bookingId: String = "",
  val version: Long = 1L,
  val clientUpdatedAtMs: Long = 0L,
  @ServerTimestamp val createdAt: Timestamp? = null,
  @ServerTimestamp val updatedAt: Timestamp? = null,
)

@Keep
@IgnoreExtraProperties
data class WorkspaceProfile(
  @DocumentId val id: String = "profile",
  val userId: String = "",
  val agencyName: String = "",
  val agencyGstin: String = "",
  val defaultGstPercent: Long = 5L,
  val companyName: String = "",
  val businessType: String = "Tours & Travels",
  val fleetSize: String = "",
  val website: String = "",
  val ownerName: String = "",
  val ownerDesignation: String = "Proprietor",
  val ownerPhone: String = "",
  val companyAddress: String = "",
  val city: String = "",
  val state: String = "",
  val pincode: String = "",
  val cityState: String = "",
  val mobileNumber: String = "",
  val alternatePhone: String = "",
  val businessEmail: String = "",
  val whatsappNumber: String = "",
  val panNumber: String = "",
  val invoicePrefix: String = "INV",
  val paymentMethod: String = "UPI",
  val selectedPlanId: String = "MONTHLY_99",
  val registeredAtMillis: Long = 0L,
  val subPlanId: String = "",
  val subPlanName: String = "",
  val subPriceInr: Long = 0L,
  val subIsTrial: Boolean = false,
  val subCouponCode: String = "",
  val subActivatedAtMillis: Long = 0L,
  val subExpiresAtMillis: Long = 0L,
  val version: Long = 1L,
  val clientUpdatedAtMs: Long = 0L,
  @ServerTimestamp val createdAt: Timestamp? = null,
  @ServerTimestamp val updatedAt: Timestamp? = null,
)
