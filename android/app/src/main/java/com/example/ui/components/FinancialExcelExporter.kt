package com.example.ui.components

import android.content.Context
import android.net.Uri
import com.example.data.Booking
import com.example.data.CategoryFinancialSummary
import com.example.data.ExpenseBucket
import com.example.data.OperationalSubCategory
import com.example.data.PaymentRecord
import com.example.data.Vehicle
import com.example.data.calculatedTripExpenses
import com.example.data.computeCategoryFinancialSummary
import com.example.data.formatToDdMmYyyy
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File

private fun escapeHtmlXml(raw: String): String =
  raw
    .replace("&", "&amp;")
    .replace("<", "&lt;")
    .replace(">", "&gt;")
    .replace("\"", "&quot;")

/**
 * Generates an Excel-compatible (.xls) workbook HTML/Spreadsheet report with separate sections:
 * 1. Financial Summary (all 8 category totals + GST)
 * 2. Section A: Trip Expenses (strictly Trip Expenses form fields only)
 * 3. Section B1: EMI Payments
 * 4. Section B2: Other Payments
 * 5. Section B3: Operational Expenses (Vehicle, Maintenance, Office/Business, Other Operational)
 * 6. Complete Unified Expense History
 */
fun buildCategoryFinancialExcelHtml(
  summary: CategoryFinancialSummary,
  validBookings: List<Booking>,
  agencyName: String,
  agencyGstin: String,
  fromDate: String = "",
  toDate: String = "",
): String {
  val safeAgency = escapeHtmlXml(agencyName.ifBlank { "Travel CRM Agency" })
  val safeGstin = escapeHtmlXml(agencyGstin.trim())
  val periodLabel = if (fromDate.isNotBlank() || toDate.isNotBlank()) {
    "${fromDate.ifBlank { "Start" }} to ${toDate.ifBlank { "Today" }}"
  } else {
    "All Dates"
  }

  val emiItems = summary.historyItems.filter { it.bucket == ExpenseBucket.EMI_EXPENSES }
  val otherPaymentItems = summary.historyItems.filter { it.bucket == ExpenseBucket.OTHER_PAYMENTS }
  val operationalItems = summary.historyItems.filter { it.bucket == ExpenseBucket.OPERATIONAL_EXPENSES }

  val sb = StringBuilder()
  sb.append(
    """
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="UTF-8" />
      <style>
        body { font-family: Arial, sans-serif; font-size: 11pt; }
        table { border-collapse: collapse; margin-bottom: 18px; width: 100%; }
        th, td { border: 1px solid #CBD5E1; padding: 6px 10px; text-align: left; }
        th { background-color: #1D63B8; color: #FFFFFF; font-weight: bold; }
        .sec-title { background-color: #E2E8F0; font-weight: bold; font-size: 12pt; color: #0F172A; }
        .sec-trip { background-color: #EA580C; color: #FFFFFF; }
        .sec-emi { background-color: #7C3AED; color: #FFFFFF; }
        .sec-otherpay { background-color: #1D63B8; color: #FFFFFF; }
        .sec-oper { background-color: #0F766E; color: #FFFFFF; }
        .num { text-align: right; mso-number-format:"#,##0"; }
        .bold { font-weight: bold; }
      </style>
    </head>
    <body>
      <h2>$safeAgency — Travel Revenue &amp; Category-Wise Expense Report</h2>
      <p><b>Period:</b> ${escapeHtmlXml(periodLabel)}${if (safeGstin.isNotBlank()) " &nbsp;|&nbsp; <b>GSTIN:</b> $safeGstin" else ""}</p>
    """.trimIndent()
  )

  // 1. Financial Summary (All 8 Required Separate Totals)
  sb.append(
    """
      <table>
        <tr><th colspan="3">1. TRAVEL REVENUE PERFORMANCE &amp; CATEGORY SUMMARY</th></tr>
        <tr><th>Financial Metric</th><th>Details / Entries</th><th class="num">Amount (INR)</th></tr>
        <tr class="bold"><td>Total Trip Revenue</td><td>${summary.validBookingsCount} Valid Trips (Paid: ${summary.realizedRevenue} | Pending: ${summary.pendingRevenue})</td><td class="num">${summary.totalTripRevenue}</td></tr>
        <tr class="bold"><td>A. Total Trip Expenses</td><td>Toll: ${summary.tripExpenses.tollGate} | Driver Bata: ${summary.tripExpenses.driverBata} | Parking: ${summary.tripExpenses.parking} | Fuel: ${summary.tripExpenses.fuel} | Other Trip: ${summary.tripExpenses.otherTrip}</td><td class="num">${summary.totalTripExpenses}</td></tr>
        <tr><td>B1. Total EMI Expenses</td><td>${summary.emiCount} EMI Entries</td><td class="num">${summary.emiExpenses}</td></tr>
        <tr><td>B2. Total Other Payments</td><td>${summary.otherPaymentsCount} Payment Entries</td><td class="num">${summary.otherPaymentsTotal}</td></tr>
        <tr><td>B3. Total Operational Expenses</td><td>Vehicle: ${summary.vehicleExpenses} | Maintenance: ${summary.maintenanceExpensesTotal} | Office/Business: ${summary.officeBusinessExpenses} | Other Operational: ${summary.otherOperationalExpenses}</td><td class="num">${summary.operationalExpensesTotal}</td></tr>
        <tr class="bold"><td>B. Total Other Expenses (EMI + Other Payments + Operational)</td><td>${summary.emiCount + summary.otherPaymentsCount + summary.operationalExpensesCount} Entries</td><td class="num">${summary.totalOtherExpenses}</td></tr>
        <tr class="bold"><td>Grand Total Expenses (Trip Expenses + Other Expenses)</td><td>Zero Duplicate Counting (Customer Receipts Excluded)</td><td class="num">${summary.grandTotalExpenses}</td></tr>
        <tr><td>GST Collected</td><td>Excluded from Net Profit</td><td class="num">${summary.totalGstCollected}</td></tr>
        <tr class="bold"><td>Net Profit</td><td>Total Trip Revenue - Grand Total Expenses - GST</td><td class="num">${summary.netProfit}</td></tr>
      </table>
    """.trimIndent()
  )

  // 2. Section A: Trip Expenses (Strictly Trip Expenses Form Fields)
  sb.append(
    """
      <table>
        <tr><th colspan="9" class="sec-trip">SECTION A — TRIP EXPENSES (${validBookings.size} TRIPS — EXACT FORM AMOUNTS ONLY)</th></tr>
        <tr><th>Date</th><th>Customer</th><th>Route</th><th class="num">Toll Gate</th><th class="num">Driver Bata</th><th class="num">Parking</th><th class="num">Fuel</th><th class="num">Other Trip</th><th class="num">Total Trip Expense</th></tr>
    """.trimIndent()
  )
  validBookings.forEach { b ->
    val route = listOf(b.pickupLocation.trim(), b.dropLocation.trim()).filter { it.isNotBlank() }.joinToString(" -> ")
    sb.append(
      "<tr><td>${escapeHtmlXml(formatToDdMmYyyy(b.tripDate))}</td>" +
        "<td>${escapeHtmlXml(b.customerName.ifBlank { "Customer" })}</td>" +
        "<td>${escapeHtmlXml(route)}</td>" +
        "<td class=\"num\">${b.tollExpense.coerceAtLeast(0L)}</td>" +
        "<td class=\"num\">${b.driverBata.coerceAtLeast(0L)}</td>" +
        "<td class=\"num\">${b.parkingExpense.coerceAtLeast(0L)}</td>" +
        "<td class=\"num\">${b.fuelExpense.coerceAtLeast(0L)}</td>" +
        "<td class=\"num\">${b.otherExpense.coerceAtLeast(0L)}</td>" +
        "<td class=\"num bold\">${b.calculatedTripExpenses()}</td></tr>"
    )
  }
  sb.append(
    "<tr class=\"bold\"><td colspan=\"3\">TOTAL TRIP EXPENSES</td>" +
      "<td class=\"num\">${summary.tripExpenses.tollGate}</td>" +
      "<td class=\"num\">${summary.tripExpenses.driverBata}</td>" +
      "<td class=\"num\">${summary.tripExpenses.parking}</td>" +
      "<td class=\"num\">${summary.tripExpenses.fuel}</td>" +
      "<td class=\"num\">${summary.tripExpenses.otherTrip}</td>" +
      "<td class=\"num\">${summary.totalTripExpenses}</td></tr></table>"
  )

  // 3. Section B1: EMI Payments
  sb.append(
    """
      <table>
        <tr><th colspan="6" class="sec-emi">SECTION B1 — EMI PAYMENTS (${emiItems.size} ENTRIES)</th></tr>
        <tr><th>Date</th><th>Title / Recipient</th><th>Description</th><th>Payment Mode</th><th>Linked Trip</th><th class="num">Amount (INR)</th></tr>
    """.trimIndent()
  )
  emiItems.forEach { item ->
    sb.append(
      "<tr><td>${escapeHtmlXml(item.date)}</td><td>${escapeHtmlXml(item.title)}</td><td>${escapeHtmlXml(item.description)}</td>" +
        "<td>${escapeHtmlXml(item.paymentMode)}</td><td>${escapeHtmlXml(item.linkedTripLabel)}</td><td class=\"num bold\">${item.amount}</td></tr>"
    )
  }
  sb.append("<tr class=\"bold\"><td colspan=\"5\">TOTAL EMI EXPENSES</td><td class=\"num\">${summary.emiExpenses}</td></tr></table>")

  // 4. Section B2: Other Payments
  sb.append(
    """
      <table>
        <tr><th colspan="6" class="sec-otherpay">SECTION B2 — OTHER PAYMENTS (${otherPaymentItems.size} ENTRIES)</th></tr>
        <tr><th>Date</th><th>Category &amp; Recipient</th><th>Description</th><th>Payment Mode</th><th>Linked Trip</th><th class="num">Amount (INR)</th></tr>
    """.trimIndent()
  )
  otherPaymentItems.forEach { item ->
    sb.append(
      "<tr><td>${escapeHtmlXml(item.date)}</td><td>${escapeHtmlXml(item.title)}</td><td>${escapeHtmlXml(item.description)}</td>" +
        "<td>${escapeHtmlXml(item.paymentMode)}</td><td>${escapeHtmlXml(item.linkedTripLabel)}</td><td class=\"num bold\">${item.amount}</td></tr>"
    )
  }
  sb.append("<tr class=\"bold\"><td colspan=\"5\">TOTAL OTHER PAYMENTS</td><td class=\"num\">${summary.otherPaymentsTotal}</td></tr></table>")

  // 5. Section B3: Operational Expenses (Vehicle, Maintenance, Office/Business, Other Operational)
  sb.append(
    """
      <table>
        <tr><th colspan="7" class="sec-oper">SECTION B3 — OPERATIONAL EXPENSES (${operationalItems.size} ENTRIES)</th></tr>
        <tr><th>Date</th><th>Sub-Category</th><th>Title / Recipient</th><th>Description</th><th>Payment Mode</th><th>Linked Trip</th><th class="num">Amount (INR)</th></tr>
    """.trimIndent()
  )
  operationalItems.forEach { item ->
    val subName = item.operationalSubCategory?.label ?: OperationalSubCategory.OTHER_OPERATIONAL_EXPENSES.label
    sb.append(
      "<tr><td>${escapeHtmlXml(item.date)}</td><td>${escapeHtmlXml(subName)}</td><td>${escapeHtmlXml(item.title)}</td>" +
        "<td>${escapeHtmlXml(item.description)}</td><td>${escapeHtmlXml(item.paymentMode)}</td><td>${escapeHtmlXml(item.linkedTripLabel)}</td>" +
        "<td class=\"num bold\">${item.amount}</td></tr>"
    )
  }
  sb.append(
    "<tr><td colspan=\"6\">Vehicle Expenses (${summary.vehicleExpensesCount})</td><td class=\"num\">${summary.vehicleExpenses}</td></tr>" +
      "<tr><td colspan=\"6\">Maintenance Expenses (${summary.maintenanceTotalCount})</td><td class=\"num\">${summary.maintenanceExpensesTotal}</td></tr>" +
      "<tr><td colspan=\"6\">Office / Business Expenses (${summary.officeBusinessCount})</td><td class=\"num\">${summary.officeBusinessExpenses}</td></tr>" +
      "<tr><td colspan=\"6\">Other Operational Expenses (${summary.otherOperationalCount})</td><td class=\"num\">${summary.otherOperationalExpenses}</td></tr>" +
      "<tr class=\"bold\"><td colspan=\"6\">TOTAL OPERATIONAL EXPENSES</td><td class=\"num\">${summary.operationalExpensesTotal}</td></tr></table>"
  )

  // 6. Complete Unified Expense History
  sb.append(
    """
      <table>
        <tr><th colspan="8">COMPLETE EXPENSE HISTORY (${summary.historyItems.size} TRANSACTIONS — GRAND TOTAL: INR ${summary.grandTotalExpenses})</th></tr>
        <tr><th>Date</th><th>Main Category</th><th>Category / Sub-Category</th><th>Title</th><th>Description</th><th>Payment Mode</th><th>Linked Booking / Trip</th><th class="num">Amount (INR)</th></tr>
    """.trimIndent()
  )
  summary.historyItems.forEach { item ->
    sb.append(
      "<tr><td>${escapeHtmlXml(item.date)}</td>" +
        "<td>${escapeHtmlXml(item.mainGroup.label)}</td>" +
        "<td>${escapeHtmlXml(item.categoryLabel)}</td>" +
        "<td>${escapeHtmlXml(item.title)}</td>" +
        "<td>${escapeHtmlXml(item.description)}</td>" +
        "<td>${escapeHtmlXml(item.paymentMode.ifBlank { "-" })}</td>" +
        "<td>${escapeHtmlXml(item.linkedTripLabel.ifBlank { "-" })}</td>" +
        "<td class=\"num bold\">${item.amount}</td></tr>"
    )
  }
  sb.append("<tr class=\"bold\"><td colspan=\"7\">GRAND TOTAL EXPENSES</td><td class=\"num\">${summary.grandTotalExpenses}</td></tr></table></body></html>")

  return sb.toString()
}

