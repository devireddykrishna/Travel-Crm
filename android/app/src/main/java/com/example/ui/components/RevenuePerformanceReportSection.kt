package com.example.ui.components

import android.graphics.Paint
import android.graphics.Typeface
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccountBalance
import androidx.compose.material.icons.filled.ArrowUpward
import androidx.compose.material.icons.filled.Badge
import androidx.compose.material.icons.filled.BarChart
import androidx.compose.material.icons.filled.BusinessCenter
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.Campaign
import androidx.compose.material.icons.filled.ConfirmationNumber
import androidx.compose.material.icons.filled.Description
import androidx.compose.material.icons.filled.DirectionsCar
import androidx.compose.material.icons.filled.Payments
import androidx.compose.material.icons.filled.TrendingUp
import androidx.compose.material.icons.filled.WorkspacePremium
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.Booking
import com.example.data.CategoryFinancialSummary
import com.example.data.PaymentRecord
import com.example.data.Vehicle
import com.example.data.computeCategoryFinancialSummary
import com.example.data.formatToDdMmYyyy
import com.example.ui.formatInr
import java.util.Calendar
import java.util.Locale
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.pow
import kotlin.math.roundToInt
import kotlin.math.sin

// Infographic palette aligned with the Travel Revenue & Performance Report layout
private val ReportNavy = Color(0xFF0D253F)
private val ReportInk = Color(0xFF162C42)
private val ReportMuted = Color(0xFF475569)
private val ReportBorder = Color(0xFFD5E5DE)
private val ReportDivider = Color(0xFFD7E4DF)
private val ReportGridLine = Color(0xFFD4E2DC)
private val ReportAxisLine = Color(0xFF1E3246)
private val ReportBgTop = Color(0xFFFBFEFD)
private val ReportBgBottom = Color(0xFFEAF7F1)
private val ReportMintDecor = Color(0xFFCDEBD9)

// Revenue trend emerald gradient
private val TrendBarTop = Color(0xFF48CC89)
private val TrendBarBottom = Color(0xFF15945B)
private val TrendLegendGreen = Color(0xFF20A56B)

// Operating expenses 5-slice 3D pie palette
private val SliceFuelRed = Color(0xFFEC4242)
private val SliceFuelRedDark = Color(0xFFB52626)
private val SliceDriverBlue = Color(0xFF1B5FB8)
private val SliceDriverBlueDark = Color(0xFF113E7C)
private val SliceMarketingSky = Color(0xFF52C0EB)
private val SliceMarketingSkyDark = Color(0xFF2B8CB5)
private val SlicePermitsGreen = Color(0xFF23AE68)
private val SlicePermitsGreenDark = Color(0xFF147744)
private val SliceOfficeAmber = Color(0xFFF6B229)
private val SliceOfficeAmberDark = Color(0xFFC28311)

// Key Travel Indicator card accents
private val DailyGreenBadge = Color(0xFF21A46A)
private val MonthlyBlueBadge = Color(0xFF2462B8)
private val YearlyAmberBadge = Color(0xFFE59A24)

// Booking Growth Rate graduated green bars
private val GrowthDailyBar = Color(0xFFA8D7C3)
private val GrowthMonthlyBar = Color(0xFF2AA074)
private val GrowthYearlyBar = Color(0xFF087B4E)

private data class ParsedDate(val day: Int, val month: Int, val year: Int)

private data class ExpenseSlice(
  val label: String,
  val amount: Long,
  val percent: Int,
  val topColor: Color,
  val sideColor: Color,
  val icon: ImageVector,
)

private data class PeriodMetrics(
  val bookingsCount: Int,
  val revenue: Long,
  val tripExpenses: Long,
  val emiExpenses: Long,
  val otherPayments: Long,
  val operationalExpenses: Long,
  val totalOtherExpenses: Long,
  val expenses: Long,
  val gstCollected: Long,
  val netProfit: Long,
  val marginPercent: Double,
  val growthPercent: Double,
)

private data class RevenuePerformanceSnapshot(
  val fiscalYear: Int,
  val daily: PeriodMetrics,
  val monthly: PeriodMetrics,
  val yearly: PeriodMetrics,
  val categorySummary: CategoryFinancialSummary,
  val expenseSlices: List<ExpenseSlice>,
  val totalExpenses: Long,
)

private fun parseDdMmYyyy(raw: String): ParsedDate? {
  val norm = formatToDdMmYyyy(raw)
  val parts = norm.split("-", "/")
  if (parts.size != 3) return null
  val d = parts[0].toIntOrNull() ?: return null
  val m = parts[1].toIntOrNull() ?: return null
  val y = parts[2].toIntOrNull() ?: return null
  if (m !in 1..12 || d !in 1..31 || y < 2000) return null
  return ParsedDate(d, m, y)
}

internal fun formatCompactInr(amount: Long, shortSuffix: Boolean = false): String {
  val sign = if (amount < 0L) "-" else ""
  val absVal = abs(amount)
  return when {
    absVal >= 10_000_000L -> {
      val cr = absVal / 10_000_000.0
      "$sign₹${String.format(Locale.US, "%.2f", cr)} ${if (shortSuffix) "Cr" else "Crore"}"
    }
    absVal >= 100_000L -> {
      val lakh = absVal / 100_000.0
      "$sign₹${String.format(Locale.US, if (lakh >= 10.0) "%.1f" else "%.2f", lakh)} ${if (shortSuffix) "L" else "Lakh"}"
    }
    else -> formatInr(amount)
  }
}

private fun formatAxisInr(amount: Long): String {
  val absVal = abs(amount)
  return when {
    absVal == 0L -> "₹0"
    absVal >= 10_000_000L -> "₹${String.format(Locale.US, "%.2f", absVal / 10_000_000.0)} Cr"
    absVal >= 100_000L -> "₹${String.format(Locale.US, if (absVal >= 1_000_000L) "%.1f" else "%.2f", absVal / 100_000.0)} L"
    absVal >= 1_000L -> "₹${String.format(Locale.US, "%.0f", absVal / 1_000.0)} K"
    else -> "₹$absVal"
  }
}

private fun formatIndianNumber(value: Int): String {
  val sign = if (value < 0) "-" else ""
  val digits = abs(value).toString()
  if (digits.length <= 3) return "$sign$digits"
  val lastThree = digits.takeLast(3)
  val rest = digits.dropLast(3)
  val grouped = buildString {
    var i = rest.length
    while (i > 0) {
      val start = max(0, i - 2)
      if (isNotEmpty()) insert(0, ',')
      insert(0, rest.substring(start, i))
      i = start
    }
  }
  return "$sign$grouped,$lastThree"
}

private fun formatOneDecimal(value: Double): String {
  val clean = if (value.isNaN() || value.isInfinite()) 0.0 else value
  return String.format(Locale.US, "%.1f", clean)
}

private fun computeMargin(netProfit: Long, revenue: Long): Double {
  if (revenue <= 0L) return 0.0
  return (netProfit.toDouble() / revenue.toDouble()) * 100.0
}

private fun computeBookingGrowth(current: Int, previous: Int): Double {
  if (previous <= 0) return if (current > 0) 100.0 else 0.0
  return ((current - previous).toDouble() / previous.toDouble()) * 100.0
}

private fun buildCategoryExpenseSlices(
  summary: CategoryFinancialSummary,
): Pair<List<ExpenseSlice>, Long> {
  val rawItems = listOf(
    Triple("Trip Expenses", summary.totalTripExpenses, Triple(SliceFuelRed, SliceFuelRedDark, Icons.Default.DirectionsCar)),
    Triple("EMI Payments", summary.emiExpenses, Triple(SliceDriverBlue, SliceDriverBlueDark, Icons.Default.AccountBalance)),
    Triple("Other Payments", summary.otherPaymentsTotal, Triple(SlicePermitsGreen, SlicePermitsGreenDark, Icons.Default.Payments)),
    Triple("Operational Expenses", summary.operationalExpensesTotal, Triple(SliceOfficeAmber, SliceOfficeAmberDark, Icons.Default.BusinessCenter)),
  )

  val total = summary.grandTotalExpenses.coerceAtLeast(0L)
  val rawPcts = rawItems.map { (_, amt, _) ->
    if (total > 0L) ((amt * 100.0) / total).roundToInt() else 0
  }.toMutableList()

  // Ensure non-zero percentages sum cleanly to 100%
  if (total > 0L) {
    val diff = 100 - rawPcts.sum()
    if (diff != 0) {
      val maxIdx = rawItems.indices.maxByOrNull { rawItems[it].second } ?: 0
      rawPcts[maxIdx] = (rawPcts[maxIdx] + diff).coerceAtLeast(0)
    }
  }

  val slices = rawItems.mapIndexed { idx, (label, amt, style) ->
    ExpenseSlice(
      label = label,
      amount = amt,
      percent = rawPcts[idx],
      topColor = style.first,
      sideColor = style.second,
      icon = style.third,
    )
  }
  return slices to total
}

