package com.example.data

enum class MainExpenseGroup(val label: String) {
  TRIP_EXPENSES("Trip Expenses"),
  OTHER_EXPENSES("Other Expenses"),
}

enum class ExpenseBucket(
  val label: String,
  val mainGroup: MainExpenseGroup,
) {
  TRIP_EXPENSES("Trip Expenses", MainExpenseGroup.TRIP_EXPENSES),
  EMI_EXPENSES("EMI Payments", MainExpenseGroup.OTHER_EXPENSES),
  OTHER_PAYMENTS("Other Payments", MainExpenseGroup.OTHER_EXPENSES),
  OPERATIONAL_EXPENSES("Operational Expenses", MainExpenseGroup.OTHER_EXPENSES),
}

enum class OperationalSubCategory(val label: String) {
  VEHICLE_EXPENSES("Vehicle Expenses"),
  MAINTENANCE_EXPENSES("Maintenance Expenses"),
  OFFICE_BUSINESS_EXPENSES("Office / Business Expenses"),
  OTHER_OPERATIONAL_EXPENSES("Other Operational Expenses"),
}

data class TripExpenseDetails(
  val fuel: Long = 0L,
  val driverBata: Long = 0L,
  val tollGate: Long = 0L,
  val parking: Long = 0L,
  val otherTrip: Long = 0L,
) {
  val total: Long get() = fuel + driverBata + tollGate + parking + otherTrip
}

data class PaymentCategorySummary(
  val category: String,
  val count: Int,
  val amount: Long,
)

data class ExpenseHistoryItem(
  val id: String,
  val mainGroup: MainExpenseGroup,
  val bucket: ExpenseBucket,
  val operationalSubCategory: OperationalSubCategory? = null,
  val categoryLabel: String,
  val date: String,
  val dateMs: Long,
  val title: String,
  val description: String,
  val paymentMode: String = "",
  val paymentStatus: String = "",
  val referenceNumber: String = "",
  val linkedTripLabel: String = "",
  val amount: Long = 0L,
  val sourceBooking: Booking? = null,
  val sourcePayment: PaymentRecord? = null,
  val sourceVehicle: Vehicle? = null,
)

data class CategoryFinancialSummary(
  val validBookingsCount: Int,
  val totalTripRevenue: Long,
  val realizedRevenue: Long,
  val pendingRevenue: Long,
  val totalGstCollected: Long,
  // A. Trip Expenses (Strictly Trip Expenses form fields only)
  val tripExpenses: TripExpenseDetails,
  // B1. EMI Expenses (EMI Payments)
  val emiExpenses: Long,
  val emiCount: Int,
  // B2. Other Payments (Outgoing payments excluding EMI, Operational, and Customer Receipts)
  val otherPaymentsTotal: Long,
  val otherPaymentsCount: Int,
  val otherPaymentCategoryBreakdown: List<PaymentCategorySummary>,
  // B3. Operational Expenses (Vehicle + Maintenance + Office/Business + Other Operational)
  val vehicleExpenses: Long,
  val vehicleExpensesCount: Int,
  val maintenancePaymentExpenses: Long,
  val maintenancePaymentCount: Int,
  val vehicleMaintenanceExpenses: Long,
  val vehicleMaintenanceCount: Int,
  val officeBusinessExpenses: Long,
  val officeBusinessCount: Int,
  val otherOperationalExpenses: Long,
  val otherOperationalCount: Int,
  // Excluded incoming customer receipts (tracked for transparency, never added to expenses)
  val excludedReceiptsTotal: Long,
  val excludedReceiptsCount: Int,
  // Unified Expense History (Trip Expenses + Other Expenses, zero duplicates, no customer receipts)
  val historyItems: List<ExpenseHistoryItem>,
) {
  val totalTripExpenses: Long
    get() = tripExpenses.total

  val maintenanceExpensesTotal: Long
    get() = maintenancePaymentExpenses + vehicleMaintenanceExpenses

  val maintenanceTotalCount: Int
    get() = maintenancePaymentCount + vehicleMaintenanceCount

  val operationalExpensesTotal: Long
    get() = vehicleExpenses + maintenanceExpensesTotal + officeBusinessExpenses + otherOperationalExpenses

  val operationalExpensesCount: Int
    get() = vehicleExpensesCount + maintenanceTotalCount + officeBusinessCount + otherOperationalCount

  val totalOtherExpenses: Long
    get() = emiExpenses + otherPaymentsTotal + operationalExpensesTotal

  val grandTotalExpenses: Long
    get() = totalTripExpenses + totalOtherExpenses

  // Alias preserved for clean compatibility with existing UI callers
  val totalExpenses: Long
    get() = grandTotalExpenses

  val netProfit: Long
    get() = totalTripRevenue - grandTotalExpenses - totalGstCollected

  val netMarginPercent: Double
    get() = if (totalTripRevenue > 0L) (netProfit.toDouble() / totalTripRevenue.toDouble()) * 100.0 else 0.0
}

