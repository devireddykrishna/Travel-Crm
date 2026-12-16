package com.example.data

import com.example.ui.components.buildCategoryFinancialExcelHtml
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class FinancialBreakdownEngineTest {

  @Test
  fun categoryBreakdownSeparatesTripAndOtherExpensesAndExcludesCustomerReceipts() {
    val bookings = listOf(
      Booking(
        id = "b1",
        customerName = "Arjun Rao",
        pickupLocation = "Bengaluru",
        dropLocation = "Mysuru",
        tripStatus = "Completed",
        paymentStatus = "Paid",
        totalAmount = 65000L,
        gstAmount = 1000L,
        fuelExpense = 1500L,
        driverBata = 500L,
        tollExpense = 350L,
        parkingExpense = 150L,
        otherExpense = 200L,
        expenseAmount = 99999L, // Stale total must NOT override entered form fields
        tripDate = "10-12-2026",
      ),
      Booking(
        id = "b2",
        customerName = "Cancelled Trip",
        tripStatus = "Cancelled",
        totalAmount = 5000L,
        tollExpense = 400L,
        tripDate = "11-12-2026",
      ),
    )

    val emiPayment = PaymentRecord(
      id = "p_emi",
      paymentCategory = "EMI Payment",
      paidTo = "HDFC Bank",
      paymentNotes = "Innova Monthly EMI",
      amount = 18000L,
      paymentChannel = "Bank Transfer",
      paymentStatus = "Paid",
      paymentDate = "05-12-2026",
    )
    val advancePayment = PaymentRecord(
      id = "p_adv",
      bookingId = "b1",
      paymentCategory = "Advance",
      paidTo = "Ramesh Driver",
      paymentNotes = "Driver Trip Advance",
      amount = 3000L,
      paymentChannel = "UPI",
      paymentStatus = "Paid",
      paymentDate = "06-12-2026",
    )
    val otherPayRecord = PaymentRecord(
      id = "p_othpay",
      paymentCategory = "Other Payments",
      paidTo = "Partner Agency",
      paymentNotes = "Sub-vendor settlement",
      amount = 2000L,
      paymentChannel = "Bank Transfer",
      paymentStatus = "Paid",
      paymentDate = "06-12-2026",
    )
    val vehicleExpPayment = PaymentRecord(
      id = "p_veh_exp",
      paymentCategory = "Vehicle Expenses",
      paidTo = "ICICI Lombard",
      paymentNotes = "Annual Commercial Insurance",
      amount = 4500L,
      paymentChannel = "Bank Transfer",
      paymentStatus = "Paid",
      paymentDate = "07-12-2026",
    )
    val maintPayment = PaymentRecord(
      id = "p_maint",
      paymentCategory = "Maintenance Expenses",
      paidTo = "Toyota Service Center",
      paymentNotes = "Brake pad replacement",
      amount = 3500L,
      paymentChannel = "Card",
      paymentStatus = "Paid",
      paymentDate = "07-12-2026",
    )
    val salaryPayment = PaymentRecord(
      id = "p_sal",
      paymentCategory = "Salaries",
      paidTo = "Office Staff",
      paymentNotes = "Monthly Salary",
      amount = 14000L,
      paymentChannel = "UPI",
      paymentStatus = "Paid",
      paymentDate = "08-12-2026",
    )
    val rentPayment = PaymentRecord(
      id = "p_rent",
      paymentCategory = "Office / Business Expenses",
      paidTo = "Office Landlord",
      paymentNotes = "Office Rent",
      amount = 8000L,
      paymentChannel = "Bank Transfer",
      paymentStatus = "Paid",
      paymentDate = "08-12-2026",
    )
    val otherOpPayment = PaymentRecord(
      id = "p_other_op",
      paymentCategory = "Other Operational Expenses",
      paidTo = "Local Vendor",
      paymentNotes = "Misc operational supplies",
      amount = 1200L,
      paymentChannel = "Cash",
      paymentStatus = "Paid",
      paymentDate = "09-12-2026",
    )

    // Customer receipts / incoming payments must NEVER be counted as expenses
    val customerReceipt = PaymentRecord(
      id = "p_receipt_1",
      bookingId = "b1",
      paymentCategory = "Customer Receipt",
      paidTo = "Arjun Rao",
      paymentNotes = "Advance collected from customer",
      amount = 15000L,
      paymentChannel = "UPI",
      paymentStatus = "Paid",
      paymentDate = "10-12-2026",
    )
    val incomingPayment = PaymentRecord(
      id = "p_receipt_2",
      paymentCategory = "Incoming Payment",
      paidTo = "Corporate Client",
      paymentNotes = "Invoice collection",
      amount = 25000L,
      paymentChannel = "Bank Transfer",
      paymentStatus = "Paid",
      paymentDate = "10-12-2026",
    )

    val vehicles = listOf(
      Vehicle(
        id = "v1",
        registrationNumber = "KA-01-AB-1234",
        modelName = "Toyota Innova",
        maintenanceCost = 2500L,
        serviceDate = "09-12-2026",
      ),
      // Duplicate vehicle ID should be deduplicated
      Vehicle(
        id = "v1",
        registrationNumber = "KA-01-AB-1234",
        modelName = "Toyota Innova",
        maintenanceCost = 2500L,
        serviceDate = "09-12-2026",
      ),
    )

    // Verify receipt classifier directly
    assertTrue(isIncomingCustomerReceipt(customerReceipt))
    assertTrue(isIncomingCustomerReceipt(incomingPayment))
    assertNull(classifyPaymentExpense(customerReceipt))
    assertNull(classifyPaymentExpense(incomingPayment))

    // Intentionally pass duplicate EMI payment ID to verify deduplication
    val summary = computeCategoryFinancialSummary(
      bookings = bookings,
      payments = listOf(
        emiPayment,
        emiPayment,
        advancePayment,
        otherPayRecord,
        vehicleExpPayment,
        maintPayment,
        salaryPayment,
        rentPayment,
        otherOpPayment,
        customerReceipt,
        incomingPayment,
      ),
      vehicles = vehicles,
    )

    // Revenue & GST
    assertEquals(1, summary.validBookingsCount)
    assertEquals(65000L, summary.totalTripRevenue)
    assertEquals(1000L, summary.totalGstCollected)

    // A. Trip Expenses — strictly entered form fields only
    assertEquals(1500L, summary.tripExpenses.fuel)
    assertEquals(500L, summary.tripExpenses.driverBata)
    assertEquals(350L, summary.tripExpenses.tollGate)
    assertEquals(150L, summary.tripExpenses.parking)
    assertEquals(200L, summary.tripExpenses.otherTrip)
    assertEquals(2700L, summary.totalTripExpenses)

    // B1. EMI Expenses strictly separated
    assertEquals(18000L, summary.emiExpenses)
    assertEquals(1, summary.emiCount)

    // B2. Other Payments strictly separated
    assertEquals(5000L, summary.otherPaymentsTotal)
    assertEquals(2, summary.otherPaymentsCount)
    assertEquals(2, summary.otherPaymentCategoryBreakdown.size)

    // B3. Operational Expenses strictly separated into 4 sub-categories
    assertEquals(4500L, summary.vehicleExpenses)
    assertEquals(1, summary.vehicleExpensesCount)
    assertEquals(3500L, summary.maintenancePaymentExpenses)
    assertEquals(2500L, summary.vehicleMaintenanceExpenses)
    assertEquals(6000L, summary.maintenanceExpensesTotal)
    assertEquals(2, summary.maintenanceTotalCount)
    assertEquals(22000L, summary.officeBusinessExpenses)
    assertEquals(2, summary.officeBusinessCount)
    assertEquals(1200L, summary.otherOperationalExpenses)
    assertEquals(1, summary.otherOperationalCount)
    assertEquals(33700L, summary.operationalExpensesTotal)

    // B. Total Other Expenses = EMI + Other Payments + Operational
    assertEquals(18000L + 5000L + 33700L, summary.totalOtherExpenses)

    // Grand Total Expenses = Trip Expenses + Total Other Expenses
    val expectedGrandTotal = 2700L + 56700L
    assertEquals(expectedGrandTotal, summary.grandTotalExpenses)
    assertEquals(expectedGrandTotal, summary.totalExpenses)

    // Net Profit = Total Trip Revenue - Grand Total Expenses - GST
    assertEquals(65000L - expectedGrandTotal - 1000L, summary.netProfit)

    // Excluded customer receipts tracked separately and NEVER included in history or totals
    assertEquals(40000L, summary.excludedReceiptsTotal)
    assertEquals(2, summary.excludedReceiptsCount)
    assertFalse(summary.historyItems.any { it.sourcePayment?.id == "p_receipt_1" })
    assertFalse(summary.historyItems.any { it.sourcePayment?.id == "p_receipt_2" })

    // Unified Expense History sums exactly to Grand Total Expenses with zero duplication
    // Items: 1 trip + 1 emi + 2 other payments + 1 vehicle exp + 1 maint pay + 2 office/biz + 1 other op + 1 fleet maint = 10
    assertEquals(10, summary.historyItems.size)
    assertEquals(summary.grandTotalExpenses, summary.historyItems.sumOf { it.amount })

    // Trip Expenses and Other Expenses remain strictly segregated by MainExpenseGroup
    val tripHistorySum = summary.historyItems
      .filter { it.mainGroup == MainExpenseGroup.TRIP_EXPENSES }
      .sumOf { it.amount }
    val otherHistorySum = summary.historyItems
      .filter { it.mainGroup == MainExpenseGroup.OTHER_EXPENSES }
      .sumOf { it.amount }
    assertEquals(summary.totalTripExpenses, tripHistorySum)
    assertEquals(summary.totalOtherExpenses, otherHistorySum)

    // Verify linked trip label on linked payment
    val linkedItem = summary.historyItems.first { it.sourcePayment?.id == "p_adv" }
    assertTrue(linkedItem.linkedTripLabel.contains("Arjun Rao"))
  }

  @Test
  fun editingAndDeletingPaymentsUpdatesExpenseHistoryWithoutDuplication() {
    val initialPayment = PaymentRecord(
      id = "p_edit_1",
      paymentCategory = "Vehicle Expenses",
      paidTo = "Tyre World",
      paymentNotes = "Front tyres",
      amount = 6000L,
      paymentChannel = "UPI",
      paymentDate = "12-12-2026",
    )

    val beforeEdit = computeCategoryFinancialSummary(emptyList(), listOf(initialPayment), emptyList())
    assertEquals(6000L, beforeEdit.vehicleExpenses)
    assertEquals(6000L, beforeEdit.grandTotalExpenses)
    assertEquals(1, beforeEdit.historyItems.size)

    // Edit payment amount & reclassify from Vehicle Expenses to Maintenance Expenses
    val editedPayment = initialPayment.copy(
      paymentCategory = "Maintenance Expenses",
      amount = 7500L,
    )
    val afterEdit = computeCategoryFinancialSummary(emptyList(), listOf(editedPayment), emptyList())
    assertEquals(0L, afterEdit.vehicleExpenses)
    assertEquals(7500L, afterEdit.maintenanceExpensesTotal)
    assertEquals(7500L, afterEdit.grandTotalExpenses)
    assertEquals(1, afterEdit.historyItems.size)

    // Delete payment
    val afterDelete = computeCategoryFinancialSummary(emptyList(), emptyList(), emptyList())
    assertEquals(0L, afterDelete.grandTotalExpenses)
    assertEquals(0, afterDelete.historyItems.size)
  }

  @Test
  fun excelExportContainsAllSeparateSectionsAndCategoryTotals() {
    val booking = Booking(
      id = "b_xls",
      customerName = "Meera Nair",
      pickupLocation = "Kochi",
      dropLocation = "Munnar",
      tripStatus = "Completed",
      paymentStatus = "Paid",
      totalAmount = 20000L,
      gstAmount = 500L,
      tollExpense = 250L,
      driverBata = 600L,
      parkingExpense = 100L,
      fuelExpense = 1200L,
      otherExpense = 50L,
      tripDate = "14-12-2026",
    )
    val payments = listOf(
      PaymentRecord(id = "e1", paymentCategory = "EMI Payment", paidTo = "SBI", amount = 5000L, paymentDate = "14-12-2026"),
      PaymentRecord(id = "e2", paymentCategory = "Other Payments", paidTo = "Broker", amount = 1000L, paymentDate = "14-12-2026"),
      PaymentRecord(id = "e3", paymentCategory = "Office / Business Expenses", paidTo = "WiFi", amount = 900L, paymentDate = "14-12-2026"),
      PaymentRecord(
        id = "r1",
        paymentCategory = "Customer Receipt",
        paidTo = "Excluded Receipt Payer",
        paymentNotes = "Incoming booking collection",
        amount = 20000L,
        paymentDate = "14-12-2026",
      ),
    )
    val summary = computeCategoryFinancialSummary(listOf(booking), payments, emptyList())
    val html = buildCategoryFinancialExcelHtml(
      summary = summary,
      validBookings = listOf(booking),
      agencyName = "Apex Travels",
      agencyGstin = "29ABCDE1234F1Z5",
    )

    assertEquals(2200L, summary.totalTripExpenses)
    assertEquals(6900L, summary.totalOtherExpenses)
    assertEquals(9100L, summary.grandTotalExpenses)
    assertTrue(html.contains("Total Trip Revenue"))
    assertTrue(html.contains("A. Total Trip Expenses"))
    assertTrue(html.contains("B1. Total EMI Expenses"))
    assertTrue(html.contains("B2. Total Other Payments"))
    assertTrue(html.contains("B3. Total Operational Expenses"))
    assertTrue(html.contains("B. Total Other Expenses"))
    assertTrue(html.contains("Grand Total Expenses"))
    assertTrue(html.contains("Net Profit"))
    assertTrue(html.contains("SECTION A — TRIP EXPENSES"))
    assertTrue(html.contains("SECTION B1 — EMI PAYMENTS"))
    assertTrue(html.contains("SECTION B2 — OTHER PAYMENTS"))
    assertTrue(html.contains("SECTION B3 — OPERATIONAL EXPENSES"))
    assertTrue(html.contains("COMPLETE EXPENSE HISTORY"))
    assertTrue(html.contains(">9100<"))
    assertFalse(html.contains("Excluded Receipt Payer"))
    assertFalse(html.contains("Incoming booking collection"))
  }
}