private fun computeRevenuePerformanceReport(
  bookings: List<Booking>,
  vehicles: List<Vehicle>,
  payments: List<PaymentRecord>,
  todayDate: String,
): RevenuePerformanceSnapshot {
  val validBookings = bookings.filter { !it.tripStatus.equals("Cancelled", ignoreCase = true) }
  val dedupPayments = payments.distinctBy {
    it.id.ifBlank { "${it.paymentDate}_${it.paymentCategory}_${it.paidTo}_${it.amount}" }
  }
  val nowCal = Calendar.getInstance()
  val todayParsed = parseDdMmYyyy(todayDate) ?: ParsedDate(
    day = nowCal.get(Calendar.DAY_OF_MONTH),
    month = nowCal.get(Calendar.MONTH) + 1,
    year = nowCal.get(Calendar.YEAR),
  )

  val bookingsWithDates = validBookings.map { it to parseDdMmYyyy(it.tripDate) }
  val paymentsWithDates = dedupPayments.map { it to parseDdMmYyyy(it.paymentDate) }

  // Yearly total (current fiscal year, plus any records without a parseable date)
  val yearlyBookings = bookingsWithDates
    .filter { (_, d) -> d == null || d.year == todayParsed.year }
    .map { it.first }
  val yearlyPayments = paymentsWithDates
    .filter { (_, d) -> d == null || d.year == todayParsed.year }
    .map { it.first }

  val yearlySummary = computeCategoryFinancialSummary(
    bookings = yearlyBookings,
    payments = yearlyPayments,
    vehicles = vehicles,
    allBookingsForLinking = bookings,
  )

  val prevYearBookingsCount = bookingsWithDates.count { (_, d) -> d != null && d.year == todayParsed.year - 1 }
  val yearlyGrowth = computeBookingGrowth(yearlySummary.validBookingsCount, prevYearBookingsCount)

  // Monthly metrics (current month, or average per active month if current month is empty)
  val currentMonthBookings = bookingsWithDates
    .filter { (_, d) -> d != null && d.month == todayParsed.month && d.year == todayParsed.year }
    .map { it.first }
  val currentMonthPayments = paymentsWithDates
    .filter { (_, d) -> d != null && d.month == todayParsed.month && d.year == todayParsed.year }
    .map { it.first }
  val currentMonthVehicles = vehicles.filter {
    val sd = parseDdMmYyyy(it.serviceDate)
    sd != null && sd.month == todayParsed.month && sd.year == todayParsed.year
  }

  val distinctActiveMonths = bookingsWithDates
    .mapNotNull { (_, d) -> if (d != null && d.year == todayParsed.year) d.month else null }
    .toSet()
    .size
    .coerceAtLeast(1)

  val monthlyCount: Int
  val monthlyRev: Long
  val monthlyTripExp: Long
  val monthlyEmiExp: Long
  val monthlyOtherPayExp: Long
  val monthlyOperExp: Long
  val monthlyTotalOtherExp: Long
  val monthlyExp: Long
  val monthlyGst: Long
  if (currentMonthBookings.isNotEmpty() || currentMonthPayments.isNotEmpty() || currentMonthVehicles.any { it.maintenanceCost > 0L }) {
    val mSum = computeCategoryFinancialSummary(
      bookings = currentMonthBookings,
      payments = currentMonthPayments,
      vehicles = currentMonthVehicles,
      allBookingsForLinking = bookings,
    )
    monthlyCount = mSum.validBookingsCount
    monthlyRev = mSum.totalTripRevenue
    monthlyTripExp = mSum.totalTripExpenses
    monthlyEmiExp = mSum.emiExpenses
    monthlyOtherPayExp = mSum.otherPaymentsTotal
    monthlyOperExp = mSum.operationalExpensesTotal
    monthlyTotalOtherExp = mSum.totalOtherExpenses
    monthlyExp = mSum.grandTotalExpenses
    monthlyGst = mSum.totalGstCollected
  } else {
    monthlyCount = (yearlySummary.validBookingsCount.toDouble() / distinctActiveMonths).roundToInt()
    monthlyRev = yearlySummary.totalTripRevenue / distinctActiveMonths
    monthlyTripExp = yearlySummary.totalTripExpenses / distinctActiveMonths
    monthlyEmiExp = yearlySummary.emiExpenses / distinctActiveMonths
    monthlyOtherPayExp = yearlySummary.otherPaymentsTotal / distinctActiveMonths
    monthlyOperExp = yearlySummary.operationalExpensesTotal / distinctActiveMonths
    monthlyTotalOtherExp = monthlyEmiExp + monthlyOtherPayExp + monthlyOperExp
    monthlyExp = monthlyTripExp + monthlyTotalOtherExp
    monthlyGst = yearlySummary.totalGstCollected / distinctActiveMonths
  }
  val monthlyNet = monthlyRev - monthlyExp - monthlyGst

  val prevMonthCal = Calendar.getInstance().apply {
    set(todayParsed.year, todayParsed.month - 1, 1)
    add(Calendar.MONTH, -1)
  }
  val prevMonthCount = bookingsWithDates.count { (_, d) ->
    d != null && d.month == prevMonthCal.get(Calendar.MONTH) + 1 && d.year == prevMonthCal.get(Calendar.YEAR)
  }
  val monthlyGrowth = computeBookingGrowth(currentMonthBookings.size, prevMonthCount)

  // Daily average metrics (today if available, otherwise daily average across active booking days)
  val todayBookings = bookingsWithDates
    .filter { (_, d) -> d != null && d.day == todayParsed.day && d.month == todayParsed.month && d.year == todayParsed.year }
    .map { it.first }
  val todayPayments = paymentsWithDates
    .filter { (_, d) -> d != null && d.day == todayParsed.day && d.month == todayParsed.month && d.year == todayParsed.year }
    .map { it.first }
  val todayVehicles = vehicles.filter {
    val sd = parseDdMmYyyy(it.serviceDate)
    sd != null && sd.day == todayParsed.day && sd.month == todayParsed.month && sd.year == todayParsed.year
  }

  val distinctActiveDaysInMonth = bookingsWithDates
    .mapNotNull { (_, d) -> if (d != null && d.year == todayParsed.year && d.month == todayParsed.month) d.day else null }
    .toSet()
    .size
  val distinctActiveDaysInYear = bookingsWithDates
    .mapNotNull { (_, d) -> if (d != null && d.year == todayParsed.year) "${d.month}-${d.day}" else null }
    .toSet()
    .size

  val dailyCount: Int
  val dailyRev: Long
  val dailyTripExp: Long
  val dailyEmiExp: Long
  val dailyOtherPayExp: Long
  val dailyOperExp: Long
  val dailyTotalOtherExp: Long
  val dailyExp: Long
  val dailyGst: Long
  when {
    todayBookings.isNotEmpty() || todayPayments.isNotEmpty() || todayVehicles.any { it.maintenanceCost > 0L } -> {
      val dSum = computeCategoryFinancialSummary(
        bookings = todayBookings,
        payments = todayPayments,
        vehicles = todayVehicles,
        allBookingsForLinking = bookings,
      )
      dailyCount = dSum.validBookingsCount
      dailyRev = dSum.totalTripRevenue
      dailyTripExp = dSum.totalTripExpenses
      dailyEmiExp = dSum.emiExpenses
      dailyOtherPayExp = dSum.otherPaymentsTotal
      dailyOperExp = dSum.operationalExpensesTotal
      dailyTotalOtherExp = dSum.totalOtherExpenses
      dailyExp = dSum.grandTotalExpenses
      dailyGst = dSum.totalGstCollected
    }
    distinctActiveDaysInMonth > 0 -> {
      dailyCount = (currentMonthBookings.size.toDouble() / distinctActiveDaysInMonth).roundToInt()
      dailyRev = monthlyRev / distinctActiveDaysInMonth
      dailyTripExp = monthlyTripExp / distinctActiveDaysInMonth
      dailyEmiExp = monthlyEmiExp / distinctActiveDaysInMonth
      dailyOtherPayExp = monthlyOtherPayExp / distinctActiveDaysInMonth
      dailyOperExp = monthlyOperExp / distinctActiveDaysInMonth
      dailyTotalOtherExp = dailyEmiExp + dailyOtherPayExp + dailyOperExp
      dailyExp = dailyTripExp + dailyTotalOtherExp
      dailyGst = monthlyGst / distinctActiveDaysInMonth
    }
    distinctActiveDaysInYear > 0 -> {
      dailyCount = (yearlySummary.validBookingsCount.toDouble() / distinctActiveDaysInYear).roundToInt()
      dailyRev = yearlySummary.totalTripRevenue / distinctActiveDaysInYear
      dailyTripExp = yearlySummary.totalTripExpenses / distinctActiveDaysInYear
      dailyEmiExp = yearlySummary.emiExpenses / distinctActiveDaysInYear
      dailyOtherPayExp = yearlySummary.otherPaymentsTotal / distinctActiveDaysInYear
      dailyOperExp = yearlySummary.operationalExpensesTotal / distinctActiveDaysInYear
      dailyTotalOtherExp = dailyEmiExp + dailyOtherPayExp + dailyOperExp
      dailyExp = dailyTripExp + dailyTotalOtherExp
      dailyGst = yearlySummary.totalGstCollected / distinctActiveDaysInYear
    }
    else -> {
      dailyCount = 0
      dailyRev = 0L
      dailyTripExp = 0L
      dailyEmiExp = 0L
      dailyOtherPayExp = 0L
      dailyOperExp = 0L
      dailyTotalOtherExp = 0L
      dailyExp = 0L
      dailyGst = 0L
    }
  }
  val dailyNet = dailyRev - dailyExp - dailyGst

  val prevDayCal = Calendar.getInstance().apply {
    set(todayParsed.year, todayParsed.month - 1, todayParsed.day)
    add(Calendar.DAY_OF_MONTH, -1)
  }
  val prevDayCount = bookingsWithDates.count { (_, d) ->
    d != null &&
      d.day == prevDayCal.get(Calendar.DAY_OF_MONTH) &&
      d.month == prevDayCal.get(Calendar.MONTH) + 1 &&
      d.year == prevDayCal.get(Calendar.YEAR)
  }
  val dailyGrowth = computeBookingGrowth(todayBookings.size, prevDayCount)

  val (expenseSlices, totalExpenses) = buildCategoryExpenseSlices(yearlySummary)

  return RevenuePerformanceSnapshot(
    fiscalYear = todayParsed.year,
    daily = PeriodMetrics(
      bookingsCount = dailyCount,
      revenue = dailyRev,
      tripExpenses = dailyTripExp,
      emiExpenses = dailyEmiExp,
      otherPayments = dailyOtherPayExp,
      operationalExpenses = dailyOperExp,
      totalOtherExpenses = dailyTotalOtherExp,
      expenses = dailyExp,
      gstCollected = dailyGst,
      netProfit = dailyNet,
      marginPercent = computeMargin(dailyNet, dailyRev),
      growthPercent = dailyGrowth,
    ),
    monthly = PeriodMetrics(
      bookingsCount = monthlyCount,
      revenue = monthlyRev,
      tripExpenses = monthlyTripExp,
      emiExpenses = monthlyEmiExp,
      otherPayments = monthlyOtherPayExp,
      operationalExpenses = monthlyOperExp,
      totalOtherExpenses = monthlyTotalOtherExp,
      expenses = monthlyExp,
      gstCollected = monthlyGst,
      netProfit = monthlyNet,
      marginPercent = computeMargin(monthlyNet, monthlyRev),
      growthPercent = monthlyGrowth,
    ),
    yearly = PeriodMetrics(
      bookingsCount = yearlySummary.validBookingsCount,
      revenue = yearlySummary.totalTripRevenue,
      tripExpenses = yearlySummary.totalTripExpenses,
      emiExpenses = yearlySummary.emiExpenses,
      otherPayments = yearlySummary.otherPaymentsTotal,
      operationalExpenses = yearlySummary.operationalExpensesTotal,
      totalOtherExpenses = yearlySummary.totalOtherExpenses,
      expenses = yearlySummary.grandTotalExpenses,
      gstCollected = yearlySummary.totalGstCollected,
      netProfit = yearlySummary.netProfit,
      marginPercent = computeMargin(yearlySummary.netProfit, yearlySummary.totalTripRevenue),
      growthPercent = yearlyGrowth,
    ),
    categorySummary = yearlySummary,
    expenseSlices = expenseSlices,
    totalExpenses = totalExpenses,
  )
}