suspend fun writeCategoryFinancialExcelToUri(
  context: Context,
  destUri: Uri,
  bookings: List<Booking>,
  payments: List<PaymentRecord>,
  vehicles: List<Vehicle>,
  agencyName: String,
  agencyGstin: String,
  fromDate: String = "",
  toDate: String = "",
): Result<Unit> = withContext(Dispatchers.IO) {
  runCatching {
    val validBookings = filterBookingsByDateRange(bookings.filter { it.tripStatus != "Cancelled" }, fromDate, toDate)
    val validPayments = filterPaymentsByDateRange(payments, fromDate, toDate)
    val summary = computeCategoryFinancialSummary(
      bookings = validBookings,
      payments = validPayments,
      vehicles = vehicles,
      allBookingsForLinking = bookings
    )
    val htmlExcel = buildCategoryFinancialExcelHtml(
      summary = summary,
      validBookings = validBookings,
      agencyName = agencyName,
      agencyGstin = agencyGstin,
      fromDate = fromDate,
      toDate = toDate
    )
    context.contentResolver.openOutputStream(destUri)?.use { out ->
      out.write(htmlExcel.toByteArray(Charsets.UTF_8))
      out.flush()
    } ?: error("Unable to open destination Excel file")
  }
}

suspend fun generateCategoryFinancialExcelTempFile(
  context: Context,
  bookings: List<Booking>,
  payments: List<PaymentRecord>,
  vehicles: List<Vehicle>,
  agencyName: String,
  agencyGstin: String,
  fromDate: String = "",
  toDate: String = "",
): Result<File> = withContext(Dispatchers.IO) {
  runCatching {
    val validBookings = filterBookingsByDateRange(bookings.filter { it.tripStatus != "Cancelled" }, fromDate, toDate)
    val validPayments = filterPaymentsByDateRange(payments, fromDate, toDate)
    val summary = computeCategoryFinancialSummary(
      bookings = validBookings,
      payments = validPayments,
      vehicles = vehicles,
      allBookingsForLinking = bookings
    )
    val htmlExcel = buildCategoryFinancialExcelHtml(
      summary = summary,
      validBookings = validBookings,
      agencyName = agencyName,
      agencyGstin = agencyGstin,
      fromDate = fromDate,
      toDate = toDate
    )
    val exportDir = File(context.cacheDir, "invoices").apply { mkdirs() }
    val excelFile = File(exportDir, "Travel_CRM_Category_Expenses_Report.xls")
    excelFile.writeText(htmlExcel, Charsets.UTF_8)
    excelFile
  }
}