/**
 * Returns true if the payment record represents a customer receipt or incoming collection.
 * Customer receipts / incoming payments must NEVER be treated as business expenses.
 */
fun isIncomingCustomerReceipt(payment: PaymentRecord): Boolean {
  val cat = payment.paymentCategory.trim().lowercase()
  if (cat.isEmpty()) return false
  return cat == "customer receipt" ||
    cat == "customer receipts" ||
    cat == "customer payment" ||
    cat == "customer payments" ||
    cat == "incoming payment" ||
    cat == "incoming payments" ||
    cat == "incoming receipt" ||
    cat == "booking receipt" ||
    cat == "trip receipt" ||
    cat == "advance received" ||
    cat == "customer advance" ||
    cat == "payment received" ||
    cat == "client receipt" ||
    cat == "receipt" ||
    cat == "collection" ||
    cat == "inflow" ||
    cat.contains("customer receipt") ||
    cat.contains("incoming payment") ||
    cat.contains("booking receipt") ||
    cat.contains("advance received") ||
    cat.contains("payment received")
}

/**
 * Classifies an outgoing PaymentRecord into its strict non-overlapping Other Expenses bucket
 * and optional Operational sub-category.
 * Returns null if the record is an incoming customer receipt (not an expense).
 */
fun classifyPaymentExpense(payment: PaymentRecord): Pair<ExpenseBucket, OperationalSubCategory?>? {
  if (isIncomingCustomerReceipt(payment)) return null

  val cat = payment.paymentCategory.trim().lowercase()

  // 1. EMI Payments
  if (cat == "emi" || cat == "emi payment" || cat == "emi payments" || cat.contains("emi")) {
    return ExpenseBucket.EMI_EXPENSES to null
  }

  // 2. Operational Expenses -> Vehicle Expenses
  if (
    cat == "vehicle expense" ||
    cat == "vehicle expenses" ||
    cat == "vehicle" ||
    cat == "vehicle insurance" ||
    cat == "insurance" ||
    cat == "permit" ||
    cat == "road tax" ||
    cat == "tyre" ||
    cat == "tyres" ||
    cat == "battery" ||
    cat.contains("vehicle expense")
  ) {
    return ExpenseBucket.OPERATIONAL_EXPENSES to OperationalSubCategory.VEHICLE_EXPENSES
  }

  // 3. Operational Expenses -> Maintenance Expenses
  if (
    cat == "maintenance" ||
    cat == "maintenance expense" ||
    cat == "maintenance expenses" ||
    cat == "vehicle maintenance" ||
    cat == "service" ||
    cat == "repair" ||
    cat == "repairs" ||
    cat == "workshop" ||
    cat == "spare parts" ||
    cat.contains("maintenance")
  ) {
    return ExpenseBucket.OPERATIONAL_EXPENSES to OperationalSubCategory.MAINTENANCE_EXPENSES
  }

  // 4. Operational Expenses -> Office / Business Expenses
  if (
    cat == "office / business expenses" ||
    cat == "office/business expenses" ||
    cat == "office & business expenses" ||
    cat == "office expense" ||
    cat == "office expenses" ||
    cat == "business expense" ||
    cat == "business expenses" ||
    cat == "office" ||
    cat == "office & misc" ||
    cat == "salaries" ||
    cat == "salary" ||
    cat == "staff salary" ||
    cat == "rent" ||
    cat == "office rent" ||
    cat == "food & beverages" ||
    cat == "food" ||
    cat == "utilities" ||
    cat == "electricity" ||
    cat == "internet" ||
    cat == "marketing" ||
    cat == "stationery" ||
    cat.contains("office") ||
    cat.contains("business expense")
  ) {
    return ExpenseBucket.OPERATIONAL_EXPENSES to OperationalSubCategory.OFFICE_BUSINESS_EXPENSES
  }

  // 5. Operational Expenses -> Other Operational Expenses
  if (
    cat.isEmpty() ||
    cat == "other" ||
    cat == "other expense" ||
    cat == "other expenses" ||
    cat == "other operational" ||
    cat == "other operational expense" ||
    cat == "other operational expenses" ||
    cat == "operational" ||
    cat == "operational expense" ||
    cat == "operational expenses" ||
    cat == "misc" ||
    cat == "miscellaneous" ||
    cat == "general"
  ) {
    return ExpenseBucket.OPERATIONAL_EXPENSES to OperationalSubCategory.OTHER_OPERATIONAL_EXPENSES
  }

  // 6. Other Payments (e.g., Other Payments, Advance, Driver Advance, Vendor Payment, Commission)
  return ExpenseBucket.OTHER_PAYMENTS to null
}