@Composable
fun RevenuePerformanceReportSection(
  bookings: List<Booking>,
  vehicles: List<Vehicle>,
  payments: List<PaymentRecord>,
  todayDate: String,
  modifier: Modifier = Modifier,
) {
  val report = remember(bookings, vehicles, payments, todayDate) {
    computeRevenuePerformanceReport(bookings, vehicles, payments, todayDate)
  }

  Surface(
    modifier = modifier
      .fillMaxWidth()
      .testTag("revenue_performance_report_section"),
    shape = RoundedCornerShape(22.dp),
    shadowElevation = 2.dp,
    border = BorderStroke(1.dp, ReportBorder),
    color = ReportBgTop,
  ) {
    Box(
      modifier = Modifier
        .fillMaxWidth()
        .background(
          Brush.verticalGradient(
            colors = listOf(ReportBgTop, Color(0xFFF6FCF9), ReportBgBottom),
          ),
        ),
    ) {
      // Soft decorative pastel curves & bottom-right 4-point sparkle matching the infographic
      Canvas(modifier = Modifier.matchParentSize()) {
        // Bottom-left soft mint arc
        drawCircle(
          color = ReportMintDecor.copy(alpha = 0.42f),
          radius = size.minDimension * 0.24f,
          center = Offset(size.width * 0.06f, size.height * 0.96f),
        )
        // Subtle sweeping band near bottom-left
        val bandPath = Path().apply {
          moveTo(0f, size.height * 0.78f)
          quadraticTo(size.width * 0.14f, size.height * 0.85f, size.width * 0.24f, size.height)
          lineTo(0f, size.height)
          close()
        }
        drawPath(bandPath, color = ReportMintDecor.copy(alpha = 0.28f))

        // Bottom-right pale 4-point star
        val starCenter = Offset(size.width - 28.dp.toPx(), size.height - 26.dp.toPx())
        val outerR = 14.dp.toPx()
        val innerR = 3.5.dp.toPx()
        val starPath = Path().apply {
          for (i in 0 until 8) {
            val r = if (i % 2 == 0) outerR else innerR
            val angle = (i * 45.0) * PI / 180.0
            val x = starCenter.x + (r * cos(angle)).toFloat()
            val y = starCenter.y + (r * sin(angle)).toFloat()
            if (i == 0) moveTo(x, y) else lineTo(x, y)
          }
          close()
        }
        drawPath(starPath, color = Color.White.copy(alpha = 0.85f))
      }

      BoxWithConstraints(
        modifier = Modifier
          .fillMaxWidth()
          .padding(horizontal = 16.dp, vertical = 18.dp),
      ) {
        val isWide = maxWidth >= 640.dp
        val isThreeColCards = maxWidth >= 700.dp

        Column(
          modifier = Modifier.fillMaxWidth(),
          verticalArrangement = Arrangement.spacedBy(18.dp),
        ) {
          // 1. Centered Main Title Header
          Text(
            text = "TRAVEL REVENUE & PERFORMANCE REPORT - ${report.fiscalYear}",
            modifier = Modifier
              .fillMaxWidth()
              .testTag("revenue_report_title"),
            color = ReportNavy,
            fontSize = if (isWide) 20.sp else 16.sp,
            fontWeight = FontWeight.ExtraBold,
            letterSpacing = 0.5.sp,
            textAlign = TextAlign.Center,
            lineHeight = if (isWide) 26.sp else 22.sp,
          )

          // 2. Top Row: Travel Revenue Trend (Left) + Operating Expenses Breakdown (Right)
          if (isWide) {
            Row(
              modifier = Modifier
                .fillMaxWidth()
                .height(IntrinsicSize.Min),
              horizontalArrangement = Arrangement.spacedBy(16.dp),
            ) {
              TravelRevenueTrendSection(
                report = report,
                modifier = Modifier.weight(1f),
              )
              Box(
                modifier = Modifier
                  .width(1.dp)
                  .fillMaxHeight()
                  .background(ReportDivider),
              )
              OperatingExpensesBreakdownSection(
                slices = report.expenseSlices,
                totalExpenses = report.totalExpenses,
                modifier = Modifier.weight(1.08f),
              )
            }
          } else {
            Column(
              modifier = Modifier.fillMaxWidth(),
              verticalArrangement = Arrangement.spacedBy(18.dp),
            ) {
              TravelRevenueTrendSection(
                report = report,
                modifier = Modifier.fillMaxWidth(),
              )
              HorizontalDivider(color = ReportDivider, thickness = 1.dp)
              OperatingExpensesBreakdownSection(
                slices = report.expenseSlices,
                totalExpenses = report.totalExpenses,
                modifier = Modifier.fillMaxWidth(),
              )
            }
          }

          // 2.5 Category-Wise Financial Breakdown (Strict Non-Overlapping Categories)
          CategoryWisePerformanceBreakdownCard(
            summary = report.categorySummary,
            fiscalYear = report.fiscalYear,
          )

          // 3. Middle Section: Key Travel Indicators (3 Elevated Cards)
          KeyTravelIndicatorsSection(
            report = report,
            threeColumns = isThreeColCards,
          )

          // 4. Bottom Section: Booking Growth Rate (%) + Total Annual Bookings Summary Pill
          BookingGrowthRateSection(
            report = report,
            isWide = isWide,
          )
        }
      }
    }
  }
}

@Composable
private fun TravelRevenueTrendSection(
  report: RevenuePerformanceSnapshot,
  modifier: Modifier = Modifier,
) {
  val bars = remember(report) {
    listOf(
      "Daily Avg" to report.daily.revenue.coerceAtLeast(0L),
      "Monthly Avg" to report.monthly.revenue.coerceAtLeast(0L),
      "Yearly Total" to report.yearly.revenue.coerceAtLeast(0L),
    )
  }
  val maxVal = bars.maxOfOrNull { it.second } ?: 0L
  val niceMax = remember(maxVal) { computeNiceAxisMax(maxVal) }
  val yTicks = remember(niceMax) {
    listOf(niceMax, (niceMax * 2L) / 3L, niceMax / 3L, 0L)
  }

  Column(
    modifier = modifier.testTag("revenue_trend_chart"),
    verticalArrangement = Arrangement.spacedBy(8.dp),
  ) {
    Text(
      text = "Travel Revenue Trend\n(Daily / Monthly / Yearly)",
      color = ReportNavy,
      fontSize = 15.sp,
      fontWeight = FontWeight.ExtraBold,
      lineHeight = 20.sp,
    )

    // Centered green square legend
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.Center,
      verticalAlignment = Alignment.CenterVertically,
    ) {
      Box(
        modifier = Modifier
          .size(11.dp)
          .clip(RoundedCornerShape(2.dp))
          .background(TrendLegendGreen),
      )
      Spacer(modifier = Modifier.width(6.dp))
      Text(
        text = "Travel Revenue",
        color = ReportInk,
        fontSize = 12.sp,
        fontWeight = FontWeight.SemiBold,
      )
    }

    // Bar Chart area
    val chartHeight = 178.dp
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .padding(top = 4.dp),
      verticalAlignment = Alignment.Bottom,
    ) {
      // Y-Axis Labels
      Column(
        modifier = Modifier
          .width(58.dp)
          .height(chartHeight),
        verticalArrangement = Arrangement.SpaceBetween,
        horizontalAlignment = Alignment.End,
      ) {
        yTicks.forEach { tick ->
          Text(
            text = formatAxisInr(tick),
            color = ReportInk,
            fontSize = 10.sp,
            fontWeight = FontWeight.Medium,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier.padding(end = 6.dp),
          )
        }
      }

      // Plot Canvas + Value Labels
      Box(
        modifier = Modifier
          .weight(1f)
          .height(chartHeight),
      ) {
        val density = LocalDensity.current
        Canvas(modifier = Modifier.fillMaxSize()) {
          val topPad = 20.dp.toPx()
          val bottomY = size.height - 2.dp.toPx()
          val plotHeight = (bottomY - topPad).coerceAtLeast(1f)

          // Horizontal gridlines (3 upper lines)
          for (i in 0..2) {
            val y = topPad + (plotHeight * i / 3f)
            drawLine(
              color = ReportGridLine,
              start = Offset(0f, y),
              end = Offset(size.width, y),
              strokeWidth = 1.dp.toPx(),
            )
          }

          // Vertical left axis line & bottom X-axis line
          drawLine(
            color = ReportAxisLine,
            start = Offset(0f, 4.dp.toPx()),
            end = Offset(0f, bottomY),
            strokeWidth = 1.4.dp.toPx(),
          )
          drawLine(
            color = ReportAxisLine,
            start = Offset(0f, bottomY),
            end = Offset(size.width, bottomY),
            strokeWidth = 1.4.dp.toPx(),
          )

          // Draw 3 gradient bars
          val slotWidth = size.width / 3f
          val barWidth = (slotWidth * 0.54f).coerceAtMost(64.dp.toPx())

          val labelPaint = Paint().apply {
            isAntiAlias = true
            color = android.graphics.Color.rgb(13, 37, 63)
            textAlign = Paint.Align.CENTER
            textSize = with(density) { 10.5.sp.toPx() }
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
          }

          val nonZeroMin = bars.map { it.second }.filter { it > 0L }.minOrNull() ?: 0L
          val useCompressedScale = maxVal > 0L && nonZeroMin > 0L && (maxVal.toDouble() / nonZeroMin.toDouble()) > 8.0

          bars.forEachIndexed { idx, (_, value) ->
            val fraction = when {
              value <= 0L || niceMax <= 0L -> 0f
              useCompressedScale -> {
                // Smooth monotonic curve so Daily / Monthly / Yearly stay clearly legible like the report
                val ratio = (value.toDouble() / niceMax.toDouble()).coerceIn(0.0, 1.0)
                (ratio.pow(0.42)).toFloat().coerceIn(0.07f, 0.96f)
              }
              else -> (value.toFloat() / niceMax.toFloat()).coerceIn(0.06f, 0.96f)
            }

            val barH = if (value > 0L) (plotHeight * fraction).coerceAtLeast(6.dp.toPx()) else 0f
            val centerX = slotWidth * idx + slotWidth / 2f
            val left = centerX - barWidth / 2f
            val top = bottomY - barH

            if (barH > 0f) {
              drawRoundRect(
                brush = Brush.verticalGradient(
                  colors = listOf(TrendBarTop, TrendBarBottom),
                  startY = top,
                  endY = bottomY,
                ),
                topLeft = Offset(left, top),
                size = Size(barWidth, barH),
                cornerRadius = CornerRadius(2.5.dp.toPx(), 2.5.dp.toPx()),
              )
            }

            val valueText = formatCompactInr(value, shortSuffix = true)
            drawIntoCanvas { canvas ->
              canvas.nativeCanvas.drawText(
                valueText,
                centerX,
                (top - 6.dp.toPx()).coerceAtLeast(12.dp.toPx()),
                labelPaint,
              )
            }
          }
        }
      }
    }

    // X-axis bar names
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .padding(start = 58.dp),
    ) {
      bars.forEach { (label, _) ->
        Text(
          text = label,
          modifier = Modifier.weight(1f),
          color = ReportInk,
          fontSize = 11.sp,
          fontWeight = FontWeight.Medium,
          textAlign = TextAlign.Center,
          maxLines = 1,
          overflow = TextOverflow.Ellipsis,
        )
      }
    }

    Text(
      text = "Performance Period (${report.fiscalYear})",
      modifier = Modifier
        .fillMaxWidth()
        .padding(start = 42.dp),
      color = ReportMuted,
      fontSize = 11.5.sp,
      fontWeight = FontWeight.Medium,
      textAlign = TextAlign.Center,
    )
  }
}

private fun computeNiceAxisMax(maxVal: Long): Long {
  if (maxVal <= 0L) return 300_000L
  val magnitude = 10.0.pow(kotlin.math.floor(kotlin.math.log10(maxVal.toDouble()))).toLong().coerceAtLeast(1L)
  val scaled = ceil(maxVal.toDouble() / magnitude.toDouble()).toLong()
  val niceScaled = when {
    scaled <= 3L -> 3L
    scaled <= 6L -> 6L
    scaled <= 9L -> 9L
    else -> 12L
  }
  return niceScaled * magnitude
}

@Composable
private fun OperatingExpensesBreakdownSection(
  slices: List<ExpenseSlice>,
  totalExpenses: Long,
  modifier: Modifier = Modifier,
) {
  Column(
    modifier = modifier.testTag("operating_expenses_pie_chart"),
    verticalArrangement = Arrangement.spacedBy(10.dp),
  ) {
    // Header + Travel Fleet Growth Mini-Illustration
    Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.Top,
    ) {
      Text(
        text = "Travel Operating\nExpenses Breakdown",
        color = ReportNavy,
        fontSize = 15.sp,
        fontWeight = FontWeight.ExtraBold,
        lineHeight = 20.sp,
        modifier = Modifier.weight(1f),
      )
      Spacer(modifier = Modifier.width(8.dp))
      FleetGrowthMiniIllustration(
        modifier = Modifier.size(width = 104.dp, height = 56.dp),
      )
    }

    // 3D-Styled 5-Slice Pie Chart
    Box(
      modifier = Modifier
        .fillMaxWidth()
        .padding(vertical = 2.dp),
      contentAlignment = Alignment.Center,
    ) {
      ThreeDimensionalExpensePie(
        slices = slices,
        totalExpenses = totalExpenses,
        modifier = Modifier.size(width = 178.dp, height = 166.dp),
      )
    }

    // Clean Icon-Tagged Legend Grid (all 5 categories with exact % and amount, zero overlaps)
    Column(
      modifier = Modifier.fillMaxWidth(),
      verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
      slices.chunked(2).forEach { pair ->
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
          pair.forEach { slice ->
            ExpenseLegendChip(
              slice = slice,
              modifier = Modifier.weight(1f),
            )
          }
          if (pair.size == 1) {
            Spacer(modifier = Modifier.weight(1f))
          }
        }
      }
    }
  }
}