/**
 * Convenience helper returning the ExpenseBucket for an outgoing payment, or null if it is an
 * incoming customer receipt.
 */
fun classifyPaymentBucket(payment: PaymentRecord): ExpenseBucket? =
  classifyPaymentExpense(payment)?.first

private fun parseFinancialDateMs(raw: String): Long {
  val norm = formatToDdMmYyyy(raw)
  val parts = norm.split("-", "/")
  if (parts.size != 3) return 0L
  val d = parts[0].toIntOrNull() ?: return 0L
  val m = parts[1].toIntOrNull() ?: return 0L
  val y = parts[2].toIntOrNull() ?: return 0L
  if (m !in 1..12 || d !in 1..31 || y < 2000) return 0L
  return java.util.Calendar.getInstance().apply {
    set(y, m - 1, d, 0, 0, 0)
    set(java.util.Calendar.MILLISECOND, 0)
  }.timeInMillis
}

private fun formatCurrencyBrief(amount: Long): String {
  val sign = if (amount < 0L) "-" else ""
  val digits = kotlin.math.abs(amount).toString()
  if (digits.length <= 3) return "${sign}₹$digits"
  val lastThree = digits.takeLast(3)
  val rest = digits.dropLast(3)
  val grouped = buildString {
    var i = rest.length
    while (i > 0) {
      val start = (i - 2).coerceAtLeast(0)
      if (isNotEmpty()) insert(0, ',')
      insert(0, rest.substring(start, i))
      i = start
    }
  }
  return "${sign}₹$grouped,$lastThree"
}

/**
 * Single source of truth for Travel CRM Expense Management, Expense History,
 * Travel Revenue Performance Reports, Dashboard, PDF Exports, and Excel Exports.
 *
 * Guarantees:
 * 1. Main Category A (Trip Expenses) ONLY sums amounts entered in Trip Expenses form fields.
 * 2. Main Category B (Other Expenses) = EMI Payments + Other Payments + Operational Expenses
 *    (Vehicle Expenses + Maintenance Expenses + Office / Business Expenses + Other Operational Expenses).
 * 3. Incoming customer receipts are NEVER counted as expenses.
 * 4. Every outgoing transaction is counted strictly once (deduplicated by ID).
 * 5. Grand Total Expenses = Total Trip Expenses + Total Other Expenses.
 * 6. Net Profit = Total Trip Revenue - Grand Total Expenses - GST Collected.
 */