@Composable
private fun ThreeDimensionalExpensePie(
  slices: List<ExpenseSlice>,
  totalExpenses: Long,
  modifier: Modifier = Modifier,
) {
  val density = LocalDensity.current
  Canvas(modifier = modifier) {
    val diameter = minOf(size.width, size.height - 16.dp.toPx())
    val left = (size.width - diameter) / 2f
    val top = 4.dp.toPx()
    val depthPx = 10.dp.toPx()
    val pieSize = Size(diameter, diameter * 0.92f)

    if (totalExpenses <= 0L) {
      // 3D empty-state base
      drawOval(
        color = Color(0xFFCBDCE5),
        topLeft = Offset(left, top + depthPx),
        size = pieSize,
      )
      drawOval(
        color = Color(0xFFE7F2EE),
        topLeft = Offset(left, top),
        size = pieSize,
      )
      drawOval(
        color = ReportBorder,
        topLeft = Offset(left, top),
        size = pieSize,
        style = Stroke(width = 1.5.dp.toPx()),
      )
      val emptyPaint = Paint().apply {
        isAntiAlias = true
        color = android.graphics.Color.rgb(71, 85, 105)
        textAlign = Paint.Align.CENTER
        textSize = with(density) { 11.sp.toPx() }
        typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
      }
      drawIntoCanvas { canvas ->
        canvas.nativeCanvas.drawText(
          "No Expenses",
          left + pieSize.width / 2f,
          top + pieSize.height / 2f - 2.dp.toPx(),
          emptyPaint,
        )
        canvas.nativeCanvas.drawText(
          "Recorded Yet",
          left + pieSize.width / 2f,
          top + pieSize.height / 2f + 13.dp.toPx(),
          emptyPaint,
        )
      }
      return@Canvas
    }

    val activeSlices = slices.filter { it.amount > 0L }
    val sweeps = activeSlices.map { (it.amount.toFloat() / totalExpenses.toFloat()) * 360f }

    // 1. Soft drop shadow beneath 3D pie
    drawOval(
      color = Color(0x220D253F),
      topLeft = Offset(left + 2.dp.toPx(), top + depthPx + 4.dp.toPx()),
      size = pieSize,
    )

    // 2. Extruded 3D cylindrical rim (layered vertical steps for smooth side wall)
    val steps = 8
    for (step in steps downTo 1) {
      val yOffset = top + (depthPx * step / steps)
      var startAngle = -90f
      activeSlices.forEachIndexed { idx, slice ->
        val sweep = sweeps[idx]
        drawArc(
          color = slice.sideColor,
          startAngle = startAngle,
          sweepAngle = sweep,
          useCenter = true,
          topLeft = Offset(left, yOffset),
          size = pieSize,
        )
        startAngle += sweep
      }
    }

    // 3. Top face slices
    var startAngle = -90f
    val center = Offset(left + pieSize.width / 2f, top + pieSize.height / 2f)
    val rx = pieSize.width / 2f
    val ry = pieSize.height / 2f

    activeSlices.forEachIndexed { idx, slice ->
      val sweep = sweeps[idx]
      drawArc(
        color = slice.topColor,
        startAngle = startAngle,
        sweepAngle = sweep,
        useCenter = true,
        topLeft = Offset(left, top),
        size = pieSize,
      )
      startAngle += sweep
    }

    // 4. Subtle glossy highlight across upper hemisphere
    drawOval(
      brush = Brush.verticalGradient(
        colors = listOf(Color.White.copy(alpha = 0.22f), Color.Transparent),
        startY = top,
        endY = top + pieSize.height * 0.55f,
      ),
      topLeft = Offset(left, top),
      size = pieSize,
    )

    // 5. Crisp dark slice outlines & outer border matching infographic look
    drawOval(
      color = Color(0xFF17314A),
      topLeft = Offset(left, top),
      size = pieSize,
      style = Stroke(width = 1.2.dp.toPx()),
    )
    if (activeSlices.size > 1) {
      var borderAngle = -90f
      sweeps.forEach { sweep ->
        val rad = borderAngle * PI / 180.0
        drawLine(
          color = Color(0xFF17314A),
          start = center,
          end = Offset(
            center.x + (rx * cos(rad)).toFloat(),
            center.y + (ry * sin(rad)).toFloat(),
          ),
          strokeWidth = 1.1.dp.toPx(),
        )
        borderAngle += sweep
      }
    }

    // 6. Bold white percentage labels inside slices
    val pctPaint = Paint().apply {
      isAntiAlias = true
      color = android.graphics.Color.WHITE
      textAlign = Paint.Align.CENTER
      textSize = with(density) { 12.sp.toPx() }
      typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
      setShadowLayer(2f, 0f, 1f, android.graphics.Color.argb(120, 0, 0, 0))
    }

    var labelAngle = -90f
    activeSlices.forEachIndexed { idx, slice ->
      val sweep = sweeps[idx]
      if (sweep >= 24f && slice.percent > 0) {
        val midRad = (labelAngle + sweep / 2f) * PI / 180.0
        val distFactor = if (sweep >= 95f) 0.54f else 0.62f
        val tx = center.x + (rx * distFactor * cos(midRad)).toFloat()
        val ty = center.y + (ry * distFactor * sin(midRad)).toFloat() + 4.dp.toPx()
        drawIntoCanvas { canvas ->
          canvas.nativeCanvas.drawText("${slice.percent}%", tx, ty, pctPaint)
        }
      }
      labelAngle += sweep
    }
  }
}

@Composable
private fun ExpenseLegendChip(
  slice: ExpenseSlice,
  modifier: Modifier = Modifier,
) {
  Row(
    modifier = modifier
      .clip(RoundedCornerShape(10.dp))
      .background(Color.White.copy(alpha = 0.85f))
      .border(1.dp, ReportBorder.copy(alpha = 0.7f), RoundedCornerShape(10.dp))
      .padding(horizontal = 8.dp, vertical = 6.dp),
    verticalAlignment = Alignment.CenterVertically,
    horizontalArrangement = Arrangement.spacedBy(6.dp),
  ) {
    Box(
      modifier = Modifier
        .size(22.dp)
        .clip(CircleShape)
        .background(slice.topColor.copy(alpha = 0.16f)),
      contentAlignment = Alignment.Center,
    ) {
      Icon(
        imageVector = slice.icon,
        contentDescription = slice.label,
        tint = slice.topColor,
        modifier = Modifier.size(13.dp),
      )
    }
    Column(modifier = Modifier.weight(1f)) {
      Text(
        text = slice.label,
        color = ReportNavy,
        fontSize = 10.sp,
        fontWeight = FontWeight.Bold,
        maxLines = 1,
        overflow = TextOverflow.Ellipsis,
        lineHeight = 12.sp,
      )
      Row(
        horizontalArrangement = Arrangement.spacedBy(4.dp),
        verticalAlignment = Alignment.CenterVertically,
      ) {
        Text(
          text = "${slice.percent}%",
          color = slice.topColor,
          fontSize = 10.5.sp,
          fontWeight = FontWeight.ExtraBold,
        )
        Text(
          text = "• ${formatCompactInr(slice.amount, shortSuffix = true)}",
          color = ReportMuted,
          fontSize = 9.5.sp,
          fontWeight = FontWeight.Medium,
          maxLines = 1,
          overflow = TextOverflow.Ellipsis,
        )
      }
    }
  }
}

@Composable
private fun FleetGrowthMiniIllustration(modifier: Modifier = Modifier) {
  val density = LocalDensity.current
  Canvas(modifier = modifier) {
    val w = size.width
    val h = size.height

    // Rising translucent mint bars in background
    val barColors = listOf(Color(0xFFA7DEC5), Color(0xFF66C69B), Color(0xFF2FA877))
    val barHeights = listOf(h * 0.34f, h * 0.52f, h * 0.72f)
    val barW = w * 0.11f
    val startX = w * 0.42f
    barHeights.forEachIndexed { i, bh ->
      drawRoundRect(
        color = barColors[i].copy(alpha = 0.72f),
        topLeft = Offset(startX + i * (barW + 4.dp.toPx()), h * 0.85f - bh),
        size = Size(barW, bh),
        cornerRadius = CornerRadius(2.dp.toPx(), 2.dp.toPx()),
      )
    }

    // Upward green trend arrow
    val arrowPath = Path().apply {
      moveTo(w * 0.24f, h * 0.72f)
      lineTo(w * 0.54f, h * 0.44f)
      lineTo(w * 0.68f, h * 0.52f)
      lineTo(w * 0.90f, h * 0.14f)
    }
    drawPath(
      path = arrowPath,
      color = Color(0xFF1A9D65),
      style = Stroke(width = 2.6.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round),
    )
    // Arrow head
    val tip = Offset(w * 0.92f, h * 0.12f)
    val headPath = Path().apply {
      moveTo(tip.x, tip.y)
      lineTo(tip.x - 8.dp.toPx(), tip.y + 1.5.dp.toPx())
      lineTo(tip.x - 2.dp.toPx(), tip.y + 8.dp.toPx())
      close()
    }
    drawPath(headPath, color = Color(0xFF1A9D65))

    // Golden Rupee coin badge
    val coinCenter = Offset(w * 0.60f, h * 0.22f)
    val coinR = 8.5.dp.toPx()
    drawCircle(color = Color(0xFFF3B229), radius = coinR, center = coinCenter)
    drawCircle(
      color = Color(0xFFD18D0F),
      radius = coinR,
      center = coinCenter,
      style = Stroke(width = 1.dp.toPx()),
    )
    val rupeePaint = Paint().apply {
      isAntiAlias = true
      color = android.graphics.Color.WHITE
      textAlign = Paint.Align.CENTER
      textSize = with(density) { 9.5.sp.toPx() }
      typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
    }
    drawIntoCanvas { canvas ->
      canvas.nativeCanvas.drawText("₹", coinCenter.x, coinCenter.y + 3.5.dp.toPx(), rupeePaint)
    }

    // Yellow cab silhouette (left-front)
    val cabBaseY = h * 0.88f
    drawRoundRect(
      color = Color(0xFFF6C637),
      topLeft = Offset(w * 0.04f, cabBaseY - 12.dp.toPx()),
      size = Size(w * 0.36f, 10.dp.toPx()),
      cornerRadius = CornerRadius(3.dp.toPx(), 3.dp.toPx()),
    )
    drawRoundRect(
      color = Color(0xFFE0B028),
      topLeft = Offset(w * 0.11f, cabBaseY - 18.dp.toPx()),
      size = Size(w * 0.20f, 8.dp.toPx()),
      cornerRadius = CornerRadius(3.dp.toPx(), 3.dp.toPx()),
    )
    drawCircle(color = ReportNavy, radius = 3.2.dp.toPx(), center = Offset(w * 0.13f, cabBaseY - 2.dp.toPx()))
    drawCircle(color = ReportNavy, radius = 3.2.dp.toPx(), center = Offset(w * 0.31f, cabBaseY - 2.dp.toPx()))

    // Silver-blue tourist bus silhouette (right-front)
    drawRoundRect(
      color = Color(0xFFCFDDE8),
      topLeft = Offset(w * 0.46f, cabBaseY - 18.dp.toPx()),
      size = Size(w * 0.48f, 16.dp.toPx()),
      cornerRadius = CornerRadius(3.dp.toPx(), 3.dp.toPx()),
    )
    drawRoundRect(
      color = Color(0xFF476985),
      topLeft = Offset(w * 0.50f, cabBaseY - 15.dp.toPx()),
      size = Size(w * 0.40f, 6.dp.toPx()),
      cornerRadius = CornerRadius(1.5.dp.toPx(), 1.5.dp.toPx()),
    )
    drawCircle(color = ReportNavy, radius = 3.2.dp.toPx(), center = Offset(w * 0.57f, cabBaseY - 2.dp.toPx()))
    drawCircle(color = ReportNavy, radius = 3.2.dp.toPx(), center = Offset(w * 0.84f, cabBaseY - 2.dp.toPx()))
  }
}

@Composable
private fun KeyTravelIndicatorsSection(
  report: RevenuePerformanceSnapshot,
  threeColumns: Boolean,
) {
  Column(
    modifier = Modifier.fillMaxWidth(),
    verticalArrangement = Arrangement.spacedBy(10.dp),
  ) {
    Text(
      text = "Key Travel Indicators",
      color = ReportNavy,
      fontSize = 15.5.sp,
      fontWeight = FontWeight.ExtraBold,
    )

    if (threeColumns) {
      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(12.dp),
      ) {
        TravelIndicatorCard(
          title = "DAILY AVG\nBOOKINGS & REVENUE",
          revenueLabel = "Daily Revenue",
          metrics = report.daily,
          badgeColor = DailyGreenBadge,
          badgeIcon = Icons.Default.ArrowUpward,
          trailingIcon = Icons.Default.DirectionsCar,
          testTag = "indicator_card_daily",
          modifier = Modifier.weight(1f),
        )
        TravelIndicatorCard(
          title = "MONTHLY AVG\nBOOKINGS & REVENUE",
          revenueLabel = "Monthly Revenue",
          metrics = report.monthly,
          badgeColor = MonthlyBlueBadge,
          badgeIcon = Icons.Default.BarChart,
          trailingIcon = Icons.Default.ConfirmationNumber,
          testTag = "indicator_card_monthly",
          modifier = Modifier.weight(1f),
        )
        TravelIndicatorCard(
          title = "YEARLY TOTAL\nBOOKINGS & REVENUE",
          revenueLabel = "Yearly Revenue",
          metrics = report.yearly,
          badgeColor = YearlyAmberBadge,
          badgeIcon = Icons.Default.CalendarMonth,
          trailingIcon = Icons.Default.WorkspacePremium,
          testTag = "indicator_card_yearly",
          modifier = Modifier.weight(1f),
        )
      }
    } else {
      Column(
        modifier = Modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(10.dp),
      ) {
        TravelIndicatorCard(
          title = "DAILY AVG\nBOOKINGS & REVENUE",
          revenueLabel = "Daily Revenue",
          metrics = report.daily,
          badgeColor = DailyGreenBadge,
          badgeIcon = Icons.Default.ArrowUpward,
          trailingIcon = Icons.Default.DirectionsCar,
          testTag = "indicator_card_daily",
          modifier = Modifier.fillMaxWidth(),
        )
        TravelIndicatorCard(
          title = "MONTHLY AVG\nBOOKINGS & REVENUE",
          revenueLabel = "Monthly Revenue",
          metrics = report.monthly,
          badgeColor = MonthlyBlueBadge,
          badgeIcon = Icons.Default.BarChart,
          trailingIcon = Icons.Default.ConfirmationNumber,
          testTag = "indicator_card_monthly",
          modifier = Modifier.fillMaxWidth(),
        )
        TravelIndicatorCard(
          title = "YEARLY TOTAL\nBOOKINGS & REVENUE",
          revenueLabel = "Yearly Revenue",
          metrics = report.yearly,
          badgeColor = YearlyAmberBadge,
          badgeIcon = Icons.Default.CalendarMonth,
          trailingIcon = Icons.Default.WorkspacePremium,
          testTag = "indicator_card_yearly",
          modifier = Modifier.fillMaxWidth(),
        )
      }
    }
  }
}

@Composable
private fun TravelIndicatorCard(
  title: String,
  revenueLabel: String,
  metrics: PeriodMetrics,
  badgeColor: Color,
  badgeIcon: ImageVector,
  trailingIcon: ImageVector,
  testTag: String,
  modifier: Modifier = Modifier,
) {
  Card(
    modifier = modifier.testTag(testTag),
    shape = RoundedCornerShape(16.dp),
    colors = CardDefaults.cardColors(containerColor = Color.White),
    elevation = CardDefaults.cardElevation(defaultElevation = 2.dp),
    border = BorderStroke(1.dp, Color(0xFFE1ECE7)),
  ) {
    Column(
      modifier = Modifier
        .fillMaxWidth()
        .padding(horizontal = 14.dp, vertical = 12.dp),
      verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
      // Top row: Left colored icon badge + Uppercase title + Right tinted icon
      Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp),
      ) {
        Box(
          modifier = Modifier
            .size(34.dp)
            .clip(CircleShape)
            .background(badgeColor),
          contentAlignment = Alignment.Center,
        ) {
          Icon(
            imageVector = badgeIcon,
            contentDescription = title.replace("\n", " "),
            tint = Color.White,
            modifier = Modifier.size(19.dp),
          )
        }

        Text(
          text = title,
          modifier = Modifier.weight(1f),
          color = ReportNavy,
          fontSize = 11.sp,
          fontWeight = FontWeight.ExtraBold,
          lineHeight = 14.sp,
          letterSpacing = 0.2.sp,
        )

        Box(
          modifier = Modifier
            .size(30.dp)
            .clip(RoundedCornerShape(8.dp))
            .background(badgeColor.copy(alpha = 0.12f)),
          contentAlignment = Alignment.Center,
        ) {
          Icon(
            imageVector = trailingIcon,
            contentDescription = null,
            tint = badgeColor,
            modifier = Modifier.size(18.dp),
          )
        }
      }

      // Hero Metric: "{Trips} Trips | {Compact Revenue}"
      Text(
        text = "${formatIndianNumber(metrics.bookingsCount)} Trips | ${formatCompactInr(metrics.revenue, shortSuffix = true)}",
        color = ReportNavy,
        fontSize = 17.sp,
        fontWeight = FontWeight.ExtraBold,
        maxLines = 1,
        overflow = TextOverflow.Ellipsis,
      )

      // Bulleted Detail Lines with independent category split
      Column(verticalArrangement = Arrangement.spacedBy(3.dp)) {
        IndicatorBulletLine(
          label = revenueLabel,
          value = formatCompactInr(metrics.revenue),
        )
        IndicatorBulletLine(
          label = "Grand Total Expenses",
          value = formatCompactInr(metrics.expenses),
        )
        if (metrics.expenses > 0L) {
          Text(
            text = "Trip: ${formatCompactInr(metrics.tripExpenses, true)} • EMI: ${formatCompactInr(metrics.emiExpenses, true)} • Other Pay: ${formatCompactInr(metrics.otherPayments, true)} • Oper: ${formatCompactInr(metrics.operationalExpenses, true)}",
            color = ReportMuted,
            fontSize = 10.sp,
            fontWeight = FontWeight.Medium,
            lineHeight = 13.sp,
          )
        }
        IndicatorBulletLine(
          label = "Net Profit",
          value = "${formatCompactInr(metrics.netProfit)} (${formatOneDecimal(metrics.marginPercent)}% Margin)",
        )
      }
    }
  }
}