fun computeCategoryFinancialSummary(
  bookings: List<Booking>,
  payments: List<PaymentRecord>,
  vehicles: List<Vehicle>,
  allBookingsForLinking: List<Booking> = bookings,
): CategoryFinancialSummary {
  val validBookings = bookings
    .filter { !it.tripStatus.equals("Cancelled", ignoreCase = true) }
    .distinctBy { it.id.ifBlank { "${it.tripDate}_${it.customerName}_${it.totalAmount}" } }

  val bookingsById = allBookingsForLinking.associateBy { it.id }

  val dedupPayments = payments.distinctBy {
    it.id.ifBlank { "${it.paymentDate}_${it.paymentCategory}_${it.paidTo}_${it.amount}" }
  }

  val dedupVehicles = vehicles.distinctBy {
    it.id.ifBlank { "${it.registrationNumber}_${it.modelName}_${it.maintenanceCost}" }
  }

  val totalTripRevenue = validBookings.sumOf { it.totalAmount.coerceAtLeast(0L) }
  val realizedRevenue = validBookings
    .filter { it.paymentStatus.equals("Paid", ignoreCase = true) }
    .sumOf { it.totalAmount.coerceAtLeast(0L) }
  val pendingRevenue = validBookings
    .filter { !it.paymentStatus.equals("Paid", ignoreCase = true) }
    .sumOf { it.totalAmount.coerceAtLeast(0L) }
  val totalGstCollected = validBookings.sumOf { it.gstAmount.coerceAtLeast(0L) }

  // A. Trip Expenses (strictly user-entered fields in Trip Expenses form)
  var fuelSum = 0L
  var bataSum = 0L
  var tollSum = 0L
  var parkingSum = 0L
  var otherTripSum = 0L

  val history = mutableListOf<ExpenseHistoryItem>()

  validBookings.forEach { b ->
    val f = b.fuelExpense.coerceAtLeast(0L)
    val db = b.driverBata.coerceAtLeast(0L)
    val tl = b.tollExpense.coerceAtLeast(0L)
    val pk = b.parkingExpense.coerceAtLeast(0L)
    val ot = b.otherExpense.coerceAtLeast(0L)

    fuelSum += f
    bataSum += db
    tollSum += tl
    parkingSum += pk
    otherTripSum += ot

    val tripTotal = f + db + tl + pk + ot
    val route = listOf(b.pickupLocation.trim(), b.dropLocation.trim())
      .filter { it.isNotBlank() }
      .joinToString(" → ")
      .ifBlank { "Trip" }
    val dateStr = formatToDdMmYyyy(b.tripDate).ifBlank { b.tripDate }
    val parts = buildList {
      if (tl > 0L) add("Toll Gate: ${formatCurrencyBrief(tl)}")
      if (db > 0L) add("Driver Bata: ${formatCurrencyBrief(db)}")
      if (pk > 0L) add("Parking: ${formatCurrencyBrief(pk)}")
      if (f > 0L) add("Fuel: ${formatCurrencyBrief(f)}")
      if (ot > 0L) add("Other Trip: ${formatCurrencyBrief(ot)}")
    }
    val desc = buildString {
      append("Driver: ${b.driverName.ifBlank { "N/A" }} • Vehicle: ${b.vehicleNumber.ifBlank { "N/A" }}")
      if (parts.isNotEmpty()) append(" | ${parts.joinToString(" • ")}")
      if (b.expenseNotes.isNotBlank()) append(" | Note: ${b.expenseNotes.trim()}")
    }

    history.add(
      ExpenseHistoryItem(
        id = "trip_${b.id.ifBlank { "${b.tripDate}_${b.customerName}" }}",
        mainGroup = MainExpenseGroup.TRIP_EXPENSES,
        bucket = ExpenseBucket.TRIP_EXPENSES,
        operationalSubCategory = null,
        categoryLabel = "Trip Expenses",
        date = dateStr,
        dateMs = parseFinancialDateMs(b.tripDate),
        title = "${b.customerName.ifBlank { "Customer" }} • $route",
        description = desc,
        paymentMode = b.paymentChannel.ifBlank { "Trip Form" },
        paymentStatus = b.tripStatus.ifBlank { "Completed" },
        linkedTripLabel = "${b.customerName.ifBlank { "Customer" }} • $route ($dateStr)",
        amount = tripTotal,
        sourceBooking = b,
      )
    )
  }

  val tripDetails = TripExpenseDetails(
    fuel = fuelSum,
    driverBata = bataSum,
    tollGate = tollSum,
    parking = parkingSum,
    otherTrip = otherTripSum,
  )

  // B. Other Expenses — EMI Payments, Other Payments, and Operational Expenses
  var emiSum = 0L
  var emiCount = 0

  var otherPaymentsSum = 0L
  var otherPaymentsCount = 0
  val otherPaymentCatMap = linkedMapOf<String, Pair<Int, Long>>()

  var vehicleExpSum = 0L
  var vehicleExpCount = 0

  var maintPaySum = 0L
  var maintPayCount = 0

  var officeBizSum = 0L
  var officeBizCount = 0

  var otherOpSum = 0L
  var otherOpCount = 0

  var excludedReceiptsSum = 0L
  var excludedReceiptsCount = 0

  dedupPayments.forEach { p ->
    val amt = p.amount.coerceAtLeast(0L)
    val classification = classifyPaymentExpense(p)
    if (classification == null) {
      // Customer receipt / incoming payment: strictly excluded from expenses
      excludedReceiptsSum += amt
      excludedReceiptsCount += 1
      return@forEach
    }

    val (bucket, opSubCat) = classification
    val cleanCat = p.paymentCategory.trim().ifBlank { "Other Operational Expenses" }

    when (bucket) {
      ExpenseBucket.EMI_EXPENSES -> {
        emiSum += amt
        emiCount += 1
      }
      ExpenseBucket.OTHER_PAYMENTS -> {
        otherPaymentsSum += amt
        otherPaymentsCount += 1
        val prev = otherPaymentCatMap[cleanCat] ?: (0 to 0L)
        otherPaymentCatMap[cleanCat] = (prev.first + 1) to (prev.second + amt)
      }
      ExpenseBucket.OPERATIONAL_EXPENSES -> {
        when (opSubCat) {
          OperationalSubCategory.VEHICLE_EXPENSES -> {
            vehicleExpSum += amt
            vehicleExpCount += 1
          }
          OperationalSubCategory.MAINTENANCE_EXPENSES -> {
            maintPaySum += amt
            maintPayCount += 1
          }
          OperationalSubCategory.OFFICE_BUSINESS_EXPENSES -> {
            officeBizSum += amt
            officeBizCount += 1
          }
          else -> {
            otherOpSum += amt
            otherOpCount += 1
          }
        }
      }
      ExpenseBucket.TRIP_EXPENSES -> Unit
    }

    val linkedBooking = if (p.bookingId.isNotBlank()) bookingsById[p.bookingId] else null
    val linkedLabel = linkedBooking?.let { lb ->
      val lbRoute = listOf(lb.pickupLocation.trim(), lb.dropLocation.trim())
        .filter { it.isNotBlank() }
        .joinToString(" → ")
        .ifBlank { "Trip" }
      "${lb.customerName.ifBlank { "Customer" }} • $lbRoute (${formatToDdMmYyyy(lb.tripDate)})"
    } ?: ""

    val dateStr = formatToDdMmYyyy(p.paymentDate).ifBlank { p.paymentDate }
    val titleText = listOf(cleanCat, p.paidTo.trim())
      .filter { it.isNotBlank() }
      .joinToString(" — ")
      .ifBlank { cleanCat }
    val descParts = buildList {
      if (p.paymentNotes.isNotBlank()) add(p.paymentNotes.trim())
      if (p.referenceNumber.isNotBlank()) add("Ref: ${p.referenceNumber.trim()}")
    }
    val categoryBadge = when (bucket) {
      ExpenseBucket.EMI_EXPENSES -> "Other Expenses • EMI Payments"
      ExpenseBucket.OTHER_PAYMENTS -> "Other Expenses • Other Payments ($cleanCat)"
      ExpenseBucket.OPERATIONAL_EXPENSES -> {
        val subLabel = opSubCat?.label ?: OperationalSubCategory.OTHER_OPERATIONAL_EXPENSES.label
        if (cleanCat.equals(subLabel, ignoreCase = true)) {
          "Other Expenses • $subLabel"
        } else {
          "Other Expenses • $subLabel ($cleanCat)"
        }
      }
      ExpenseBucket.TRIP_EXPENSES -> "Trip Expenses"
    }

    history.add(
      ExpenseHistoryItem(
        id = "pay_${p.id.ifBlank { "${p.paymentDate}_${amt}_${cleanCat}" }}",
        mainGroup = MainExpenseGroup.OTHER_EXPENSES,
        bucket = bucket,
        operationalSubCategory = opSubCat,
        categoryLabel = categoryBadge,
        date = dateStr,
        dateMs = parseFinancialDateMs(p.paymentDate),
        title = titleText,
        description = descParts.joinToString(" • ").ifBlank { cleanCat },
        paymentMode = p.paymentChannel.ifBlank { "UPI" },
        paymentStatus = p.paymentStatus.ifBlank { "Paid" },
        referenceNumber = p.referenceNumber.trim(),
        linkedTripLabel = linkedLabel,
        amount = amt,
        sourcePayment = p,
      )
    )
  }

  // Fleet Vehicle Maintenance Records (counted once under Operational -> Maintenance Expenses)
  var vehicleMaintSum = 0L
  var vehicleMaintCount = 0
  dedupVehicles.forEach { v ->
    val mCost = v.maintenanceCost.coerceAtLeast(0L)
    if (mCost > 0L) {
      vehicleMaintSum += mCost
      vehicleMaintCount += 1
      val sDate = formatToDdMmYyyy(v.serviceDate).ifBlank { v.serviceDate.ifBlank { "-" } }
      history.add(
        ExpenseHistoryItem(
          id = "veh_${v.id.ifBlank { v.registrationNumber }}",
          mainGroup = MainExpenseGroup.OTHER_EXPENSES,
          bucket = ExpenseBucket.OPERATIONAL_EXPENSES,
          operationalSubCategory = OperationalSubCategory.MAINTENANCE_EXPENSES,
          categoryLabel = "Other Expenses • Maintenance Expenses (Fleet)",
          date = sDate,
          dateMs = parseFinancialDateMs(v.serviceDate),
          title = "${v.modelName.ifBlank { "Vehicle" }} (${v.registrationNumber.ifBlank { "N/A" }})",
          description = v.serviceNotes.ifBlank { "Fleet vehicle maintenance & service cost" },
          paymentMode = "Fleet Record",
          paymentStatus = "Recorded",
          amount = mCost,
          sourceVehicle = v,
        )
      )
    }
  }

  val otherPaymentBreakdown = otherPaymentCatMap.entries
    .map { (cat, pair) -> PaymentCategorySummary(category = cat, count = pair.first, amount = pair.second) }
    .sortedByDescending { it.amount }

  return CategoryFinancialSummary(
    validBookingsCount = validBookings.size,
    totalTripRevenue = totalTripRevenue,
    realizedRevenue = realizedRevenue,
    pendingRevenue = pendingRevenue,
    totalGstCollected = totalGstCollected,
    tripExpenses = tripDetails,
    emiExpenses = emiSum,
    emiCount = emiCount,
    otherPaymentsTotal = otherPaymentsSum,
    otherPaymentsCount = otherPaymentsCount,
    otherPaymentCategoryBreakdown = otherPaymentBreakdown,
    vehicleExpenses = vehicleExpSum,
    vehicleExpensesCount = vehicleExpCount,
    maintenancePaymentExpenses = maintPaySum,
    maintenancePaymentCount = maintPayCount,
    vehicleMaintenanceExpenses = vehicleMaintSum,
    vehicleMaintenanceCount = vehicleMaintCount,
    officeBusinessExpenses = officeBizSum,
    officeBusinessCount = officeBizCount,
    otherOperationalExpenses = otherOpSum,
    otherOperationalCount = otherOpCount,
    excludedReceiptsTotal = excludedReceiptsSum,
    excludedReceiptsCount = excludedReceiptsCount,
    historyItems = history.sortedByDescending { it.dateMs },
  )
}