@Composable
private fun CategoryWisePerformanceBreakdownCard(
  summary: CategoryFinancialSummary,
  fiscalYear: Int,
) {
  Card(
    modifier = Modifier
      .fillMaxWidth()
      .testTag("category_wise_performance_breakdown"),
    shape = RoundedCornerShape(16.dp),
    colors = CardDefaults.cardColors(containerColor = Color.White),
    elevation = CardDefaults.cardElevation(defaultElevation = 2.dp),
    border = BorderStroke(1.dp, Color(0xFFD5E5DE)),
  ) {
    Column(
      modifier = Modifier
        .fillMaxWidth()
        .padding(14.dp),
      verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically,
      ) {
        Text(
          text = "Category-Wise Financial Breakdown ($fiscalYear)",
          color = ReportNavy,
          fontSize = 14.5.sp,
          fontWeight = FontWeight.ExtraBold,
        )
        Surface(
          color = Color(0xFFE7F7F0),
          shape = RoundedCornerShape(8.dp),
        ) {
          Text(
            text = "NO DUPLICATES",
            color = TrendLegendGreen,
            fontSize = 9.5.sp,
            fontWeight = FontWeight.ExtraBold,
            modifier = Modifier.padding(horizontal = 7.dp, vertical = 3.dp),
          )
        }
      }

      HorizontalDivider(color = ReportDivider)

      // 1. Total Trip Revenue
      PerformanceBreakdownRow(
        label = "Total Trip Revenue (${summary.validBookingsCount} Trips)",
        value = formatInr(summary.totalTripRevenue),
        accent = TrendLegendGreen,
        isBold = true,
      )

      HorizontalDivider(color = ReportDivider.copy(alpha = 0.6f))

      // SECTION A: TRIP EXPENSES (Strictly Trip Expenses form fields only)
      PerformanceBreakdownRow(
        label = "A. Total Trip Expenses",
        value = formatInr(summary.totalTripExpenses),
        accent = SliceFuelRed,
        isBold = true,
      )
      Column(
        modifier = Modifier
          .fillMaxWidth()
          .clip(RoundedCornerShape(10.dp))
          .background(Color(0xFFFFF7F5))
          .border(1.dp, SliceFuelRed.copy(alpha = 0.18f), RoundedCornerShape(10.dp))
          .padding(horizontal = 10.dp, vertical = 7.dp),
        verticalArrangement = Arrangement.spacedBy(3.dp),
      ) {
        PerformanceSubRow("Toll Gate Charges", formatInr(summary.tripExpenses.tollGate))
        PerformanceSubRow("Driver Bata", formatInr(summary.tripExpenses.driverBata))
        PerformanceSubRow("Parking Charges", formatInr(summary.tripExpenses.parking))
        PerformanceSubRow("Fuel / Diesel", formatInr(summary.tripExpenses.fuel))
        PerformanceSubRow("Other Trip-Related Expenses", formatInr(summary.tripExpenses.otherTrip))
      }

      HorizontalDivider(color = ReportDivider.copy(alpha = 0.6f))

      // SECTION B: OTHER EXPENSES (EMI + Other Payments + Operational Expenses)
      Text(
        text = "B. OTHER EXPENSES (SEPARATE FROM TRIP EXPENSES)",
        color = ReportMuted,
        fontSize = 10.5.sp,
        fontWeight = FontWeight.ExtraBold,
        letterSpacing = 0.3.sp,
      )

      // B1. Total EMI Expenses
      PerformanceBreakdownRow(
        label = "Total EMI Expenses (${summary.emiCount} Entries)",
        value = formatInr(summary.emiExpenses),
        accent = SliceDriverBlue,
        isBold = true,
      )

      // B2. Total Other Payments
      PerformanceBreakdownRow(
        label = "Total Other Payments (${summary.otherPaymentsCount} Entries)",
        value = formatInr(summary.otherPaymentsTotal),
        accent = SlicePermitsGreen,
        isBold = true,
      )
      if (summary.otherPaymentCategoryBreakdown.isNotEmpty()) {
        Column(
          modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(10.dp))
            .background(Color(0xFFF0FDF4))
            .border(1.dp, SlicePermitsGreen.copy(alpha = 0.18f), RoundedCornerShape(10.dp))
            .padding(horizontal = 10.dp, vertical = 7.dp),
          verticalArrangement = Arrangement.spacedBy(3.dp),
        ) {
          summary.otherPaymentCategoryBreakdown.forEach { item ->
            PerformanceSubRow("${item.category} (${item.count})", formatInr(item.amount))
          }
        }
      }

      // B3. Total Operational Expenses (Vehicle, Maintenance, Office/Business, Other Operational)
      PerformanceBreakdownRow(
        label = "Total Operational Expenses (${summary.operationalExpensesCount} Entries)",
        value = formatInr(summary.operationalExpensesTotal),
        accent = SliceOfficeAmberDark,
        isBold = true,
      )
      Column(
        modifier = Modifier
          .fillMaxWidth()
          .clip(RoundedCornerShape(10.dp))
          .background(Color(0xFFFFFBEB))
          .border(1.dp, SliceOfficeAmber.copy(alpha = 0.28f), RoundedCornerShape(10.dp))
          .padding(horizontal = 10.dp, vertical = 7.dp),
        verticalArrangement = Arrangement.spacedBy(3.dp),
      ) {
        PerformanceSubRow("Vehicle Expenses (${summary.vehicleExpensesCount})", formatInr(summary.vehicleExpenses))
        PerformanceSubRow("Maintenance Expenses (${summary.maintenanceTotalCount})", formatInr(summary.maintenanceExpensesTotal))
        PerformanceSubRow("Office / Business Expenses (${summary.officeBusinessCount})", formatInr(summary.officeBusinessExpenses))
        PerformanceSubRow("Other Operational Expenses (${summary.otherOperationalCount})", formatInr(summary.otherOperationalExpenses))
      }

      // B. Total Other Expenses
      PerformanceBreakdownRow(
        label = "Total Other Expenses (EMI + Other Payments + Operational)",
        value = formatInr(summary.totalOtherExpenses),
        accent = ReportNavy,
        isBold = true,
      )

      HorizontalDivider(color = ReportDivider)

      // Grand Total Expenses
      PerformanceBreakdownRow(
        label = "Grand Total Expenses (Trip Expenses + Other Expenses)",
        value = formatInr(summary.grandTotalExpenses),
        accent = SliceFuelRedDark,
        isBold = true,
      )

      if (summary.totalGstCollected > 0L) {
        PerformanceBreakdownRow(
          label = "Less: GST Collected",
          value = formatInr(summary.totalGstCollected),
          accent = ReportMuted,
          isBold = false,
        )
      }

      // Net Profit
      Surface(
        color = if (summary.netProfit >= 0L) Color(0xFFE7F7F0) else Color(0xFFFEF2F2),
        shape = RoundedCornerShape(10.dp),
        border = BorderStroke(
          1.dp,
          if (summary.netProfit >= 0L) TrendLegendGreen.copy(alpha = 0.35f) else SliceFuelRed.copy(alpha = 0.35f)
        ),
        modifier = Modifier.fillMaxWidth(),
      ) {
        Row(
          modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 12.dp, vertical = 10.dp),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically,
        ) {
          Column(modifier = Modifier.weight(1f)) {
            Text(
              text = "Net Profit",
              color = ReportNavy,
              fontSize = 13.5.sp,
              fontWeight = FontWeight.ExtraBold,
            )
            Text(
              text = "${formatOneDecimal(summary.netMarginPercent)}% Margin",
              color = ReportMuted,
              fontSize = 10.5.sp,
              fontWeight = FontWeight.SemiBold,
            )
          }
          Text(
            text = formatInr(summary.netProfit),
            color = if (summary.netProfit >= 0L) TrendLegendGreen else SliceFuelRed,
            fontSize = 16.sp,
            fontWeight = FontWeight.ExtraBold,
          )
        }
      }
    }
  }
}

@Composable
private fun PerformanceBreakdownRow(
  label: String,
  value: String,
  accent: Color,
  isBold: Boolean,
) {
  Row(
    modifier = Modifier.fillMaxWidth(),
    horizontalArrangement = Arrangement.SpaceBetween,
    verticalAlignment = Alignment.CenterVertically,
  ) {
    Text(
      text = label,
      color = ReportNavy,
      fontSize = if (isBold) 12.5.sp else 12.sp,
      fontWeight = if (isBold) FontWeight.Bold else FontWeight.Medium,
      modifier = Modifier.weight(1f),
    )
    Spacer(modifier = Modifier.width(8.dp))
    Text(
      text = value,
      color = accent,
      fontSize = if (isBold) 13.5.sp else 12.5.sp,
      fontWeight = if (isBold) FontWeight.ExtraBold else FontWeight.SemiBold,
    )
  }
}

@Composable
private fun PerformanceSubRow(
  label: String,
  value: String,
) {
  Row(
    modifier = Modifier.fillMaxWidth(),
    horizontalArrangement = Arrangement.SpaceBetween,
    verticalAlignment = Alignment.CenterVertically,
  ) {
    Text(
      text = "• $label",
      color = ReportMuted,
      fontSize = 11.5.sp,
      fontWeight = FontWeight.Medium,
    )
    Text(
      text = value,
      color = ReportInk,
      fontSize = 11.5.sp,
      fontWeight = FontWeight.Bold,
    )
  }
}

@Composable
private fun IndicatorBulletLine(
  label: String,
  value: String,
) {
  Text(
    text = buildAnnotatedString {
      withStyle(SpanStyle(color = ReportNavy, fontWeight = FontWeight.Bold)) {
        append("• ")
      }
      withStyle(SpanStyle(color = ReportMuted, fontWeight = FontWeight.Medium)) {
        append("$label: ")
      }
      withStyle(SpanStyle(color = ReportInk, fontWeight = FontWeight.SemiBold)) {
        append(value)
      }
    },
    fontSize = 12.sp,
    lineHeight = 16.sp,
    maxLines = 1,
    overflow = TextOverflow.Ellipsis,
  )
}

@Composable
private fun BookingGrowthRateSection(
  report: RevenuePerformanceSnapshot,
  isWide: Boolean,
) {
  Column(
    modifier = Modifier
      .fillMaxWidth()
      .testTag("booking_growth_rate_chart"),
    verticalArrangement = Arrangement.spacedBy(10.dp),
  ) {
    Text(
      text = "Booking Growth Rate (%)",
      color = ReportNavy,
      fontSize = 15.5.sp,
      fontWeight = FontWeight.ExtraBold,
    )

    if (isWide) {
      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(16.dp),
        verticalAlignment = Alignment.CenterVertically,
      ) {
        BookingGrowthBarChart(
          report = report,
          modifier = Modifier.weight(1.45f),
        )
        TotalAnnualBookingsCard(
          yearlyBookings = report.yearly.bookingsCount,
          yoyGrowth = report.yearly.growthPercent,
          modifier = Modifier.weight(1f),
        )
      }
    } else {
      Column(
        modifier = Modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(12.dp),
      ) {
        BookingGrowthBarChart(
          report = report,
          modifier = Modifier.fillMaxWidth(),
        )
        TotalAnnualBookingsCard(
          yearlyBookings = report.yearly.bookingsCount,
          yoyGrowth = report.yearly.growthPercent,
          modifier = Modifier.fillMaxWidth(),
        )
      }
    }
  }
}

@Composable
private fun BookingGrowthBarChart(
  report: RevenuePerformanceSnapshot,
  modifier: Modifier = Modifier,
) {
  val items = remember(report) {
    listOf(
      Triple("Daily", report.daily.growthPercent, Pair(report.daily.bookingsCount, GrowthDailyBar)),
      Triple("Monthly", report.monthly.growthPercent, Pair(report.monthly.bookingsCount, GrowthMonthlyBar)),
      Triple("Yearly", report.yearly.growthPercent, Pair(report.yearly.bookingsCount, GrowthYearlyBar)),
    )
  }

  val maxPositiveGrowth = items.maxOfOrNull { it.second.coerceAtLeast(0.0) } ?: 0.0
  val axisMaxPct = remember(maxPositiveGrowth) {
    when {
      maxPositiveGrowth <= 30.0 -> 30
      maxPositiveGrowth <= 60.0 -> 60
      maxPositiveGrowth <= 90.0 -> 90
      else -> (ceil(maxPositiveGrowth / 30.0).toInt() * 30).coerceAtLeast(30)
    }
  }
  val yTicks = remember(axisMaxPct) {
    listOf(axisMaxPct, (axisMaxPct * 2) / 3, axisMaxPct / 3, 0)
  }

  Column(modifier = modifier) {
    val chartHeight = 148.dp
    Row(
      modifier = Modifier.fillMaxWidth(),
      verticalAlignment = Alignment.Bottom,
    ) {
      // Y-Axis percentage ticks
      Column(
        modifier = Modifier
          .width(42.dp)
          .height(chartHeight),
        verticalArrangement = Arrangement.SpaceBetween,
        horizontalAlignment = Alignment.End,
      ) {
        yTicks.forEach { pct ->
          Text(
            text = "$pct%",
            color = ReportInk,
            fontSize = 10.5.sp,
            fontWeight = FontWeight.Medium,
            modifier = Modifier.padding(end = 6.dp),
          )
        }
      }

      // Bars Canvas
      Box(
        modifier = Modifier
          .weight(1f)
          .height(chartHeight),
      ) {
        val density = LocalDensity.current
        Canvas(modifier = Modifier.fillMaxSize()) {
          val topPad = 20.dp.toPx()
          val bottomY = size.height - 2.dp.toPx()
          val plotHeight = (bottomY - topPad).coerceAtLeast(1f)

          for (i in 0..2) {
            val y = topPad + (plotHeight * i / 3f)
            drawLine(
              color = ReportGridLine,
              start = Offset(0f, y),
              end = Offset(size.width, y),
              strokeWidth = 1.dp.toPx(),
            )
          }

          drawLine(
            color = ReportAxisLine,
            start = Offset(0f, 4.dp.toPx()),
            end = Offset(0f, bottomY),
            strokeWidth = 1.4.dp.toPx(),
          )
          drawLine(
            color = ReportAxisLine,
            start = Offset(0f, bottomY),
            end = Offset(size.width, bottomY),
            strokeWidth = 1.4.dp.toPx(),
          )

          val slotWidth = size.width / 3f
          val barWidth = (slotWidth * 0.66f).coerceAtMost(86.dp.toPx())

          val pctPaint = Paint().apply {
            isAntiAlias = true
            color = android.graphics.Color.rgb(13, 37, 63)
            textAlign = Paint.Align.CENTER
            textSize = with(density) { 11.5.sp.toPx() }
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
          }
          val tripPaintDark = Paint().apply {
            isAntiAlias = true
            color = android.graphics.Color.rgb(13, 37, 63)
            textAlign = Paint.Align.CENTER
            textSize = with(density) { 9.5.sp.toPx() }
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
          }
          val tripPaintLight = Paint().apply {
            isAntiAlias = true
            color = android.graphics.Color.WHITE
            textAlign = Paint.Align.CENTER
            textSize = with(density) { 9.5.sp.toPx() }
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
          }

          items.forEachIndexed { idx, (_, growthPct, tripAndColor) ->
            val (tripsCount, barColor) = tripAndColor
            val clamped = growthPct.coerceIn(0.0, axisMaxPct.toDouble())
            val rawBarH = (plotHeight * (clamped / axisMaxPct.toDouble())).toFloat()
            val barH = when {
              clamped > 0.0 -> rawBarH.coerceAtLeast(18.dp.toPx())
              tripsCount > 0 -> 16.dp.toPx()
              else -> 4.dp.toPx()
            }

            val centerX = slotWidth * idx + slotWidth / 2f
            val left = centerX - barWidth / 2f
            val top = bottomY - barH

            drawRoundRect(
              color = barColor,
              topLeft = Offset(left, top),
              size = Size(barWidth, barH),
              cornerRadius = CornerRadius(2.dp.toPx(), 2.dp.toPx()),
            )

            val pctLabel = "${formatOneDecimal(growthPct)}%"
            val tripsLabel = "${formatIndianNumber(tripsCount)} Trips"

            drawIntoCanvas { canvas ->
              // Percentage label directly above bar
              canvas.nativeCanvas.drawText(
                pctLabel,
                centerX,
                (top - 6.dp.toPx()).coerceAtLeast(12.dp.toPx()),
                pctPaint,
              )

              // Trip count centered near bottom of bar (matches reference image)
              if (barH >= 16.dp.toPx()) {
                val useDarkText = idx == 0
                canvas.nativeCanvas.drawText(
                  tripsLabel,
                  centerX,
                  bottomY - 5.dp.toPx(),
                  if (useDarkText) tripPaintDark else tripPaintLight,
                )
              }
            }
          }
        }
      }
    }

    // X-Axis Labels ("Daily", "Monthly", "Yearly")
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .padding(start = 42.dp, top = 5.dp),
    ) {
      items.forEach { (label, _, _) ->
        Text(
          text = label,
          modifier = Modifier.weight(1f),
          color = ReportInk,
          fontSize = 11.5.sp,
          fontWeight = FontWeight.Medium,
          textAlign = TextAlign.Center,
        )
      }
    }
  }
}

@Composable
private fun TotalAnnualBookingsCard(
  yearlyBookings: Int,
  yoyGrowth: Double,
  modifier: Modifier = Modifier,
) {
  val sign = if (yoyGrowth >= 0.0) "+" else ""
  val formattedGrowth = if (yoyGrowth % 1.0 == 0.0) {
    "${yoyGrowth.roundToInt()}%"
  } else {
    "${formatOneDecimal(yoyGrowth)}%"
  }

  Card(
    modifier = modifier.testTag("total_annual_bookings_card"),
    shape = RoundedCornerShape(14.dp),
    colors = CardDefaults.cardColors(containerColor = Color.White),
    elevation = CardDefaults.cardElevation(defaultElevation = 2.dp),
    border = BorderStroke(1.dp, Color(0xFFDCE7E2)),
  ) {
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .padding(horizontal = 16.dp, vertical = 14.dp),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
      Column(
        modifier = Modifier.weight(1f),
        verticalArrangement = Arrangement.spacedBy(3.dp),
      ) {
        Text(
          text = "Total Annual Bookings:",
          color = ReportNavy,
          fontSize = 13.sp,
          fontWeight = FontWeight.ExtraBold,
        )
        Text(
          text = "${formatIndianNumber(yearlyBookings)} Trips • $sign$formattedGrowth YoY Growth",
          color = ReportInk,
          fontSize = 13.5.sp,
          fontWeight = FontWeight.SemiBold,
        )
      }
      Box(
        modifier = Modifier
          .size(34.dp)
          .clip(CircleShape)
          .background(GrowthMonthlyBar.copy(alpha = 0.14f)),
        contentAlignment = Alignment.Center,
      ) {
        Icon(
          imageVector = Icons.Default.TrendingUp,
          contentDescription = "Annual booking growth",
          tint = GrowthYearlyBar,
          modifier = Modifier.size(18.dp),
        )
      }
    }
  }
}
