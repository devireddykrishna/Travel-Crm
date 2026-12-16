package com.example.ui.components

import android.content.Intent
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.AlarmOn
import androidx.compose.material.icons.filled.Badge
import androidx.compose.material.icons.filled.BarChart
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.CameraAlt
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.DirectionsCar
import androidx.compose.material.icons.filled.Download
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Logout
import androidx.compose.material.icons.filled.NotificationsActive
import androidx.compose.material.icons.filled.NotificationsOff
import androidx.compose.material.icons.filled.Payments
import androidx.compose.material.icons.filled.Percent
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.PictureAsPdf
import androidx.compose.material.icons.filled.ReceiptLong
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.UploadFile
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.auth.SubscriptionStatus
import com.example.notifications.BookingReminderManager
import com.example.notifications.LeadAlarmManager
import com.example.data.Booking
import com.example.data.CrmSection
import com.example.data.Customer
import com.example.data.Driver
import com.example.data.ExpenseBucket
import com.example.data.Lead
import com.example.data.MainExpenseGroup
import com.example.data.OperationalSubCategory
import com.example.data.PaymentRecord
import com.example.data.Vehicle
import com.example.data.bookingMatchesCustomer
import com.example.data.calculatedTripExpenses
import com.example.data.computeCategoryFinancialSummary
import com.example.data.findMatchingCustomer
import com.example.data.formatToDdMmYyyy
import com.example.data.hasIndividualExpenseBreakdown
import kotlinx.coroutines.launch
import com.example.ui.formatInr
import com.example.ui.theme.CardBorder
import com.example.ui.theme.CardSurface
import com.example.ui.theme.KpiAmberBg
import com.example.ui.theme.KpiAmberIcon
import com.example.ui.theme.KpiBlueBg
import com.example.ui.theme.KpiBlueIcon
import com.example.ui.theme.KpiGreenBg
import com.example.ui.theme.KpiGreenIcon
import com.example.ui.theme.KpiOrangeBg
import com.example.ui.theme.KpiOrangeIcon
import com.example.ui.theme.KpiPurpleBg
import com.example.ui.theme.KpiPurpleIcon
import com.example.ui.theme.KpiRedBg
import com.example.ui.theme.KpiRedIcon
import com.example.ui.theme.KpiTealBg
import com.example.ui.theme.KpiTealIcon
import com.example.ui.theme.NewBookingGreen
import com.example.ui.theme.SidebarActiveBlue
import com.example.ui.theme.TextPrimaryDark
import com.example.ui.theme.TextSecondarySlate

@Composable
fun CrmModuleSectionHeader(
  title: String,
  subtitle: String,
  actionLabel: String? = null,
  onActionClick: (() -> Unit)? = null,
  onBackToDashboard: () -> Unit,
) {
  Row(
    modifier = Modifier
      .fillMaxWidth()
      .padding(bottom = 18.dp),
    horizontalArrangement = Arrangement.SpaceBetween,
    verticalAlignment = Alignment.CenterVertically
  ) {
    Row(
      verticalAlignment = Alignment.CenterVertically,
      modifier = Modifier.weight(1f)
    ) {
      IconButton(
        onClick = onBackToDashboard,
        modifier = Modifier
          .size(38.dp)
          .clip(RoundedCornerShape(10.dp))
          .background(Color.White)
          .border(1.dp, Color.White.copy(alpha = 0.6f), RoundedCornerShape(10.dp))
          .testTag("back_to_dashboard_button")
      ) {
        Icon(
          imageVector = Icons.AutoMirrored.Filled.ArrowBack,
          contentDescription = "Back to Dashboard Overview",
          tint = TextPrimaryDark,
          modifier = Modifier.size(18.dp)
        )
      }
      Spacer(modifier = Modifier.width(12.dp))
      Column {
        Text(
          text = title,
          style = MaterialTheme.typography.titleLarge,
          color = Color.White,
          fontWeight = FontWeight.ExtraBold
        )
      }
    }

    if (actionLabel != null && onActionClick != null) {
      Spacer(modifier = Modifier.width(8.dp))
      Button(
        onClick = onActionClick,
        shape = RoundedCornerShape(12.dp),
        colors = ButtonDefaults.buttonColors(
          containerColor = Color.White,
          contentColor = SidebarActiveBlue
        ),
        border = BorderStroke(1.dp, Color.White.copy(alpha = 0.6f)),
        elevation = ButtonDefaults.buttonElevation(defaultElevation = 3.dp),
        contentPadding = PaddingValues(horizontal = 14.dp, vertical = 9.dp),
        modifier = Modifier.testTag("module_primary_action_button")
      ) {
        Icon(Icons.Default.Add, contentDescription = null, modifier = Modifier.size(16.dp))
        Spacer(modifier = Modifier.width(5.dp))
        Text(actionLabel, fontSize = 13.sp, fontWeight = FontWeight.ExtraBold)
      }
    }
  }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun CrmModuleDispatcher(
  section: CrmSection,
  bookings: List<Booking>,
  drivers: List<Driver>,
  vehicles: List<Vehicle>,
  leads: List<Lead>,
  customers: List<Customer>,
  payments: List<PaymentRecord> = emptyList(),
  agencyName: String,
  agencyGstin: String,
  defaultGstPercent: Int,
  userEmail: String,
  onBackToDashboard: () -> Unit,
  onOpenNewBooking: () -> Unit,
  onOpenNewInvoice: () -> Unit = onOpenNewBooking,
  onDownloadGstDetails: () -> Unit = {},
  onOpenAddLead: () -> Unit,
  onOpenAddDriver: () -> Unit,
  onOpenAddVehicle: () -> Unit,
  onOpenAddVehicleMaintenance: () -> Unit = onOpenAddVehicle,
  onOpenAddCustomer: () -> Unit,
  onOpenAddPayment: () -> Unit = {},
  onConvertLead: (Lead) -> Unit,
  onDeleteLead: (String) -> Unit,
  onUpdateBookingStatus: (Booking, String) -> Unit,
  onToggleBookingPayment: (Booking) -> Unit,
  onDeleteBooking: (String) -> Unit,
  onCycleDriverStatus: (Driver) -> Unit,
  onDeleteDriver: (String) -> Unit,
  onCycleVehicleStatus: (Vehicle) -> Unit,
  onDeleteVehicle: (String) -> Unit,
  onSettleCustomer: (Customer) -> Unit,
  onSaveSettings: (String, String, Int) -> Unit,
  onLoadDemoData: () -> Unit = {},
  onSignOut: () -> Unit,
  onOpenApkDownloadCenter: () -> Unit = {},
  onEditBooking: (Booking) -> Unit = {},
  onEditInvoice: (Booking) -> Unit = onEditBooking,
  onEditLead: (Lead) -> Unit = {},
  onEditDriver: (Driver) -> Unit = {},
  onUpdateDriverDocuments: (Driver, String, String) -> Unit = { _, _, _ -> },
  onEditVehicle: (Vehicle) -> Unit = {},
  onEditVehicleMaintenance: (Vehicle) -> Unit = onEditVehicle,
  onEditCustomer: (Customer) -> Unit = {},
  onDeleteCustomer: (Customer) -> Unit = {},
  onEditTripExpenses: (Booking) -> Unit = {},
  onEditPayment: (PaymentRecord) -> Unit = {},
  onTogglePaymentRecord: (PaymentRecord) -> Unit = {},
  onDeletePaymentRecord: (String) -> Unit = {},
  onDownloadInvoicePdf: (Booking) -> Unit = {},
  subscriptionStatus: SubscriptionStatus? = null,
  hasSubscriptionAccess: Boolean = true,
  subscriptionGateError: String? = null,
  companyRegistration: com.example.auth.CompanyRegistration? = null,
  onSaveCompanyRegistration: (com.example.auth.CompanyRegistration) -> Unit = { reg ->
    onSaveSettings(reg.companyName, reg.gstin, reg.defaultGstPercent)
  },
  onRedeemTrialCoupon: (String) -> String? = { null },
  onActivateSubscriptionPlan: (String) -> Unit = {},
  onRegisterCompanyAndPay: (com.example.auth.CompanyRegistration, String) -> Unit = { _, planId -> onActivateSubscriptionPlan(planId) },
  reminderRefreshTick: Int = 0,
  onTurnOffBookingReminder: (String) -> Unit = {},
  onEnableBookingReminder: (String) -> Unit = {},
  onCancelLeadAlarms: (String) -> Unit = {},
  teamUsers: List<com.example.auth.TeamUserAccount> = emptyList(),
  onSaveTeamUser: (com.example.auth.TeamUserAccount, String) -> Unit = { _, _ -> },
  onToggleTeamUserStatus: (com.example.auth.TeamUserAccount) -> Unit = {},
  onDeleteTeamUser: (String) -> Unit = {},
) {
  when (section) {
    CrmSection.LEADS -> {
      CrmModuleSectionHeader(
        title = "Leads & Inquiries Pipeline",
        subtitle = "Track saved inquiries and convert to bookings in one tap.",
        actionLabel = "Add Lead",
        onActionClick = onOpenAddLead,
        onBackToDashboard = onBackToDashboard
      )
      if (leads.isEmpty()) {
        EmptyModuleCard(
          message = "No saved travel leads yet. Tap 'Add Lead' to create an inquiry."
        )
      } else {
        val leadContext = LocalContext.current
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
          leads.forEach { lead ->
            val alarmSchedule = remember(lead.id, lead.travelDateTime, reminderRefreshTick) {
              LeadAlarmManager.getScheduleForLead(leadContext, lead.id)
            }
            val pendingAlarmSlots = remember(alarmSchedule, reminderRefreshTick) {
              LeadAlarmManager.getPendingSlotsCount(alarmSchedule)
            }
            Card(
              shape = RoundedCornerShape(18.dp),
              colors = CardDefaults.cardColors(containerColor = CardSurface),
              border = BorderStroke(1.dp, CardBorder),
              elevation = CardDefaults.cardElevation(defaultElevation = 3.dp),
              modifier = Modifier.fillMaxWidth()
            ) {
              Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(
                  modifier = Modifier.fillMaxWidth(),
                  horizontalArrangement = Arrangement.SpaceBetween,
                  verticalAlignment = Alignment.CenterVertically
                ) {
                  Row(
                    modifier = Modifier.weight(1f),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                  ) {
                    Box(
                      modifier = Modifier
                        .size(38.dp)
                        .clip(RoundedCornerShape(10.dp))
                        .background(SidebarActiveBlue),
                      contentAlignment = Alignment.Center
                    ) {
                      Icon(Icons.Default.Person, contentDescription = null, tint = Color.White, modifier = Modifier.size(20.dp))
                    }
                    Column(modifier = Modifier.weight(1f)) {
                      val priorityLabel = if (lead.priority.isNotBlank()) " (${lead.priority})" else ""
                      Text("${lead.clientName}$priorityLabel", fontWeight = FontWeight.ExtraBold, fontSize = 15.sp, color = TextPrimaryDark)
                      val emailLabel = if (lead.clientEmail.isNotBlank()) " • ${lead.clientEmail}" else ""
                      Text("${lead.clientPhone}$emailLabel • Source: ${lead.source}", fontSize = 12.sp, color = TextSecondarySlate)
                      if (lead.customerAddress.isNotBlank()) {
                        Text("Address: ${lead.customerAddress}", fontSize = 11.5.sp, color = TextSecondarySlate)
                      }
                      if (lead.travelDateTime.isNotBlank()) {
                        Text("Travel: ${lead.travelDateTime} • ${lead.passengersCount.coerceAtLeast(1L)} Pax", fontSize = 11.5.sp, color = TextSecondarySlate)
                      }
                      if (lead.referrerName.isNotBlank() || lead.referrerOrganization.isNotBlank()) {
                        val orgLabel = if (lead.referrerOrganization.isNotBlank()) " (${lead.referrerOrganization})" else ""
                        val commLabel = if (lead.referralCommission.isNotBlank()) " • Comm: ${lead.referralCommission} [${lead.commissionStatus}]" else ""
                        Text("Ref: ${lead.referrerName}$orgLabel$commLabel", fontSize = 11.5.sp, color = SidebarActiveBlue)
                      }
                    }
                  }
                  val isConverted = lead.status == "Converted" || lead.status == "Confirmed / Converted"
                  StatusBadge(
                    text = lead.status,
                    bg = if (isConverted) KpiGreenBg else KpiBlueBg,
                    fg = if (isConverted) KpiGreenIcon else KpiBlueIcon
                  )
                }
                Surface(
                  color = Color(0xFFECF3FF),
                  shape = RoundedCornerShape(12.dp),
                  modifier = Modifier.fillMaxWidth()
                ) {
                  Row(
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                  ) {
                    val routeLabel = if (lead.pickupLocation.isNotBlank() && lead.dropLocation.isNotBlank()) {
                      "${lead.pickupLocation} → ${lead.dropLocation}"
                    } else {
                      lead.routeSummary
                    }
                    Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                      Text(
                        text = "Route: $routeLabel • ${lead.tripType.ifBlank { "One-Way Cab" }} (${lead.preferredCategory})",
                        fontSize = 12.5.sp,
                        color = TextPrimaryDark
                      )
                      if (lead.tripNotes.isNotBlank()) {
                        Text(
                          text = "Notes: ${lead.tripNotes}",
                          fontSize = 11.5.sp,
                          color = TextSecondarySlate
                        )
                      }
                    }
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                      text = formatInr(lead.quotedAmount),
                      fontWeight = FontWeight.ExtraBold,
                      color = SidebarActiveBlue,
                      fontSize = 15.sp
                    )
                  }
                }
                if (alarmSchedule != null) {
                  val isAlarmArmed = alarmSchedule.active && pendingAlarmSlots > 0
                  Surface(
                    color = if (isAlarmArmed) Color(0xFFFEF2F2) else Color(0xFFF1F5F9),
                    shape = RoundedCornerShape(10.dp),
                    border = BorderStroke(
                      1.dp,
                      if (isAlarmArmed) Color(0xFFFCA5A5) else Color(0xFFCBD5E1)
                    ),
                    modifier = Modifier.fillMaxWidth()
                  ) {
                    Row(
                      modifier = Modifier.padding(horizontal = 10.dp, vertical = 8.dp),
                      verticalAlignment = Alignment.CenterVertically,
                      horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                      Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                        modifier = Modifier.weight(1f)
                      ) {
                        Icon(
                          imageVector = if (isAlarmArmed) Icons.Default.AlarmOn else Icons.Default.NotificationsOff,
                          contentDescription = if (isAlarmArmed) "Lead alarm active" else "Lead alarms cancelled",
                          tint = if (isAlarmArmed) Color(0xFFDC2626) else TextSecondarySlate,
                          modifier = Modifier.size(16.dp)
                        )
                        Text(
                          text = if (isAlarmArmed) {
                            "Alarm Active ($pendingAlarmSlots reminders: 2h, 1h 30m, 1h, 30m, Exact)"
                          } else if (alarmSchedule.cancelledReason.isNotBlank()) {
                            "Alarms Cancelled (${alarmSchedule.cancelledReason})"
                          } else {
                            "All scheduled alarms delivered"
                          },
                          fontSize = 11.5.sp,
                          fontWeight = FontWeight.Bold,
                          color = if (isAlarmArmed) Color(0xFFB91C1C) else TextSecondarySlate
                        )
                      }
                      if (isAlarmArmed) {
                        TextButton(
                          onClick = { onCancelLeadAlarms(lead.id) },
                          contentPadding = PaddingValues(horizontal = 8.dp, vertical = 2.dp),
                          modifier = Modifier.testTag("cancel_lead_alarms_card_${lead.id}")
                        ) {
                          Text(
                            text = "Cancel Alarms",
                            fontSize = 11.5.sp,
                            fontWeight = FontWeight.ExtraBold,
                            color = Color(0xFFDC2626)
                          )
                        }
                      }
                    }
                  }
                }
                FlowRow(
                  horizontalArrangement = Arrangement.spacedBy(6.dp),
                  verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                  OutlinedButton(
                    onClick = { onEditLead(lead) },
                    border = BorderStroke(1.dp, Color(0xFFBFD6F6)),
                    shape = RoundedCornerShape(10.dp),
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)
                  ) {
                    Icon(Icons.Default.Edit, contentDescription = null, tint = SidebarActiveBlue, modifier = Modifier.size(13.dp))
                    Spacer(modifier = Modifier.width(5.dp))
                    Text("Edit Details", fontSize = 12.sp, color = TextPrimaryDark, fontWeight = FontWeight.Bold)
                  }
                  if (lead.status != "Converted" && lead.status != "Confirmed / Converted") {
                    Button(
                      onClick = { onConvertLead(lead) },
                      colors = ButtonDefaults.buttonColors(containerColor = NewBookingGreen),
                      shape = RoundedCornerShape(10.dp),
                      contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)
                    ) {
                      Text("Convert to Booking", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    }
                  }
                  IconButton(onClick = { onDeleteLead(lead.id) }, modifier = Modifier.size(34.dp)) {
                    Icon(Icons.Default.DeleteOutline, contentDescription = "Delete Lead", tint = KpiRedIcon)
                  }
                }
              }
            }
          }
        }
      }
    }

    CrmSection.BOOKING_HISTORY -> {
      CrmModuleSectionHeader(
        title = "Booking History",
        subtitle = "Manage saved fleet trips, customer & company records, vehicle model, driver details, and invoices.",
        actionLabel = "New Booking",
        onActionClick = onOpenNewBooking,
        onBackToDashboard = onBackToDashboard
      )
      if (bookings.isEmpty()) {
        EmptyModuleCard(
          message = "No saved bookings yet. Tap 'New Booking' to create a booking."
        )
      } else {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
          bookings.forEach { booking ->
            Card(
              shape = RoundedCornerShape(18.dp),
              colors = CardDefaults.cardColors(containerColor = CardSurface),
              border = BorderStroke(1.dp, CardBorder),
              elevation = CardDefaults.cardElevation(defaultElevation = 3.dp),
              modifier = Modifier.fillMaxWidth()
            ) {
              Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(
                  modifier = Modifier.fillMaxWidth(),
                  horizontalArrangement = Arrangement.SpaceBetween,
                  verticalAlignment = Alignment.CenterVertically
                ) {
                  Row(
                    modifier = Modifier.weight(1f),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                  ) {
                    Box(
                      modifier = Modifier
                        .size(38.dp)
                        .clip(RoundedCornerShape(10.dp))
                        .background(SidebarActiveBlue),
                      contentAlignment = Alignment.Center
                    ) {
                      Icon(
                        imageVector = Icons.Default.DirectionsCar,
                        contentDescription = null,
                        tint = Color.White,
                        modifier = Modifier.size(20.dp)
                      )
                    }
                    Column(modifier = Modifier.weight(1f)) {
                      val companySuffix = if (booking.companyName.isNotBlank()) " • ${booking.companyName}" else ""
                      val modelSuffix = if (booking.vehicleModel.isNotBlank()) " • ${booking.vehicleModel}" else ""
                      Text(
                        "${booking.customerName}$companySuffix (${booking.vehicleCategory}$modelSuffix)",
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 15.sp,
                        color = TextPrimaryDark
                      )
                      Text(
                        "${booking.pickupLocation} → ${booking.dropLocation} • ${booking.tripPackage.ifBlank { "One-Way Cab" }}",
                        fontSize = 13.sp,
                        color = TextSecondarySlate
                      )
                      if (booking.customerAddress.isNotBlank()) {
                        Text(
                          "Address: ${booking.customerAddress}",
                          fontSize = 12.sp,
                          color = TextSecondarySlate
                        )
                      }
                    }
                  }
                  Spacer(modifier = Modifier.width(8.dp))
                  StatusBadge(
                    text = booking.tripStatus,
                    bg = when (booking.tripStatus) {
                      "Completed" -> KpiGreenBg
                      "Cancelled" -> KpiRedBg
                      else -> Color(0xFFDCFCE7)
                    },
                    fg = when (booking.tripStatus) {
                      "Completed" -> KpiGreenIcon
                      "Cancelled" -> KpiRedIcon
                      else -> Color(0xFF15803D)
                    }
                  )
                }

                val cardContext = LocalContext.current
                val bookingReminder = remember(booking.id, reminderRefreshTick) {
                  BookingReminderManager.getReminderForBooking(cardContext, booking.id)
                }
                val driverPhoneInfo = if (booking.driverPhone.isNotBlank()) " (${booking.driverPhone})" else ""
                val modelInfo = if (booking.vehicleModel.isNotBlank()) "${booking.vehicleModel} - " else ""
                Column(verticalArrangement = Arrangement.spacedBy(5.dp)) {
                  Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                  ) {
                    Icon(Icons.Default.Person, contentDescription = null, tint = SidebarActiveBlue, modifier = Modifier.size(15.dp))
                    Text("Driver: ${booking.driverName}$driverPhoneInfo", fontSize = 12.5.sp, color = TextPrimaryDark)
                  }
                  Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                  ) {
                    Icon(Icons.Default.DirectionsCar, contentDescription = null, tint = SidebarActiveBlue, modifier = Modifier.size(15.dp))
                    Text("Vehicle: $modelInfo${booking.vehicleNumber} • Trip: ${booking.tripPackage.ifBlank { "One-Way Cab" }}", fontSize = 12.5.sp, color = TextPrimaryDark)
                  }
                  Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                  ) {
                    Icon(Icons.Default.CalendarMonth, contentDescription = null, tint = SidebarActiveBlue, modifier = Modifier.size(15.dp))
                    val pickupTimeLabel = bookingReminder?.pickupTime?.takeIf { it.isNotBlank() }?.let {
                      " • Pickup: ${BookingReminderManager.formatDisplayTime(it)}"
                    } ?: ""
                    Text("Date: ${formatToDdMmYyyy(booking.tripDate)}$pickupTimeLabel", fontSize = 12.5.sp, color = TextPrimaryDark)
                  }
                }

                // Soft icy-blue Total highlight container matching Screenshot 1
                Surface(
                  color = Color(0xFFECF3FF),
                  shape = RoundedCornerShape(12.dp),
                  modifier = Modifier.fillMaxWidth()
                ) {
                  Row(
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                  ) {
                    Icon(
                      imageVector = Icons.Default.Payments,
                      contentDescription = null,
                      tint = SidebarActiveBlue,
                      modifier = Modifier.size(22.dp)
                    )
                    Column {
                      Text(
                        "Total: ${formatInr(booking.totalAmount)}",
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 15.sp,
                        color = TextPrimaryDark
                      )
                      Text(
                        text = buildString {
                          append("Base: ${formatInr(booking.baseAmount)}")
                          if (booking.tollCharges > 0) append(" • Toll: ${formatInr(booking.tollCharges)}")
                          if (booking.parkingCharges > 0) append(" • Parking: ${formatInr(booking.parkingCharges)}")
                          if (booking.gstAmount > 0) append(" • GST: ${formatInr(booking.gstAmount)}") else append(" • No GST")
                        },
                        fontSize = 11.5.sp,
                        color = TextSecondarySlate
                      )
                      val tripExpTotal = booking.calculatedTripExpenses()
                      if (tripExpTotal > 0L) {
                        val breakdownItems = buildList {
                          if (booking.fuelExpense > 0L) add("Fuel: ${formatInr(booking.fuelExpense)}")
                          if (booking.driverBata > 0L) add("Driver Bata: ${formatInr(booking.driverBata)}")
                          if (booking.tollExpense > 0L) add("Toll Gate: ${formatInr(booking.tollExpense)}")
                          if (booking.parkingExpense > 0L) add("Parking: ${formatInr(booking.parkingExpense)}")
                          if (booking.otherExpense > 0L) add("Other: ${formatInr(booking.otherExpense)}")
                        }
                        val breakdownSuffix = if (breakdownItems.isNotEmpty()) " (${breakdownItems.joinToString(" • ")})" else ""
                        val netProfit = booking.totalAmount - tripExpTotal - booking.gstAmount
                        Text(
                          text = "Trip Expenses: ${formatInr(tripExpTotal)}$breakdownSuffix • Net: ${formatInr(netProfit)}",
                          fontSize = 11.sp,
                          fontWeight = FontWeight.SemiBold,
                          color = KpiOrangeIcon
                        )
                      }
                    }
                  }
                }

                FlowRow(
                  horizontalArrangement = Arrangement.spacedBy(6.dp),
                  verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                  Button(
                    onClick = { onDownloadInvoicePdf(booking) },
                    colors = ButtonDefaults.buttonColors(containerColor = SidebarActiveBlue),
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                    shape = RoundedCornerShape(10.dp)
                  ) {
                    Icon(Icons.Default.PictureAsPdf, contentDescription = null, modifier = Modifier.size(14.dp))
                    Spacer(modifier = Modifier.width(5.dp))
                    Text("Invoice PDF", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                  }
                  OutlinedButton(
                    onClick = { onEditBooking(booking) },
                    border = BorderStroke(1.dp, Color(0xFFBFD6F6)),
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                    shape = RoundedCornerShape(10.dp)
                  ) {
                    Icon(Icons.Default.Edit, contentDescription = null, tint = SidebarActiveBlue, modifier = Modifier.size(13.dp))
                    Spacer(modifier = Modifier.width(5.dp))
                    Text("Edit Details", fontSize = 12.sp, color = TextPrimaryDark, fontWeight = FontWeight.Bold)
                  }
                  if (booking.tripStatus != "Completed") {
                    OutlinedButton(
                      onClick = { onUpdateBookingStatus(booking, "Completed") },
                      border = BorderStroke(1.dp, Color(0xFFBFD6F6)),
                      contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                      shape = RoundedCornerShape(10.dp)
                    ) {
                      Icon(Icons.Default.Check, contentDescription = null, tint = SidebarActiveBlue, modifier = Modifier.size(13.dp))
                      Spacer(modifier = Modifier.width(4.dp))
                      Text("Complete", fontSize = 12.sp, color = TextPrimaryDark, fontWeight = FontWeight.Bold)
                    }
                  }
                  if (booking.tripStatus != "Cancelled") {
                    OutlinedButton(
                      onClick = { onUpdateBookingStatus(booking, "Cancelled") },
                      border = BorderStroke(1.dp, KpiRedIcon.copy(alpha = 0.35f)),
                      contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                      shape = RoundedCornerShape(10.dp)
                    ) {
                      Text("Cancel", fontSize = 12.sp, color = KpiRedIcon, fontWeight = FontWeight.Bold)
                    }
                  }
                  IconButton(
                    onClick = { onDeleteBooking(booking.id) },
                    modifier = Modifier.size(34.dp)
                  ) {
                    Icon(Icons.Default.DeleteOutline, contentDescription = "Delete", tint = TextSecondarySlate)
                  }
                }
              }
            }
          }
        }
      }
    }

    CrmSection.INVOICES_BILLING -> {
      CrmModuleSectionHeader(
        title = "Invoices History",
        subtitle = "Generate new invoices, view saved trip & tax invoices, and download PDF invoices.",
        actionLabel = "Generate New Invoice",
        onActionClick = onOpenNewInvoice,
        onBackToDashboard = onBackToDashboard
      )
      if (bookings.isEmpty()) {
        EmptyModuleCard("No saved invoices yet. Tap 'Generate New Invoice' above to create an invoice.")
      } else {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
          bookings.forEachIndexed { idx, b ->
            Card(
              shape = RoundedCornerShape(18.dp),
              colors = CardDefaults.cardColors(containerColor = CardSurface),
              border = BorderStroke(1.dp, CardBorder),
              elevation = CardDefaults.cardElevation(defaultElevation = 3.dp),
              modifier = Modifier.fillMaxWidth()
            ) {
              Column(
                modifier = Modifier
                  .fillMaxWidth()
                  .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
              ) {
                Row(
                  modifier = Modifier.fillMaxWidth(),
                  horizontalArrangement = Arrangement.SpaceBetween,
                  verticalAlignment = Alignment.CenterVertically
                ) {
                  Row(
                    modifier = Modifier.weight(1f),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                  ) {
                    Box(
                      modifier = Modifier
                        .size(38.dp)
                        .clip(RoundedCornerShape(10.dp))
                        .background(SidebarActiveBlue),
                      contentAlignment = Alignment.Center
                    ) {
                      Icon(Icons.Default.ReceiptLong, contentDescription = null, tint = Color.White, modifier = Modifier.size(20.dp))
                    }
                    Column(modifier = Modifier.weight(1f)) {
                      val companyLabel = if (b.companyName.isNotBlank()) " (${b.companyName})" else ""
                      Text(
                        "INV-2026-${1001 + idx} • ${b.customerName}$companyLabel",
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 15.sp,
                        color = TextPrimaryDark
                      )
                      val modelLabel = if (b.vehicleModel.isNotBlank()) " • ${b.vehicleModel}" else ""
                      Text(
                        text = "Date: ${formatToDdMmYyyy(b.tripDate)} • ${b.tripPackage.ifBlank { "One-Way Cab" }} • ${b.vehicleCategory}$modelLabel • Driver: ${b.driverName}${if (b.driverPhone.isNotBlank()) " (${b.driverPhone})" else ""}",
                        fontSize = 12.sp,
                        color = TextSecondarySlate
                      )
                      if (b.customerAddress.isNotBlank()) {
                        Text(
                          text = "Address: ${b.customerAddress}",
                          fontSize = 11.5.sp,
                          color = TextSecondarySlate
                        )
                      }
                    }
                  }
                  Spacer(modifier = Modifier.width(8.dp))
                  Surface(
                    color = if (b.paymentStatus == "Paid") KpiGreenBg else KpiAmberBg,
                    shape = RoundedCornerShape(8.dp),
                    modifier = Modifier
                      .clip(RoundedCornerShape(8.dp))
                      .clickable { onToggleBookingPayment(b) }
                  ) {
                    Text(
                      text = if (b.paymentStatus == "Paid") "PAID ↻" else "PENDING ↻",
                      color = if (b.paymentStatus == "Paid") KpiGreenIcon else KpiAmberIcon,
                      fontSize = 11.sp,
                      fontWeight = FontWeight.Bold,
                      modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                    )
                  }
                }

                Surface(
                  color = Color(0xFFECF3FF),
                  shape = RoundedCornerShape(12.dp),
                  modifier = Modifier.fillMaxWidth()
                ) {
                  Row(
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                  ) {
                    Icon(Icons.Default.Payments, contentDescription = null, tint = SidebarActiveBlue, modifier = Modifier.size(22.dp))
                    Column(modifier = Modifier.weight(1f)) {
                      Text(
                        "Total: ${formatInr(b.totalAmount)}",
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 15.sp,
                        color = TextPrimaryDark
                      )
                      Text(
                        text = buildString {
                          append("Base: ${formatInr(b.baseAmount)}")
                          append(" • Toll: ${formatInr(b.tollCharges)}")
                          append(" • Parking: ${formatInr(b.parkingCharges)}")
                          if (b.gstAmount > 0L) append(" • GST: ${formatInr(b.gstAmount)}") else append(" • No GST")
                        },
                        fontSize = 11.5.sp,
                        color = TextSecondarySlate
                      )
                    }
                  }
                }

                FlowRow(
                  horizontalArrangement = Arrangement.spacedBy(6.dp),
                  verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                  Button(
                    onClick = { onDownloadInvoicePdf(b) },
                    colors = ButtonDefaults.buttonColors(containerColor = SidebarActiveBlue),
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                    shape = RoundedCornerShape(10.dp)
                  ) {
                    Icon(Icons.Default.PictureAsPdf, contentDescription = null, modifier = Modifier.size(14.dp))
                    Spacer(modifier = Modifier.width(5.dp))
                    Text("Download PDF", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                  }
                  OutlinedButton(
                    onClick = { onEditInvoice(b) },
                    border = BorderStroke(1.dp, Color(0xFFBFD6F6)),
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                    shape = RoundedCornerShape(10.dp)
                  ) {
                    Icon(Icons.Default.Edit, contentDescription = null, tint = SidebarActiveBlue, modifier = Modifier.size(13.dp))
                    Spacer(modifier = Modifier.width(5.dp))
                    Text("Edit Invoice", fontSize = 12.sp, color = TextPrimaryDark, fontWeight = FontWeight.Bold)
                  }
                }
              }
            }
          }
        }
      }
    }

    CrmSection.GST_TAX -> {
      val activeBookings = bookings.filter { it.tripStatus != "Cancelled" }
      val taxableValue = activeBookings.sumOf { it.baseAmount }
      val totalGst = activeBookings.sumOf { it.gstAmount }
      val cgst = totalGst / 2L
      val sgst = totalGst - cgst

      CrmModuleSectionHeader(
        title = "GST Tax Details",
        subtitle = "SAC 9964 Passenger Transport GST details, CGST/SGST split, Collected Net GST, and PDF download.",
        actionLabel = "Download GST Details",
        onActionClick = onDownloadGstDetails,
        onBackToDashboard = onBackToDashboard
      )
      Card(
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(containerColor = CardSurface),
        border = BorderStroke(1.dp, CardBorder),
        elevation = CardDefaults.cardElevation(defaultElevation = 3.dp),
        modifier = Modifier.fillMaxWidth()
      ) {
        Column(modifier = Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
          Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp)
          ) {
            Box(
              modifier = Modifier
                .size(38.dp)
                .clip(RoundedCornerShape(10.dp))
                .background(SidebarActiveBlue),
              contentAlignment = Alignment.Center
            ) {
              Icon(Icons.Default.Percent, contentDescription = null, tint = Color.White, modifier = Modifier.size(20.dp))
            }
            val trimmedGstin = agencyGstin.trim()
            Text(
              text = if (trimmedGstin.isNotBlank()) "GSTIN: $trimmedGstin ($agencyName)" else agencyName.ifBlank { "Company GST Summary" },
              fontWeight = FontWeight.ExtraBold,
              color = TextPrimaryDark,
              fontSize = 14.sp
            )
          }
          HorizontalDivider(color = CardBorder)
          TaxRow("Total Taxable Passenger Fare Value", formatInr(taxableValue))
          TaxRow("Output CGST (${defaultGstPercent / 2.0}%)", formatInr(cgst))
          TaxRow("Output SGST (${defaultGstPercent / 2.0}%)", formatInr(sgst))
          TaxRow("Gross Output GST Collected", formatInr(totalGst), isBold = true)
          Surface(
            color = Color(0xFFECF3FF),
            shape = RoundedCornerShape(12.dp),
            modifier = Modifier.fillMaxWidth()
          ) {
            Box(modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp)) {
              TaxRow("Collected Net GST", formatInr(totalGst), isBold = true, color = SidebarActiveBlue)
            }
          }

          Button(
            onClick = onDownloadGstDetails,
            colors = ButtonDefaults.buttonColors(containerColor = SidebarActiveBlue),
            shape = RoundedCornerShape(10.dp),
            modifier = Modifier
              .fillMaxWidth()
              .testTag("download_gst_details_button")
          ) {
            Icon(Icons.Default.Download, contentDescription = null, modifier = Modifier.size(16.dp))
            Spacer(modifier = Modifier.width(8.dp))
            Text("Download GST Tax Details (PDF)", fontWeight = FontWeight.Bold, color = Color.White)
          }
        }
      }
    }

    CrmSection.VEHICLES_MAINTENANCE -> {
      // 0 = Vehicle Details & Vehicle Documents, 1 = Vehicle Maintenance Section
      var selectedVehicleTab by remember { mutableStateOf(0) }

      CrmModuleSectionHeader(
        title = "Vehicles Maintenance",
        subtitle = "",
        actionLabel = if (selectedVehicleTab == 0) "Add Vehicle & Documents" else "Add Vehicle Maintenance",
        onActionClick = if (selectedVehicleTab == 0) onOpenAddVehicle else onOpenAddVehicleMaintenance,
        onBackToDashboard = onBackToDashboard
      )

      // Vertical Tabs (Up and Down, not side-by-side)
      Card(
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = CardSurface),
        border = BorderStroke(1.dp, CardBorder),
        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp),
        modifier = Modifier
          .fillMaxWidth()
          .padding(bottom = 12.dp)
      ) {
        Column(
          modifier = Modifier
            .fillMaxWidth()
            .padding(8.dp),
          verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
          val tabs = listOf(
            "1. Vehicle Details & Vehicle Documents (with Document Expiry Dates)",
            "2. Vehicle Maintenance Section (Odometer, Service Dates & Next Service Note)"
          )
          tabs.forEachIndexed { index, tabTitle ->
            val isSelected = selectedVehicleTab == index
            Surface(
              color = if (isSelected) SidebarActiveBlue else Color(0xFFECF3FF),
              shape = RoundedCornerShape(10.dp),
              modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(10.dp))
                .clickable { selectedVehicleTab = index }
                .testTag("vehicles_module_tab_$index")
            ) {
              Box(
                modifier = Modifier.padding(vertical = 10.dp, horizontal = 12.dp),
                contentAlignment = Alignment.CenterStart
              ) {
                Text(
                  text = tabTitle,
                  fontSize = 13.sp,
                  fontWeight = FontWeight.ExtraBold,
                  color = if (isSelected) Color.White else TextPrimaryDark
                )
              }
            }
          }
        }
      }

      if (vehicles.isEmpty()) {
        EmptyModuleCard(
          if (selectedVehicleTab == 0) {
            "No saved vehicles yet. Tap 'Add Vehicle & Documents' to add a vehicle."
          } else {
            "No saved vehicle maintenance records yet. Tap 'Add Vehicle Maintenance' to add a maintenance record."
          }
        )
      } else {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
          vehicles.forEach { v ->
            Card(
              shape = RoundedCornerShape(18.dp),
              colors = CardDefaults.cardColors(containerColor = CardSurface),
              border = BorderStroke(1.dp, CardBorder),
              elevation = CardDefaults.cardElevation(defaultElevation = 3.dp),
              modifier = Modifier.fillMaxWidth()
            ) {
              if (selectedVehicleTab == 0) {
                // Tab 1: Vehicle Details & Vehicle Documents (with Expiry Dates)
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                  Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                  ) {
                    Row(
                      modifier = Modifier.weight(1f),
                      verticalAlignment = Alignment.CenterVertically,
                      horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                      Box(
                        modifier = Modifier
                          .size(38.dp)
                          .clip(RoundedCornerShape(10.dp))
                          .background(SidebarActiveBlue),
                        contentAlignment = Alignment.Center
                      ) {
                        Icon(Icons.Default.DirectionsCar, contentDescription = null, tint = Color.White, modifier = Modifier.size(20.dp))
                      }
                      Column(modifier = Modifier.weight(1f)) {
                        Text(
                          text = v.modelName.ifBlank { "Unnamed Vehicle" },
                          fontWeight = FontWeight.ExtraBold,
                          fontSize = 15.sp,
                          color = TextPrimaryDark
                        )
                        Text(
                          text = "Reg No: ${v.registrationNumber.ifBlank { "N/A" }} • Year: ${v.manufacturingYear.ifBlank { "N/A" }}",
                          fontSize = 12.sp,
                          color = TextSecondarySlate
                        )
                      }
                    }
                    Surface(
                      color = Color(0xFFECF3FF),
                      shape = RoundedCornerShape(8.dp)
                    ) {
                      Text(
                        text = v.category.ifBlank { "Sedan" },
                        color = SidebarActiveBlue,
                        fontSize = 11.5.sp,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                      )
                    }
                  }

                  Surface(
                    color = Color(0xFFECF3FF),
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth()
                  ) {
                    Column(
                      modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                      verticalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                      Text(
                        text = "Insurance: ${v.insuranceDetails.ifBlank { "Not specified" }} • Expiry: ${formatToDdMmYyyy(v.insuranceExpiryDate).ifBlank { "Not set" }}",
                        fontSize = 12.sp,
                        color = TextPrimaryDark
                      )
                      Text(
                        text = "Fitness (FC): ${v.fitnessDetails.ifBlank { "Not specified" }} • Expiry: ${formatToDdMmYyyy(v.fitnessExpiryDate).ifBlank { "Not set" }}",
                        fontSize = 12.sp,
                        color = TextPrimaryDark
                      )
                      Text(
                        text = "Pollution (PUC): ${v.pollutionDetails.ifBlank { "Not specified" }} • Expiry: ${formatToDdMmYyyy(v.pollutionExpiryDate).ifBlank { "Not set" }}",
                        fontSize = 12.sp,
                        color = TextPrimaryDark
                      )
                    }
                  }

                  Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.End,
                    verticalAlignment = Alignment.CenterVertically
                  ) {
                    OutlinedButton(
                      onClick = { onEditVehicle(v) },
                      border = BorderStroke(1.dp, Color(0xFFBFD6F6)),
                      contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                      shape = RoundedCornerShape(10.dp)
                    ) {
                      Icon(Icons.Default.Edit, contentDescription = null, tint = SidebarActiveBlue, modifier = Modifier.size(13.dp))
                      Spacer(modifier = Modifier.width(5.dp))
                      Text("Edit Vehicle & Documents", fontSize = 12.sp, color = TextPrimaryDark, fontWeight = FontWeight.Bold)
                    }
                    Spacer(modifier = Modifier.width(6.dp))
                    IconButton(onClick = { onDeleteVehicle(v.id) }, modifier = Modifier.size(34.dp)) {
                      Icon(Icons.Default.DeleteOutline, contentDescription = "Delete Vehicle", tint = KpiRedIcon)
                    }
                  }
                }
              } else {
                // Tab 2: Vehicle Maintenance Section (Present Odometer KM, Present Service Date & KM, Next Service Date & KM, Next Service Note)
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                  Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                  ) {
                    Row(
                      modifier = Modifier.weight(1f),
                      verticalAlignment = Alignment.CenterVertically,
                      horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                      Box(
                        modifier = Modifier
                          .size(38.dp)
                          .clip(RoundedCornerShape(10.dp))
                          .background(SidebarActiveBlue),
                        contentAlignment = Alignment.Center
                      ) {
                        Icon(Icons.Default.DirectionsCar, contentDescription = null, tint = Color.White, modifier = Modifier.size(20.dp))
                      }
                      Text(
                        text = "${v.modelName.ifBlank { "Vehicle" }} (${v.registrationNumber.ifBlank { "N/A" }})",
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 15.sp,
                        color = TextPrimaryDark
                      )
                    }
                    StatusBadge(
                      text = "Cost: ${formatInr(v.maintenanceCost)}",
                      bg = KpiOrangeBg,
                      fg = KpiOrangeIcon
                    )
                  }

                  Surface(
                    color = Color(0xFFECF3FF),
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth()
                  ) {
                    Column(
                      modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                      verticalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                      Text(
                        text = "Present Odometer KM: ${v.presentRunningKilometers} km",
                        fontSize = 13.sp,
                        color = TextPrimaryDark,
                        fontWeight = FontWeight.ExtraBold
                      )
                      Text(
                        text = "Present Service Date: ${formatToDdMmYyyy(v.serviceDate).ifBlank { "Not set" }} • Present Service KM: ${v.serviceKilometers} km",
                        fontSize = 12.sp,
                        color = SidebarActiveBlue,
                        fontWeight = FontWeight.Bold
                      )
                      Text(
                        text = "Next Service Date: ${formatToDdMmYyyy(v.nextServiceDate).ifBlank { "Not set" }} • Next Service Kilometers: ${v.nextServiceKilometers} km",
                        fontSize = 12.sp,
                        color = KpiGreenIcon,
                        fontWeight = FontWeight.Bold
                      )
                      Text(
                        text = "Next Service Note: ${v.partsChanged.ifBlank { v.serviceNotes }.ifBlank { "Not specified" }}",
                        fontSize = 12.sp,
                        color = TextPrimaryDark,
                        fontWeight = FontWeight.Bold
                      )
                    }
                  }

                  Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.End,
                    verticalAlignment = Alignment.CenterVertically
                  ) {
                    OutlinedButton(
                      onClick = { onEditVehicleMaintenance(v) },
                      border = BorderStroke(1.dp, Color(0xFFBFD6F6)),
                      contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                      shape = RoundedCornerShape(10.dp)
                    ) {
                      Icon(Icons.Default.Edit, contentDescription = null, tint = SidebarActiveBlue, modifier = Modifier.size(13.dp))
                      Spacer(modifier = Modifier.width(5.dp))
                      Text("Edit Vehicle Maintenance", fontSize = 12.sp, color = TextPrimaryDark, fontWeight = FontWeight.Bold)
                    }
                    Spacer(modifier = Modifier.width(6.dp))
                    IconButton(onClick = { onDeleteVehicle(v.id) }, modifier = Modifier.size(34.dp)) {
                      Icon(Icons.Default.DeleteOutline, contentDescription = "Delete Vehicle", tint = KpiRedIcon)
                    }
                  }
                }
              }
            }
          }
        }
      }
    }

    CrmSection.DRIVER_ROSTER -> {
      var selectedUploadDriverId by remember(drivers) {
        mutableStateOf(drivers.firstOrNull()?.id ?: "")
      }
      val activeUploadDriver = remember(drivers, selectedUploadDriverId) {
        drivers.firstOrNull { it.id == selectedUploadDriverId } ?: drivers.firstOrNull()
      }

      fun appendRosterDocument(driver: Driver, label: String, fileName: String) {
        val item = "$label ($fileName)"
        val existingItems = driver.documentsUploaded
          .split(",")
          .map { it.trim() }
          .filter { it.isNotBlank() }
        val updatedDocs = (existingItems + item).distinct().joinToString(", ").take(480)
        onUpdateDriverDocuments(driver, driver.selfiePhotoUri, updatedDocs)
      }

      val rosterSelfieGalleryLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia()
      ) { uri ->
        val target = activeUploadDriver
        if (uri != null && target != null) {
          val fileName = uri.lastPathSegment?.substringAfterLast('/')?.ifBlank { "selfie.jpg" } ?: "selfie.jpg"
          onUpdateDriverDocuments(target, "Selfie Photo Uploaded ($fileName)".take(480), target.documentsUploaded)
        }
      }

      val rosterSelfieCameraLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.TakePicturePreview()
      ) { bitmap ->
        val target = activeUploadDriver
        if (bitmap != null && target != null) {
          onUpdateDriverDocuments(target, "Driver Selfie Captured (${bitmap.width}x${bitmap.height})".take(480), target.documentsUploaded)
        }
      }

      val rosterDlDocLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
      ) { uri ->
        val target = activeUploadDriver
        if (uri != null && target != null) {
          val fileName = uri.lastPathSegment?.substringAfterLast('/')?.ifBlank { "driving_license.pdf" } ?: "driving_license.pdf"
          appendRosterDocument(target, "DL Document", fileName)
        }
      }

      val rosterAadharDocLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
      ) { uri ->
        val target = activeUploadDriver
        if (uri != null && target != null) {
          val fileName = uri.lastPathSegment?.substringAfterLast('/')?.ifBlank { "aadhar_card.pdf" } ?: "aadhar_card.pdf"
          appendRosterDocument(target, "Aadhar Card", fileName)
        }
      }

      val rosterOtherDocLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
      ) { uri ->
        val target = activeUploadDriver
        if (uri != null && target != null) {
          val fileName = uri.lastPathSegment?.substringAfterLast('/')?.ifBlank { "driver_doc.pdf" } ?: "driver_doc.pdf"
          appendRosterDocument(target, "Badge / Verification Doc", fileName)
        }
      }

      CrmModuleSectionHeader(
        title = "Driver Roster (${drivers.size} Saved)",
        subtitle = "Driver name, phone, address, driving license, Aadhar number, selfie photo, and uploaded documents.",
        actionLabel = "Add Driver",
        onActionClick = onOpenAddDriver,
        onBackToDashboard = onBackToDashboard
      )

      // Dedicated Driver Documents Upload Section directly in Driver Roster
      Card(
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(containerColor = CardSurface),
        border = BorderStroke(1.2.dp, SidebarActiveBlue.copy(alpha = 0.35f)),
        elevation = CardDefaults.cardElevation(defaultElevation = 3.dp),
        modifier = Modifier
          .fillMaxWidth()
          .padding(bottom = 14.dp)
          .testTag("driver_documents_upload_section")
      ) {
        Column(
          modifier = Modifier
            .fillMaxWidth()
            .padding(16.dp),
          verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
          Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp)
          ) {
            Box(
              modifier = Modifier
                .size(40.dp)
                .clip(RoundedCornerShape(11.dp))
                .background(SidebarActiveBlue),
              contentAlignment = Alignment.Center
            ) {
              Icon(Icons.Default.UploadFile, contentDescription = null, tint = Color.White, modifier = Modifier.size(20.dp))
            }
            Column(modifier = Modifier.weight(1f)) {
              Text(
                text = "Driver Documents Upload Section",
                fontWeight = FontWeight.ExtraBold,
                fontSize = 15.5.sp,
                color = TextPrimaryDark
              )
              Text(
                text = "Upload and manage Driver Selfie, Driving License (DL), Aadhar Card, and Police Verification / Badge documents.",
                fontSize = 12.sp,
                color = TextSecondarySlate
              )
            }
          }

          if (activeUploadDriver == null) {
            Surface(
              color = Color(0xFFECF3FF),
              shape = RoundedCornerShape(12.dp),
              modifier = Modifier.fillMaxWidth()
            ) {
              Column(
                modifier = Modifier.padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
              ) {
                Text(
                  text = "Add a driver first to upload their Driving License, Aadhar Card, Selfie, and Badge documents.",
                  fontSize = 12.sp,
                  color = TextPrimaryDark,
                  fontWeight = FontWeight.Medium
                )
                Button(
                  onClick = onOpenAddDriver,
                  colors = ButtonDefaults.buttonColors(containerColor = SidebarActiveBlue),
                  shape = RoundedCornerShape(10.dp),
                  modifier = Modifier.testTag("add_driver_for_docs_button")
                ) {
                  Icon(Icons.Default.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                  Spacer(modifier = Modifier.width(6.dp))
                  Text("Add Driver & Upload Documents", fontWeight = FontWeight.Bold, fontSize = 12.5.sp)
                }
              }
            }
          } else {
            Text(
              text = "Select Driver for Document Upload:",
              fontSize = 12.sp,
              fontWeight = FontWeight.Bold,
              color = TextSecondarySlate
            )
            FlowRow(
              horizontalArrangement = Arrangement.spacedBy(8.dp),
              verticalArrangement = Arrangement.spacedBy(6.dp),
              modifier = Modifier.fillMaxWidth()
            ) {
              drivers.forEach { drv ->
                val isSelected = drv.id == activeUploadDriver.id
                FilterChip(
                  selected = isSelected,
                  onClick = { selectedUploadDriverId = drv.id },
                  label = {
                    Text(
                      text = drv.name.ifBlank { "Unnamed Driver" },
                      fontSize = 12.sp,
                      fontWeight = FontWeight.Bold
                    )
                  },
                  colors = FilterChipDefaults.filterChipColors(
                    selectedContainerColor = SidebarActiveBlue,
                    selectedLabelColor = Color.White,
                    containerColor = Color(0xFFECF3FF),
                    labelColor = TextPrimaryDark
                  )
                )
              }
            }

            FlowRow(
              horizontalArrangement = Arrangement.spacedBy(8.dp),
              verticalArrangement = Arrangement.spacedBy(8.dp),
              modifier = Modifier.fillMaxWidth()
            ) {
              Button(
                onClick = {
                  rosterSelfieGalleryLauncher.launch(
                    PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                  )
                },
                colors = ButtonDefaults.buttonColors(containerColor = SidebarActiveBlue),
                shape = RoundedCornerShape(10.dp),
                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp),
                modifier = Modifier.testTag("roster_upload_selfie_button")
              ) {
                Icon(Icons.Default.CameraAlt, contentDescription = null, modifier = Modifier.size(15.dp))
                Spacer(modifier = Modifier.width(6.dp))
                Text("Selfie Photo", fontSize = 12.sp, fontWeight = FontWeight.Bold)
              }
              OutlinedButton(
                onClick = { rosterSelfieCameraLauncher.launch(null) },
                border = BorderStroke(1.dp, SidebarActiveBlue),
                shape = RoundedCornerShape(10.dp),
                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp),
                modifier = Modifier.testTag("roster_camera_selfie_button")
              ) {
                Icon(Icons.Default.CameraAlt, contentDescription = null, tint = SidebarActiveBlue, modifier = Modifier.size(15.dp))
                Spacer(modifier = Modifier.width(6.dp))
                Text("Camera Selfie", fontSize = 12.sp, fontWeight = FontWeight.Bold, color = SidebarActiveBlue)
              }
              OutlinedButton(
                onClick = { rosterDlDocLauncher.launch(arrayOf("application/pdf", "image/*")) },
                border = BorderStroke(1.dp, KpiTealIcon),
                shape = RoundedCornerShape(10.dp),
                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp),
                modifier = Modifier.testTag("roster_upload_dl_button")
              ) {
                Icon(Icons.Default.UploadFile, contentDescription = null, tint = KpiTealIcon, modifier = Modifier.size(15.dp))
                Spacer(modifier = Modifier.width(6.dp))
                Text("Upload DL", fontSize = 12.sp, fontWeight = FontWeight.Bold, color = KpiTealIcon)
              }
              OutlinedButton(
                onClick = { rosterAadharDocLauncher.launch(arrayOf("application/pdf", "image/*")) },
                border = BorderStroke(1.dp, KpiTealIcon),
                shape = RoundedCornerShape(10.dp),
                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp),
                modifier = Modifier.testTag("roster_upload_aadhar_button")
              ) {
                Icon(Icons.Default.UploadFile, contentDescription = null, tint = KpiTealIcon, modifier = Modifier.size(15.dp))
                Spacer(modifier = Modifier.width(6.dp))
                Text("Upload Aadhar", fontSize = 12.sp, fontWeight = FontWeight.Bold, color = KpiTealIcon)
              }
              OutlinedButton(
                onClick = { rosterOtherDocLauncher.launch(arrayOf("application/pdf", "image/*")) },
                border = BorderStroke(1.dp, KpiPurpleIcon),
                shape = RoundedCornerShape(10.dp),
                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp),
                modifier = Modifier.testTag("roster_upload_other_doc_button")
              ) {
                Icon(Icons.Default.UploadFile, contentDescription = null, tint = KpiPurpleIcon, modifier = Modifier.size(15.dp))
                Spacer(modifier = Modifier.width(6.dp))
                Text("Upload Badge / Other", fontSize = 12.sp, fontWeight = FontWeight.Bold, color = KpiPurpleIcon)
              }
            }

            val uploadedDocItems = remember(activeUploadDriver.documentsUploaded) {
              activeUploadDriver.documentsUploaded
                .split(",")
                .map { it.trim() }
                .filter { it.isNotBlank() }
            }
            Surface(
              color = Color(0xFFF5F8FF),
              shape = RoundedCornerShape(12.dp),
              border = BorderStroke(1.dp, CardBorder),
              modifier = Modifier.fillMaxWidth()
            ) {
              Column(
                modifier = Modifier.padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp)
              ) {
                Text(
                  text = "Uploaded Documents for ${activeUploadDriver.name.ifBlank { "Driver" }}:",
                  fontSize = 12.sp,
                  fontWeight = FontWeight.ExtraBold,
                  color = TextPrimaryDark
                )
                if (activeUploadDriver.selfiePhotoUri.isBlank() && uploadedDocItems.isEmpty()) {
                  Text(
                    text = "No documents uploaded yet. Tap any upload button above to attach files.",
                    fontSize = 11.5.sp,
                    color = TextSecondarySlate
                  )
                } else {
                  FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp),
                    modifier = Modifier.fillMaxWidth()
                  ) {
                    if (activeUploadDriver.selfiePhotoUri.isNotBlank()) {
                      Surface(
                        color = KpiGreenBg,
                        shape = RoundedCornerShape(8.dp),
                        border = BorderStroke(1.dp, KpiGreenIcon.copy(alpha = 0.35f))
                      ) {
                        Row(
                          verticalAlignment = Alignment.CenterVertically,
                          modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                        ) {
                          Text(
                            text = activeUploadDriver.selfiePhotoUri,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            color = KpiGreenIcon
                          )
                          Spacer(modifier = Modifier.width(5.dp))
                          Text(
                            text = "×",
                            fontSize = 13.sp,
                            fontWeight = FontWeight.ExtraBold,
                            color = KpiRedIcon,
                            modifier = Modifier.clickable {
                              onUpdateDriverDocuments(activeUploadDriver, "", activeUploadDriver.documentsUploaded)
                            }
                          )
                        }
                      }
                    }
                    uploadedDocItems.forEach { docLabel ->
                      Surface(
                        color = Color(0xFFECF3FF),
                        shape = RoundedCornerShape(8.dp),
                        border = BorderStroke(1.dp, SidebarActiveBlue.copy(alpha = 0.3f))
                      ) {
                        Row(
                          verticalAlignment = Alignment.CenterVertically,
                          modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                        ) {
                          Text(
                            text = docLabel,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            color = SidebarActiveBlue
                          )
                          Spacer(modifier = Modifier.width(5.dp))
                          Text(
                            text = "×",
                            fontSize = 13.sp,
                            fontWeight = FontWeight.ExtraBold,
                            color = KpiRedIcon,
                            modifier = Modifier.clickable {
                              val remaining = uploadedDocItems.filterNot { it == docLabel }.joinToString(", ")
                              onUpdateDriverDocuments(activeUploadDriver, activeUploadDriver.selfiePhotoUri, remaining)
                            }
                          )
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }

      if (drivers.isEmpty()) {
        EmptyModuleCard("No saved drivers yet. Tap 'Add Driver' to add a driver.")
      } else {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
          drivers.forEach { d ->
            Card(
              shape = RoundedCornerShape(18.dp),
              colors = CardDefaults.cardColors(containerColor = CardSurface),
              border = BorderStroke(1.dp, CardBorder),
              elevation = CardDefaults.cardElevation(defaultElevation = 3.dp),
              modifier = Modifier.fillMaxWidth()
            ) {
              Column(
                modifier = Modifier
                  .fillMaxWidth()
                  .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
              ) {
                Row(
                  modifier = Modifier.fillMaxWidth(),
                  horizontalArrangement = Arrangement.SpaceBetween,
                  verticalAlignment = Alignment.CenterVertically
                ) {
                  Row(
                    modifier = Modifier.weight(1f),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                  ) {
                    Box(
                      modifier = Modifier
                        .size(38.dp)
                        .clip(RoundedCornerShape(10.dp))
                        .background(SidebarActiveBlue),
                      contentAlignment = Alignment.Center
                    ) {
                      Icon(Icons.Default.Badge, contentDescription = null, tint = Color.White, modifier = Modifier.size(20.dp))
                    }
                    Column(modifier = Modifier.weight(1f)) {
                      Text(
                        text = d.name.ifBlank { "Unnamed Driver" },
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 15.sp,
                        color = TextPrimaryDark
                      )
                      Text(
                        text = "Phone: ${d.phone.ifBlank { "N/A" }} • ${d.address.ifBlank { "Address not set" }}",
                        fontSize = 12.sp,
                        color = TextSecondarySlate
                      )
                    }
                  }
                  Surface(
                    color = when (d.status) {
                      "Available" -> KpiGreenBg
                      "On Trip" -> KpiBlueBg
                      else -> KpiAmberBg
                    },
                    shape = RoundedCornerShape(8.dp),
                    modifier = Modifier.clickable { onCycleDriverStatus(d) }
                  ) {
                    Text(
                      text = "${d.status} ↻",
                      color = when (d.status) {
                        "Available" -> KpiGreenIcon
                        "On Trip" -> KpiBlueIcon
                        else -> KpiAmberIcon
                      },
                      fontSize = 11.sp,
                      fontWeight = FontWeight.Bold,
                      modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                    )
                  }
                }

                Surface(
                  color = Color(0xFFECF3FF),
                  shape = RoundedCornerShape(12.dp),
                  modifier = Modifier.fillMaxWidth()
                ) {
                  Column(
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                    verticalArrangement = Arrangement.spacedBy(4.dp)
                  ) {
                    Text(
                      text = "DL No: ${d.licenseNumber.ifBlank { "N/A" }} • Aadhar: ${d.aadharNumber.ifBlank { "Not specified" }}",
                      fontSize = 12.sp,
                      color = TextPrimaryDark,
                      fontWeight = FontWeight.Bold
                    )
                    Text(
                      text = "Selfie: ${d.selfiePhotoUri.ifBlank { "Not uploaded" }}",
                      fontSize = 12.sp,
                      color = KpiTealIcon,
                      fontWeight = FontWeight.Bold
                    )
                    Text(
                      text = "Documents: ${d.documentsUploaded.ifBlank { "No documents uploaded" }}",
                      fontSize = 12.sp,
                      color = SidebarActiveBlue
                    )
                    if (d.assignedVehicle.isNotBlank()) {
                      Text(
                        text = "Assigned Vehicle: ${d.assignedVehicle} (${d.vehicleCategory.ifBlank { "Sedan" }})",
                        fontSize = 12.sp,
                        color = TextSecondarySlate
                      )
                    }
                  }
                }

                Row(
                  modifier = Modifier.fillMaxWidth(),
                  horizontalArrangement = Arrangement.End,
                  verticalAlignment = Alignment.CenterVertically
                ) {
                  OutlinedButton(
                    onClick = { selectedUploadDriverId = d.id },
                    border = BorderStroke(1.dp, KpiTealIcon),
                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp),
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.testTag("select_driver_for_upload_${d.id}")
                  ) {
                    Icon(Icons.Default.UploadFile, contentDescription = null, tint = KpiTealIcon, modifier = Modifier.size(13.dp))
                    Spacer(modifier = Modifier.width(5.dp))
                    Text("Upload Docs", fontSize = 12.sp, color = KpiTealIcon, fontWeight = FontWeight.Bold)
                  }
                  Spacer(modifier = Modifier.width(6.dp))
                  OutlinedButton(
                    onClick = { onEditDriver(d) },
                    border = BorderStroke(1.dp, Color(0xFFBFD6F6)),
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                    shape = RoundedCornerShape(10.dp)
                  ) {
                    Icon(Icons.Default.Edit, contentDescription = null, tint = SidebarActiveBlue, modifier = Modifier.size(13.dp))
                    Spacer(modifier = Modifier.width(5.dp))
                    Text("Edit Driver", fontSize = 12.sp, color = TextPrimaryDark, fontWeight = FontWeight.Bold)
                  }
                  Spacer(modifier = Modifier.width(6.dp))
                  IconButton(onClick = { onDeleteDriver(d.id) }, modifier = Modifier.size(34.dp)) {
                    Icon(Icons.Default.DeleteOutline, contentDescription = "Delete Driver", tint = KpiRedIcon)
                  }
                }
              }
            }
          }
        }
      }
    }

    CrmSection.TRIP_EXPENSES -> {
      CrmModuleSectionHeader(
        title = "Trip Details and Trip Expenses",
        subtitle = "Fuel, highway tolls, state permits, driver bata, and net operating profit per trip.",
        actionLabel = "Log New Trip",
        onActionClick = onOpenNewBooking,
        onBackToDashboard = onBackToDashboard
      )
      if (bookings.isEmpty()) {
        EmptyModuleCard("No saved trips logged yet.")
      } else {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
          bookings.forEach { b ->
            val tripExpTotal = b.calculatedTripExpenses()
            val netMargin = b.totalAmount - tripExpTotal - b.gstAmount
            Card(
              shape = RoundedCornerShape(18.dp),
              colors = CardDefaults.cardColors(containerColor = CardSurface),
              border = BorderStroke(1.dp, CardBorder),
              elevation = CardDefaults.cardElevation(defaultElevation = 3.dp),
              modifier = Modifier.fillMaxWidth()
            ) {
              Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(
                  modifier = Modifier.fillMaxWidth(),
                  horizontalArrangement = Arrangement.SpaceBetween,
                  verticalAlignment = Alignment.CenterVertically
                ) {
                  Row(
                    modifier = Modifier.weight(1f),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                  ) {
                    Box(
                      modifier = Modifier
                        .size(38.dp)
                        .clip(RoundedCornerShape(10.dp))
                        .background(SidebarActiveBlue),
                      contentAlignment = Alignment.Center
                    ) {
                      Icon(Icons.Default.DirectionsCar, contentDescription = null, tint = Color.White, modifier = Modifier.size(20.dp))
                    }
                    Column(modifier = Modifier.weight(1f)) {
                      Text("${b.pickupLocation} → ${b.dropLocation} • ${b.tripPackage.ifBlank { "One-Way Cab" }}", fontWeight = FontWeight.ExtraBold, fontSize = 15.sp, color = TextPrimaryDark)
                      Text(
                        "Driver: ${b.driverName} • ${b.vehicleNumber} • ${b.distanceKm} km",
                        fontSize = 12.sp,
                        color = TextSecondarySlate
                      )
                      if (b.customerAddress.isNotBlank()) {
                        Text(
                          "Customer Address: ${b.customerAddress}",
                          fontSize = 11.5.sp,
                          color = TextSecondarySlate
                        )
                      }
                    }
                  }
                  Spacer(modifier = Modifier.width(8.dp))
                  OutlinedButton(
                    onClick = { onEditTripExpenses(b) },
                    border = BorderStroke(1.dp, Color(0xFFBFD6F6)),
                    shape = RoundedCornerShape(10.dp),
                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp)
                  ) {
                    Icon(Icons.Default.Edit, contentDescription = null, tint = SidebarActiveBlue, modifier = Modifier.size(13.dp))
                    Spacer(modifier = Modifier.width(4.dp))
                    Text("Edit Expenses", fontSize = 11.5.sp, color = TextPrimaryDark, fontWeight = FontWeight.Bold)
                  }
                }
                Surface(
                  color = Color(0xFFECF3FF),
                  shape = RoundedCornerShape(12.dp),
                  modifier = Modifier.fillMaxWidth()
                ) {
                  Column(
                    modifier = Modifier
                      .fillMaxWidth()
                      .padding(horizontal = 12.dp, vertical = 10.dp),
                    verticalArrangement = Arrangement.spacedBy(5.dp)
                  ) {
                    Row(
                      modifier = Modifier.fillMaxWidth(),
                      horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                      Text("Billed: ${formatInr(b.totalAmount)}", fontSize = 13.sp, fontWeight = FontWeight.Bold, color = TextPrimaryDark)
                      Text("Expenses: ${formatInr(tripExpTotal)}", fontSize = 13.sp, fontWeight = FontWeight.Bold, color = KpiOrangeIcon)
                      Text(
                        "Net: ${formatInr(netMargin)}",
                        fontSize = 13.sp,
                        fontWeight = FontWeight.ExtraBold,
                        color = KpiGreenIcon
                      )
                    }
                    val breakdownLine = "Fuel: ${formatInr(b.fuelExpense)} • Driver Bata: ${formatInr(b.driverBata)} • Toll Gate: ${formatInr(b.tollExpense)} • Parking: ${formatInr(b.parkingExpense)} • Other: ${formatInr(b.otherExpense)}"
                    Text(
                      text = breakdownLine,
                      fontSize = 11.sp,
                      color = TextSecondarySlate
                    )
                    if (b.expenseNotes.isNotBlank()) {
                      Text(
                        text = "Note: ${b.expenseNotes}",
                        fontSize = 11.sp,
                        color = TextSecondarySlate
                      )
                    }
                  }
                }
              }
            }
          }
        }
      }
    }

    CrmSection.PAYMENTS -> {
      var selectedPaymentFilter by remember { mutableStateOf("All") }

      val totalAmount = payments.sumOf { it.amount }
      val paidRecords = payments.filter { it.paymentStatus == "Paid" }
      val pendingRecords = payments.filter { it.paymentStatus != "Paid" }
      val totalPaid = paidRecords.sumOf { it.amount }
      val totalPending = pendingRecords.sumOf { it.amount }

      val categories = listOf(
        "EMI Payment",
        "Other Payments",
        "Vehicle Expenses",
        "Maintenance Expenses",
        "Office / Business Expenses",
        "Other Operational Expenses",
        "Salaries",
        "Rent",
        "Maintenance",
        "Advance",
        "Food & Beverages"
      )

      val filteredPayments = remember(payments, selectedPaymentFilter) {
        when (selectedPaymentFilter) {
          "All" -> payments
          "Paid" -> payments.filter { it.paymentStatus == "Paid" }
          "Pending" -> payments.filter { it.paymentStatus != "Paid" }
          else -> payments.filter { it.paymentCategory.equals(selectedPaymentFilter, ignoreCase = true) }
        }
      }

      CrmModuleSectionHeader(
        title = "Payments",
        subtitle = "Record EMI Payments, Other Payments, Vehicle, Maintenance, Office/Business & Operational Expenses (auto-synced to Expense History).",
        actionLabel = "Add Payment",
        onActionClick = onOpenAddPayment,
        onBackToDashboard = onBackToDashboard
      )

      // Payments Summary & Category Breakdown Card
      Card(
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(containerColor = CardSurface),
        border = BorderStroke(1.dp, CardBorder),
        elevation = CardDefaults.cardElevation(defaultElevation = 3.dp),
        modifier = Modifier.fillMaxWidth()
      ) {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
          Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp)
          ) {
            Box(
              modifier = Modifier
                .size(38.dp)
                .clip(RoundedCornerShape(10.dp))
                .background(KpiGreenIcon),
              contentAlignment = Alignment.Center
            ) {
              Icon(Icons.Default.Payments, contentDescription = null, tint = Color.White, modifier = Modifier.size(20.dp))
            }
            Column(modifier = Modifier.weight(1f)) {
              Text("Payments Summary", fontWeight = FontWeight.ExtraBold, fontSize = 15.sp, color = TextPrimaryDark)
              Text(
                "${payments.size} Entries (${paidRecords.size} Paid • ${pendingRecords.size} Pending)",
                fontSize = 12.sp,
                color = TextSecondarySlate
              )
            }
          }

          Surface(
            color = Color(0xFFECF3FF),
            shape = RoundedCornerShape(12.dp),
            modifier = Modifier.fillMaxWidth()
          ) {
            Column(
              modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 12.dp, vertical = 10.dp),
              verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
              TaxRow("Total Payments", formatInr(totalAmount), isBold = true)
              TaxRow("Paid", formatInr(totalPaid), isBold = true, color = KpiGreenIcon)
              TaxRow("Pending", formatInr(totalPending), isBold = true, color = KpiOrangeIcon)
            }
          }

          Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Text("Category Breakdown", fontWeight = FontWeight.Bold, fontSize = 12.5.sp, color = TextSecondarySlate)
            FlowRow(
              horizontalArrangement = Arrangement.spacedBy(8.dp),
              verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
              categories.forEach { cat ->
                val catItems = payments.filter { it.paymentCategory.equals(cat, ignoreCase = true) }
                val catSum = catItems.sumOf { it.amount }
                Surface(
                  color = Color(0xFFF8FAFC),
                  shape = RoundedCornerShape(10.dp),
                  border = BorderStroke(1.dp, CardBorder)
                ) {
                  Column(modifier = Modifier.padding(horizontal = 10.dp, vertical = 7.dp)) {
                    Text("$cat (${catItems.size})", fontSize = 11.sp, color = TextSecondarySlate, fontWeight = FontWeight.SemiBold)
                    Text(formatInr(catSum), fontSize = 13.sp, color = TextPrimaryDark, fontWeight = FontWeight.ExtraBold)
                  }
                }
              }
            }
          }
        }
      }

      Spacer(modifier = Modifier.height(12.dp))

      // Filter Chips
      val filterOptions = listOf("All", "Paid", "Pending") + categories
      FlowRow(
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
        modifier = Modifier.fillMaxWidth()
      ) {
        filterOptions.forEach { option ->
          val isSelected = selectedPaymentFilter == option
          Surface(
            color = if (isSelected) SidebarActiveBlue else CardSurface,
            shape = RoundedCornerShape(20.dp),
            border = BorderStroke(1.dp, if (isSelected) SidebarActiveBlue else CardBorder),
            modifier = Modifier
              .clip(RoundedCornerShape(20.dp))
              .clickable { selectedPaymentFilter = option }
              .testTag("payment_filter_${option.lowercase().replace(" ", "_").replace("&", "and")}")
          ) {
            Text(
              text = option,
              color = if (isSelected) Color.White else TextPrimaryDark,
              fontSize = 12.sp,
              fontWeight = FontWeight.Bold,
              modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp)
            )
          }
        }
      }

      Spacer(modifier = Modifier.height(12.dp))

      if (filteredPayments.isEmpty()) {
        EmptyModuleCard("No payment records yet. Tap 'Add Payment' to log EMI Payment, Salaries, Rent, Maintenance, Advance, or Food & Beverages.")
      } else {
        val paymentBookingsById = remember(bookings) { bookings.associateBy { it.id } }
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
          filteredPayments.forEach { p ->
            val isPaid = p.paymentStatus == "Paid"
            val linkedBooking = p.bookingId.takeIf { it.isNotBlank() }?.let { paymentBookingsById[it] }
            Card(
              shape = RoundedCornerShape(18.dp),
              colors = CardDefaults.cardColors(containerColor = CardSurface),
              border = BorderStroke(1.dp, CardBorder),
              elevation = CardDefaults.cardElevation(defaultElevation = 3.dp),
              modifier = Modifier.fillMaxWidth()
            ) {
              Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(
                  modifier = Modifier.fillMaxWidth(),
                  horizontalArrangement = Arrangement.SpaceBetween,
                  verticalAlignment = Alignment.CenterVertically
                ) {
                  Row(
                    modifier = Modifier.weight(1f),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                  ) {
                    Box(
                      modifier = Modifier
                        .size(38.dp)
                        .clip(RoundedCornerShape(10.dp))
                        .background(if (isPaid) KpiGreenIcon else KpiOrangeIcon),
                      contentAlignment = Alignment.Center
                    ) {
                      Icon(Icons.Default.Payments, contentDescription = null, tint = Color.White, modifier = Modifier.size(20.dp))
                    }
                    Column(modifier = Modifier.weight(1f)) {
                      Text(
                        text = buildString {
                          if (p.paidTo.isNotBlank()) {
                            append(p.paidTo)
                            append(" — ")
                          }
                          append(p.paymentCategory)
                        },
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 15.sp,
                        color = TextPrimaryDark
                      )
                      Text(
                        "Date: ${formatToDdMmYyyy(p.paymentDate)} • Mode: ${p.paymentChannel.ifBlank { "UPI" }}",
                        fontSize = 12.sp,
                        color = TextSecondarySlate
                      )
                      if (p.recipientPhone.isNotBlank()) {
                        Text("Phone: ${p.recipientPhone}", fontSize = 11.5.sp, color = TextSecondarySlate)
                      }
                      if (p.paymentNotes.isNotBlank()) {
                        Text(
                          "Payment Notes: ${p.paymentNotes}",
                          fontSize = 12.sp,
                          color = TextPrimaryDark,
                          fontWeight = FontWeight.Medium
                        )
                      }
                      if (p.referenceNumber.isNotBlank()) {
                        Text("Ref No: ${p.referenceNumber}", fontSize = 11.5.sp, color = TextSecondarySlate)
                      }
                      if (linkedBooking != null) {
                        Text(
                          text = "Linked Trip: ${linkedBooking.customerName.ifBlank { "Customer" }} • ${linkedBooking.pickupLocation} → ${linkedBooking.dropLocation} (${formatToDdMmYyyy(linkedBooking.tripDate)})",
                          fontSize = 11.5.sp,
                          fontWeight = FontWeight.SemiBold,
                          color = SidebarActiveBlue
                        )
                      }
                    }
                  }
                  Spacer(modifier = Modifier.width(8.dp))
                  Surface(
                    color = if (isPaid) KpiGreenBg else KpiAmberBg,
                    shape = RoundedCornerShape(8.dp),
                    modifier = Modifier
                      .clip(RoundedCornerShape(8.dp))
                      .clickable { onTogglePaymentRecord(p) }
                      .testTag("payment_status_badge_${p.id}")
                  ) {
                    Text(
                      text = if (isPaid) "PAID ↻" else "PENDING ↻",
                      color = if (isPaid) KpiGreenIcon else KpiAmberIcon,
                      fontSize = 11.sp,
                      fontWeight = FontWeight.Bold,
                      modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                    )
                  }
                }

                Surface(
                  color = Color(0xFFECF3FF),
                  shape = RoundedCornerShape(12.dp),
                  modifier = Modifier.fillMaxWidth()
                ) {
                  Row(
                    modifier = Modifier
                      .fillMaxWidth()
                      .padding(horizontal = 12.dp, vertical = 10.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                  ) {
                    Text(
                      text = "${if (isPaid) "Paid" else "Pending"}: ${formatInr(p.amount)}",
                      fontWeight = FontWeight.ExtraBold,
                      fontSize = 15.sp,
                      color = if (isPaid) KpiGreenIcon else KpiOrangeIcon
                    )
                    Surface(
                      color = Color.White,
                      shape = RoundedCornerShape(8.dp),
                      border = BorderStroke(1.dp, CardBorder)
                    ) {
                      Text(
                        text = p.paymentCategory,
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Bold,
                        color = SidebarActiveBlue,
                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                      )
                    }
                  }
                }

                FlowRow(
                  horizontalArrangement = Arrangement.spacedBy(6.dp),
                  verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                  Button(
                    onClick = { onTogglePaymentRecord(p) },
                    colors = ButtonDefaults.buttonColors(
                      containerColor = if (isPaid) KpiOrangeIcon else KpiGreenIcon
                    ),
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.testTag("toggle_payment_button_${p.id}")
                  ) {
                    Text(
                      text = if (isPaid) "Mark Pending" else "Mark Paid",
                      fontSize = 12.sp,
                      fontWeight = FontWeight.Bold,
                      color = Color.White
                    )
                  }
                  OutlinedButton(
                    onClick = { onEditPayment(p) },
                    border = BorderStroke(1.dp, Color(0xFFBFD6F6)),
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.testTag("edit_payment_button_${p.id}")
                  ) {
                    Icon(Icons.Default.Edit, contentDescription = null, tint = SidebarActiveBlue, modifier = Modifier.size(13.dp))
                    Spacer(modifier = Modifier.width(5.dp))
                    Text("Edit", fontSize = 12.sp, color = TextPrimaryDark, fontWeight = FontWeight.Bold)
                  }
                  OutlinedButton(
                    onClick = { onDeletePaymentRecord(p.id) },
                    border = BorderStroke(1.dp, KpiRedIcon.copy(alpha = 0.4f)),
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.testTag("delete_payment_button_${p.id}")
                  ) {
                    Icon(Icons.Default.DeleteOutline, contentDescription = null, tint = KpiRedIcon, modifier = Modifier.size(13.dp))
                    Spacer(modifier = Modifier.width(4.dp))
                    Text("Delete", fontSize = 12.sp, color = KpiRedIcon, fontWeight = FontWeight.Bold)
                  }
                }
              }
            }
          }
        }
      }
    }

    CrmSection.CUSTOMERS_ACCOUNTS -> {
      // Combine saved Customer Data with any unlinked bookings using the exact 3-condition matching logic
      val mergedCustomers = remember(customers, bookings) {
        val result = mutableListOf<Customer>()

        customers.forEach { c ->
          val matchingBookings = bookings.filter { bookingMatchesCustomer(it, c) }
          val resolvedAddress = c.address.ifBlank {
            matchingBookings.firstOrNull { it.customerAddress.isNotBlank() }?.customerAddress ?: ""
          }
          val resolvedPhone = c.phone.ifBlank {
            matchingBookings.firstOrNull { it.customerPhone.isNotBlank() }?.customerPhone ?: ""
          }
          val resolvedTrips = maxOf(c.totalBookings, matchingBookings.size.toLong())
          val resolvedBilled = maxOf(
            c.totalBilled,
            matchingBookings.filter { !it.tripStatus.equals("Cancelled", ignoreCase = true) }.sumOf { it.totalAmount }
          )
          result.add(
            c.copy(
              address = resolvedAddress,
              phone = resolvedPhone,
              totalBookings = resolvedTrips,
              totalBilled = resolvedBilled
            )
          )
        }

        bookings.forEach { b ->
          if (b.customerName.isBlank()) return@forEach
          val matchedIdx = result.indexOfFirst { existing ->
            findMatchingCustomer(listOf(existing), b.customerName, b.customerAddress, b.customerPhone) != null
          }
          if (matchedIdx == -1) {
            result.add(
              Customer(
                id = "booking_cust_${b.id}",
                name = b.customerName.trim(),
                address = b.customerAddress.trim(),
                phone = b.customerPhone.trim(),
                email = "",
                companyName = b.companyName.trim(),
                gstin = "",
                totalBookings = 1L,
                totalBilled = if (!b.tripStatus.equals("Cancelled", ignoreCase = true)) b.totalAmount else 0L,
                pendingBalance = if (!b.tripStatus.equals("Cancelled", ignoreCase = true) && b.paymentStatus != "Paid") b.totalAmount else 0L
              )
            )
          } else if (result[matchedIdx].id.startsWith("booking_cust_")) {
            val prev = result[matchedIdx]
            result[matchedIdx] = prev.copy(
              address = prev.address.ifBlank { b.customerAddress.trim() },
              phone = prev.phone.ifBlank { b.customerPhone.trim() },
              companyName = prev.companyName.ifBlank { b.companyName.trim() },
              totalBookings = prev.totalBookings + 1L,
              totalBilled = prev.totalBilled + if (!b.tripStatus.equals("Cancelled", ignoreCase = true)) b.totalAmount else 0L,
              pendingBalance = prev.pendingBalance + if (!b.tripStatus.equals("Cancelled", ignoreCase = true) && b.paymentStatus != "Paid") b.totalAmount else 0L
            )
          }
        }
        result
      }

      var showCustomersViewDialog by remember { mutableStateOf(false) }
      var showCustomerPdfDialog by remember { mutableStateOf(false) }
      var activeCustomerForDialog by remember { mutableStateOf<Customer?>(null) }
      var showInlineCustomersView by remember { mutableStateOf(false) }

      CrmModuleSectionHeader(
        title = "Customer Data",
        subtitle = "Saved customer details: Customer Name, Address, Mobile Number, and Total Trips.",
        actionLabel = "Add Customer",
        onActionClick = onOpenAddCustomer,
        onBackToDashboard = onBackToDashboard
      )

      // Customer Data Options Card: Show Customers Data View & Download PDF (Stacked Up and Down)
      Card(
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(containerColor = CardSurface),
        border = BorderStroke(1.dp, CardBorder),
        elevation = CardDefaults.cardElevation(defaultElevation = 3.dp),
        modifier = Modifier
          .fillMaxWidth()
          .padding(bottom = 12.dp)
      ) {
        Column(
          modifier = Modifier
            .fillMaxWidth()
            .padding(14.dp),
          verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
          Button(
            onClick = {
              activeCustomerForDialog = null
              showInlineCustomersView = !showInlineCustomersView
              showCustomersViewDialog = true
            },
            colors = ButtonDefaults.buttonColors(containerColor = SidebarActiveBlue),
            shape = RoundedCornerShape(10.dp),
            modifier = Modifier
              .fillMaxWidth()
              .testTag("show_customers_data_view_button")
          ) {
            Icon(Icons.Default.Person, contentDescription = null, modifier = Modifier.size(16.dp))
            Spacer(modifier = Modifier.width(8.dp))
            Text("Show Customers Data View", fontWeight = FontWeight.Bold, color = Color.White)
          }

          Button(
            onClick = {
              activeCustomerForDialog = null
              showCustomerPdfDialog = true
            },
            colors = ButtonDefaults.buttonColors(containerColor = NewBookingGreen),
            shape = RoundedCornerShape(10.dp),
            modifier = Modifier
              .fillMaxWidth()
              .testTag("download_customers_pdf_button")
          ) {
            Icon(Icons.Default.PictureAsPdf, contentDescription = null, modifier = Modifier.size(16.dp))
            Spacer(modifier = Modifier.width(8.dp))
            Text("Download PDF", fontWeight = FontWeight.Bold, color = Color.White)
          }
        }
      }

      if (showInlineCustomersView && mergedCustomers.isNotEmpty()) {
        Card(
          shape = RoundedCornerShape(18.dp),
          colors = CardDefaults.cardColors(containerColor = Color(0xFFECF3FF)),
          border = BorderStroke(1.dp, SidebarActiveBlue.copy(alpha = 0.35f)),
          elevation = CardDefaults.cardElevation(defaultElevation = 2.dp),
          modifier = Modifier
            .fillMaxWidth()
            .padding(bottom = 12.dp)
        ) {
          Column(
            modifier = Modifier
              .fillMaxWidth()
              .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
          ) {
            Text(
              text = "Customers Data View Summary (${mergedCustomers.size} Saved Records)",
              fontWeight = FontWeight.ExtraBold,
              fontSize = 14.sp,
              color = SidebarActiveBlue
            )
            HorizontalDivider(color = CardBorder)
            mergedCustomers.forEachIndexed { idx, cust ->
              Text(
                text = "${idx + 1}. ${cust.name} • Mobile: ${cust.phone.ifBlank { "N/A" }} • Address: ${cust.address.ifBlank { cust.companyName.ifBlank { "N/A" } }} • Total Trips: ${cust.totalBookings}",
                fontSize = 12.sp,
                fontWeight = FontWeight.Bold,
                color = TextPrimaryDark
              )
            }
          }
        }
      }

      if (mergedCustomers.isEmpty()) {
        EmptyModuleCard("No saved customer records yet. Save a booking or tap 'Add Customer'.")
      } else {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
          mergedCustomers.forEach { c ->
            Card(
              shape = RoundedCornerShape(18.dp),
              colors = CardDefaults.cardColors(containerColor = CardSurface),
              border = BorderStroke(1.dp, CardBorder),
              elevation = CardDefaults.cardElevation(defaultElevation = 3.dp),
              modifier = Modifier.fillMaxWidth()
            ) {
              Column(
                modifier = Modifier
                  .fillMaxWidth()
                  .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
              ) {
                Row(
                  modifier = Modifier.fillMaxWidth(),
                  verticalAlignment = Alignment.CenterVertically,
                  horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                  Box(
                    modifier = Modifier
                      .size(38.dp)
                      .clip(RoundedCornerShape(10.dp))
                      .background(SidebarActiveBlue),
                    contentAlignment = Alignment.Center
                  ) {
                    Icon(Icons.Default.Person, contentDescription = null, tint = Color.White, modifier = Modifier.size(20.dp))
                  }
                  Column(modifier = Modifier.weight(1f)) {
                    Text(
                      text = c.name,
                      fontWeight = FontWeight.ExtraBold,
                      fontSize = 15.5.sp,
                      color = TextPrimaryDark
                    )
                    if (c.companyName.isNotBlank()) {
                      Text(
                        text = c.companyName,
                        fontSize = 12.sp,
                        color = TextSecondarySlate
                      )
                    }
                  }
                  StatusBadge(
                    text = "${c.totalBookings} Trips",
                    bg = Color(0xFFECF3FF),
                    fg = SidebarActiveBlue
                  )
                }

                Surface(
                  color = Color(0xFFECF3FF),
                  shape = RoundedCornerShape(12.dp),
                  modifier = Modifier.fillMaxWidth()
                ) {
                  Column(
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                    verticalArrangement = Arrangement.spacedBy(3.dp)
                  ) {
                    Text(
                      text = "Address: ${c.address.ifBlank { c.companyName.ifBlank { "N/A" } }}",
                      fontSize = 12.sp,
                      color = TextSecondarySlate
                    )
                    Text(
                      text = "Mobile Number: ${c.phone.ifBlank { "N/A" }}",
                      fontSize = 12.5.sp,
                      color = TextPrimaryDark,
                      fontWeight = FontWeight.Bold
                    )
                  }
                }

                @OptIn(ExperimentalLayoutApi::class)
                FlowRow(
                  horizontalArrangement = Arrangement.spacedBy(8.dp),
                  verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                  OutlinedButton(
                    onClick = {
                      activeCustomerForDialog = c
                      showCustomersViewDialog = true
                    },
                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp),
                    shape = RoundedCornerShape(10.dp),
                    border = BorderStroke(1.dp, Color(0xFFBFD6F6)),
                    modifier = Modifier.testTag("view_customer_${c.id}")
                  ) {
                    Icon(Icons.Default.Person, contentDescription = null, tint = SidebarActiveBlue, modifier = Modifier.size(13.dp))
                    Spacer(modifier = Modifier.width(4.dp))
                    Text("Customers Data View", fontSize = 11.5.sp, fontWeight = FontWeight.Bold, color = SidebarActiveBlue)
                  }
                  OutlinedButton(
                    onClick = {
                      activeCustomerForDialog = c
                      showCustomerPdfDialog = true
                    },
                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp),
                    shape = RoundedCornerShape(10.dp),
                    border = BorderStroke(1.dp, KpiGreenIcon.copy(alpha = 0.5f)),
                    modifier = Modifier.testTag("pdf_customer_${c.id}")
                  ) {
                    Icon(Icons.Default.PictureAsPdf, contentDescription = null, tint = KpiGreenIcon, modifier = Modifier.size(13.dp))
                    Spacer(modifier = Modifier.width(4.dp))
                    Text("Download PDF", fontSize = 11.5.sp, fontWeight = FontWeight.Bold, color = KpiGreenIcon)
                  }
                  OutlinedButton(
                    onClick = { onEditCustomer(c) },
                    border = BorderStroke(1.dp, Color(0xFFBFD6F6)),
                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp),
                    shape = RoundedCornerShape(10.dp)
                  ) {
                    Icon(Icons.Default.Edit, contentDescription = null, tint = SidebarActiveBlue, modifier = Modifier.size(13.dp))
                    Spacer(modifier = Modifier.width(4.dp))
                    Text("Edit", fontSize = 11.5.sp, color = TextPrimaryDark, fontWeight = FontWeight.Bold)
                  }
                  OutlinedButton(
                    onClick = { onDeleteCustomer(c) },
                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp),
                    shape = RoundedCornerShape(10.dp),
                    border = BorderStroke(1.dp, KpiRedIcon.copy(alpha = 0.5f)),
                    modifier = Modifier.testTag("delete_customer_${c.id}")
                  ) {
                    Icon(
                      Icons.Default.DeleteOutline,
                      contentDescription = "Delete Customer",
                      tint = KpiRedIcon,
                      modifier = Modifier.size(14.dp)
                    )
                    Spacer(modifier = Modifier.width(4.dp))
                    Text("Delete", fontSize = 11.5.sp, fontWeight = FontWeight.Bold, color = KpiRedIcon)
                  }
                }
              }
            }
          }
        }
      }

      if (showCustomersViewDialog) {
        CustomersDataViewDialog(
          customers = mergedCustomers,
          bookings = bookings,
          selectedCustomer = activeCustomerForDialog,
          onDownloadPdf = { targetCust ->
            activeCustomerForDialog = targetCust
            showCustomerPdfDialog = true
          },
          onDismiss = { showCustomersViewDialog = false }
        )
      }

      if (showCustomerPdfDialog) {
        CustomerDataPdfDownloadDialog(
          customers = mergedCustomers,
          bookings = bookings,
          agencyName = agencyName,
          agencyGstin = agencyGstin,
          selectedCustomer = activeCustomerForDialog,
          onDismiss = { showCustomerPdfDialog = false }
        )
      }
    }

    CrmSection.REPORTS_EXPORT, CrmSection.EARNINGS_HISTORY -> {
      val context = LocalContext.current
      val coroutineScope = rememberCoroutineScope()
      // 0 = All (Revenue, Expenses & Profits), 1 = Revenue History, 2 = Expenses History, 3 = Profits History
      var selectedReportTab by remember { mutableStateOf(0) }
      // Expense History category filter: "ALL", "TRIP", "OTHER_MAIN", "EMI", "OTHER_PAYMENTS", "OPERATIONAL", "VEHICLE", "MAINTENANCE", "OFFICE", "OTHER_OPER"
      var selectedExpenseCategoryFilter by remember { mutableStateOf("ALL") }
      var activePdfReportType by remember { mutableStateOf<String?>(null) }
      var reportFromDate by remember { mutableStateOf("") }
      var reportToDate by remember { mutableStateOf("") }
      var excelExportStatus by remember { mutableStateOf<String?>(null) }

      val valid = filterBookingsByDateRange(
        bookings = bookings.filter { it.tripStatus != "Cancelled" },
        fromDate = reportFromDate,
        toDate = reportToDate
      )
      val filteredPayments = filterPaymentsByDateRange(
        payments = payments,
        fromDate = reportFromDate,
        toDate = reportToDate
      )
      val financialSummary = computeCategoryFinancialSummary(
        bookings = valid,
        payments = filteredPayments,
        vehicles = vehicles,
        allBookingsForLinking = bookings
      )
      val totalRevenue = financialSummary.totalTripRevenue
      val realizedRevenue = financialSummary.realizedRevenue
      val pendingRevenue = financialSummary.pendingRevenue
      val totalTripExpenses = financialSummary.totalTripExpenses
      val totalEmiExpenses = financialSummary.emiExpenses
      val totalOtherPayments = financialSummary.otherPaymentsTotal
      val totalOperationalExpenses = financialSummary.operationalExpensesTotal
      val totalOtherExpenses = financialSummary.totalOtherExpenses
      val grandTotalExpenses = financialSummary.grandTotalExpenses
      val totalGstCollected = financialSummary.totalGstCollected
      val totalNetProfit = financialSummary.netProfit

      val saveExcelLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.CreateDocument("application/vnd.ms-excel")
      ) { destUri ->
        if (destUri != null) {
          coroutineScope.launch {
            writeCategoryFinancialExcelToUri(
              context = context,
              destUri = destUri,
              bookings = bookings,
              payments = payments,
              vehicles = vehicles,
              agencyName = agencyName,
              agencyGstin = agencyGstin,
              fromDate = reportFromDate,
              toDate = reportToDate
            ).fold(
              onSuccess = { excelExportStatus = "Excel report (.xls) saved successfully." },
              onFailure = { err -> excelExportStatus = err.localizedMessage ?: "Failed to save Excel report." }
            )
          }
        }
      }

      val sedanSum = valid.filter {
        it.vehicleCategory.equals("Sedan", ignoreCase = true) ||
          it.vehicleCategory.equals("Sedans", ignoreCase = true)
      }.sumOf { it.totalAmount }
      val byCategory = listOf(
        "Sedan" to sedanSum,
        "Compact SUVs" to valid.filter { it.vehicleCategory == "Compact SUVs" }.sumOf { it.totalAmount },
        "SUVs" to valid.filter { it.vehicleCategory == "SUVs" }.sumOf { it.totalAmount },
        "Tourist Travellers" to valid.filter { it.vehicleCategory == "Tourist Travellers" }.sumOf { it.totalAmount }
      )

      CrmModuleSectionHeader(
        title = "Reports & Export",
        subtitle = "",
        actionLabel = "Save Report PDF",
        onActionClick = { activePdfReportType = "ALL" },
        onBackToDashboard = onBackToDashboard
      )

      // Calendar Date Range Filter for Reports & Downloads
      Card(
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = Color.White),
        border = BorderStroke(1.5.dp, Color(0xFFCBD9F3)),
        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp),
        modifier = Modifier
          .fillMaxWidth()
          .padding(bottom = 12.dp)
      ) {
        Column(
          modifier = Modifier
            .fillMaxWidth()
            .padding(14.dp),
          verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
          ) {
            Row(
              verticalAlignment = Alignment.CenterVertically,
              horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
              Icon(
                Icons.Default.CalendarMonth,
                contentDescription = "Report Calendar Filter",
                tint = SidebarActiveBlue,
                modifier = Modifier.size(18.dp)
              )
              Text(
                text = "Filter Reports by Date (Calendar)",
                fontWeight = FontWeight.ExtraBold,
                fontSize = 14.sp,
                color = TextPrimaryDark
              )
            }
            if (reportFromDate.isNotBlank() || reportToDate.isNotBlank()) {
              TextButton(
                onClick = {
                  reportFromDate = ""
                  reportToDate = ""
                },
                modifier = Modifier.testTag("reports_clear_date_filter_button")
              ) {
                Text("Clear Dates", color = SidebarActiveBlue, fontWeight = FontWeight.Bold, fontSize = 12.sp)
              }
            }
          }
          FormCalendarDateField(
            dateValue = reportFromDate,
            onDateChange = { reportFromDate = it },
            label = "From Date (DD-MM-YYYY)",
            modifier = Modifier.testTag("reports_from_date_input")
          )
          FormCalendarDateField(
            dateValue = reportToDate,
            onDateChange = { reportToDate = it },
            label = "To Date (DD-MM-YYYY)",
            modifier = Modifier.testTag("reports_to_date_input")
          )
        }
      }

      // Vertical Tabs (Up and Down) for Revenue History, Expenses History, Profits History
      Card(
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = CardSurface),
        border = BorderStroke(1.dp, CardBorder),
        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp),
        modifier = Modifier
          .fillMaxWidth()
          .padding(bottom = 12.dp)
      ) {
        Column(
          modifier = Modifier
            .fillMaxWidth()
            .padding(8.dp),
          verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
          val reportTabs = listOf(
            "1. All Financial History (Revenue, Expenses & Profits)",
            "2. Revenue History (${formatInr(totalRevenue)})",
            "3. Expenses History (${formatInr(grandTotalExpenses)})",
            "4. Profits History (${formatInr(totalNetProfit)})"
          )
          reportTabs.forEachIndexed { idx, tabLabel ->
            val isSelected = selectedReportTab == idx
            Surface(
              color = if (isSelected) SidebarActiveBlue else Color(0xFFECF3FF),
              shape = RoundedCornerShape(10.dp),
              modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(10.dp))
                .clickable { selectedReportTab = idx }
                .testTag("reports_tab_$idx")
            ) {
              Box(
                modifier = Modifier.padding(vertical = 10.dp, horizontal = 12.dp),
                contentAlignment = Alignment.CenterStart
              ) {
                Text(
                  text = tabLabel,
                  fontSize = 13.sp,
                  fontWeight = FontWeight.ExtraBold,
                  color = if (isSelected) Color.White else TextPrimaryDark
                )
              }
            }
          }
        }
      }

      Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
        // 1. REVENUE HISTORY SECTION
        if (selectedReportTab == 0 || selectedReportTab == 1) {
          Card(
            shape = RoundedCornerShape(18.dp),
            colors = CardDefaults.cardColors(containerColor = CardSurface),
            border = BorderStroke(1.dp, CardBorder),
            elevation = CardDefaults.cardElevation(defaultElevation = 3.dp),
            modifier = Modifier.fillMaxWidth()
          ) {
            Column(modifier = Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
              Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp)
              ) {
                Box(
                  modifier = Modifier
                    .size(36.dp)
                    .clip(RoundedCornerShape(10.dp))
                    .background(SidebarActiveBlue),
                  contentAlignment = Alignment.Center
                ) {
                  Icon(Icons.Default.BarChart, contentDescription = null, tint = Color.White, modifier = Modifier.size(19.dp))
                }
                Text("Revenue History", fontWeight = FontWeight.ExtraBold, fontSize = 16.sp, color = TextPrimaryDark)
              }
              HorizontalDivider(color = CardBorder)
              TaxRow("Total Gross Revenue", formatInr(totalRevenue), isBold = true, color = SidebarActiveBlue)
              TaxRow("Realized Paid Revenue", formatInr(realizedRevenue), isBold = true, color = KpiGreenIcon)
              TaxRow("Pending Receivables", formatInr(pendingRevenue), isBold = true, color = KpiAmberIcon)
              HorizontalDivider(color = CardBorder)
              Text("Revenue by Vehicle Category", fontWeight = FontWeight.Bold, fontSize = 13.sp, color = TextSecondarySlate)
              byCategory.forEach { (cat, sum) ->
                TaxRow(cat, formatInr(sum))
              }

              if (valid.isNotEmpty()) {
                HorizontalDivider(color = CardBorder)
                Text("Saved Trip Revenue Records (${valid.size})", fontWeight = FontWeight.Bold, fontSize = 13.sp, color = SidebarActiveBlue)
                valid.forEachIndexed { idx, b ->
                  Row(
                    modifier = Modifier
                      .fillMaxWidth()
                      .clip(RoundedCornerShape(12.dp))
                      .background(Color(0xFFECF3FF))
                      .padding(12.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                  ) {
                    Column(modifier = Modifier.weight(1f)) {
                      Text(
                        text = "${idx + 1}. ${b.customerName} (${formatToDdMmYyyy(b.tripDate)})",
                        fontWeight = FontWeight.Bold,
                        fontSize = 13.sp,
                        color = TextPrimaryDark
                      )
                      Text(
                        text = "${b.pickupLocation} → ${b.dropLocation} • ${b.vehicleCategory} ${b.vehicleModel}".trim(),
                        fontSize = 11.sp,
                        color = TextSecondarySlate
                      )
                    }
                    Column(horizontalAlignment = Alignment.End) {
                      Text(formatInr(b.totalAmount), fontWeight = FontWeight.ExtraBold, fontSize = 14.sp, color = KpiGreenIcon)
                      Text("${b.paymentStatus} (${b.paymentChannel})", fontSize = 10.sp, color = TextSecondarySlate)
                    }
                  }
                }
              }

              Button(
                onClick = { activePdfReportType = "REVENUE" },
                colors = ButtonDefaults.buttonColors(containerColor = SidebarActiveBlue),
                shape = RoundedCornerShape(10.dp),
                modifier = Modifier
                  .fillMaxWidth()
                  .testTag("save_revenue_history_pdf_button")
              ) {
                Icon(Icons.Default.PictureAsPdf, contentDescription = null, modifier = Modifier.size(16.dp))
                Spacer(modifier = Modifier.width(8.dp))
                Text("Save Revenue History (PDF)", fontWeight = FontWeight.Bold, color = Color.White)
              }
            }
          }
        }

        // 2. EXPENSES HISTORY SECTION
        if (selectedReportTab == 0 || selectedReportTab == 2) {
          Card(
            shape = RoundedCornerShape(18.dp),
            colors = CardDefaults.cardColors(containerColor = CardSurface),
            border = BorderStroke(1.dp, CardBorder),
            elevation = CardDefaults.cardElevation(defaultElevation = 3.dp),
            modifier = Modifier.fillMaxWidth()
          ) {
            Column(modifier = Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
              Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp)
              ) {
                Box(
                  modifier = Modifier
                    .size(36.dp)
                    .clip(RoundedCornerShape(10.dp))
                    .background(KpiOrangeIcon),
                  contentAlignment = Alignment.Center
                ) {
                  Icon(Icons.Default.Payments, contentDescription = null, tint = Color.White, modifier = Modifier.size(19.dp))
                }
                Text("Expenses History", fontWeight = FontWeight.ExtraBold, fontSize = 16.sp, color = TextPrimaryDark)
              }
              HorizontalDivider(color = CardBorder)
              TaxRow("Total Trip Revenue", formatInr(totalRevenue), isBold = true, color = KpiGreenIcon)
              HorizontalDivider(color = CardBorder)

              // SECTION A: TRIP EXPENSES
              TaxRow("A. Total Trip Expenses (${valid.size} Trips)", formatInr(totalTripExpenses), isBold = true, color = KpiOrangeIcon)
              Text(
                text = "Toll Gate: ${formatInr(financialSummary.tripExpenses.tollGate)} • Driver Bata: ${formatInr(financialSummary.tripExpenses.driverBata)} • Parking: ${formatInr(financialSummary.tripExpenses.parking)} • Fuel: ${formatInr(financialSummary.tripExpenses.fuel)} • Other Trip: ${formatInr(financialSummary.tripExpenses.otherTrip)}",
                fontSize = 11.sp,
                color = TextSecondarySlate
              )

              HorizontalDivider(color = CardBorder)
              // SECTION B: OTHER EXPENSES
              Text(
                text = "B. OTHER EXPENSES (SEPARATE FROM TRIP EXPENSES)",
                fontSize = 11.sp,
                fontWeight = FontWeight.ExtraBold,
                color = TextSecondarySlate
              )
              TaxRow("Total EMI Expenses (${financialSummary.emiCount} Entries)", formatInr(totalEmiExpenses), isBold = true, color = SidebarActiveBlue)
              TaxRow("Total Other Payments (${financialSummary.otherPaymentsCount} Entries)", formatInr(totalOtherPayments), isBold = true, color = KpiGreenIcon)
              if (financialSummary.otherPaymentCategoryBreakdown.isNotEmpty()) {
                Text(
                  text = financialSummary.otherPaymentCategoryBreakdown.joinToString(" • ") {
                    "${it.category} (${it.count}): ${formatInr(it.amount)}"
                  },
                  fontSize = 11.sp,
                  color = TextSecondarySlate
                )
              }
              TaxRow("Total Operational Expenses (${financialSummary.operationalExpensesCount} Entries)", formatInr(totalOperationalExpenses), isBold = true, color = KpiAmberIcon)
              Text(
                text = "Vehicle: ${formatInr(financialSummary.vehicleExpenses)} • Maintenance: ${formatInr(financialSummary.maintenanceExpensesTotal)} • Office/Business: ${formatInr(financialSummary.officeBusinessExpenses)} • Other Operational: ${formatInr(financialSummary.otherOperationalExpenses)}",
                fontSize = 11.sp,
                color = TextSecondarySlate
              )
              TaxRow("Total Other Expenses (EMI + Other Payments + Operational)", formatInr(totalOtherExpenses), isBold = true, color = TextPrimaryDark)

              HorizontalDivider(color = CardBorder)
              TaxRow("Grand Total Expenses (Trip + Other Expenses)", formatInr(grandTotalExpenses), isBold = true, color = KpiRedIcon)
              TaxRow("Net Profit", formatInr(totalNetProfit), isBold = true, color = if (totalNetProfit >= 0L) KpiGreenIcon else KpiRedIcon)

              // Category Filter Chips for Unified Expense History
              HorizontalDivider(color = CardBorder)
              Text(
                text = "Filter Expense History by Category",
                fontWeight = FontWeight.Bold,
                fontSize = 12.5.sp,
                color = TextPrimaryDark
              )
              val expenseCategoryFilters = listOf(
                "ALL" to "All (${financialSummary.historyItems.size})",
                "TRIP" to "Trip Expenses (${financialSummary.historyItems.count { it.mainGroup == MainExpenseGroup.TRIP_EXPENSES }})",
                "OTHER_MAIN" to "Other Expenses (${financialSummary.historyItems.count { it.mainGroup == MainExpenseGroup.OTHER_EXPENSES }})",
                "EMI" to "EMI Payments (${financialSummary.historyItems.count { it.bucket == ExpenseBucket.EMI_EXPENSES }})",
                "OTHER_PAYMENTS" to "Other Payments (${financialSummary.historyItems.count { it.bucket == ExpenseBucket.OTHER_PAYMENTS }})",
                "OPERATIONAL" to "Operational (${financialSummary.historyItems.count { it.bucket == ExpenseBucket.OPERATIONAL_EXPENSES }})",
                "VEHICLE" to "Vehicle (${financialSummary.historyItems.count { it.operationalSubCategory == OperationalSubCategory.VEHICLE_EXPENSES }})",
                "MAINTENANCE" to "Maintenance (${financialSummary.historyItems.count { it.operationalSubCategory == OperationalSubCategory.MAINTENANCE_EXPENSES }})",
                "OFFICE" to "Office/Business (${financialSummary.historyItems.count { it.operationalSubCategory == OperationalSubCategory.OFFICE_BUSINESS_EXPENSES }})",
                "OTHER_OPER" to "Other Oper. (${financialSummary.historyItems.count { it.operationalSubCategory == OperationalSubCategory.OTHER_OPERATIONAL_EXPENSES }})"
              )
              FlowRow(
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp),
                modifier = Modifier.fillMaxWidth()
              ) {
                expenseCategoryFilters.forEach { (key, label) ->
                  val isSelected = selectedExpenseCategoryFilter == key
                  Surface(
                    color = if (isSelected) SidebarActiveBlue else Color(0xFFECF3FF),
                    shape = RoundedCornerShape(18.dp),
                    border = BorderStroke(1.dp, if (isSelected) SidebarActiveBlue else CardBorder),
                    modifier = Modifier
                      .clip(RoundedCornerShape(18.dp))
                      .clickable { selectedExpenseCategoryFilter = key }
                      .testTag("expense_history_filter_${key.lowercase()}")
                  ) {
                    Text(
                      text = label,
                      fontSize = 11.sp,
                      fontWeight = FontWeight.Bold,
                      color = if (isSelected) Color.White else TextPrimaryDark,
                      modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)
                    )
                  }
                }
              }

              val visibleHistoryItems = financialSummary.historyItems.filter { item ->
                when (selectedExpenseCategoryFilter) {
                  "TRIP" -> item.mainGroup == MainExpenseGroup.TRIP_EXPENSES
                  "OTHER_MAIN" -> item.mainGroup == MainExpenseGroup.OTHER_EXPENSES
                  "EMI" -> item.bucket == ExpenseBucket.EMI_EXPENSES
                  "OTHER_PAYMENTS" -> item.bucket == ExpenseBucket.OTHER_PAYMENTS
                  "OPERATIONAL" -> item.bucket == ExpenseBucket.OPERATIONAL_EXPENSES
                  "VEHICLE" -> item.operationalSubCategory == OperationalSubCategory.VEHICLE_EXPENSES
                  "MAINTENANCE" -> item.operationalSubCategory == OperationalSubCategory.MAINTENANCE_EXPENSES
                  "OFFICE" -> item.operationalSubCategory == OperationalSubCategory.OFFICE_BUSINESS_EXPENSES
                  "OTHER_OPER" -> item.operationalSubCategory == OperationalSubCategory.OTHER_OPERATIONAL_EXPENSES
                  else -> true
                }
              }
              val filteredSubtotal = visibleHistoryItems.sumOf { it.amount }
              Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
              ) {
                Text(
                  text = "Showing ${visibleHistoryItems.size} Transactions",
                  fontSize = 12.sp,
                  fontWeight = FontWeight.Bold,
                  color = TextSecondarySlate
                )
                Text(
                  text = "Filtered Total: ${formatInr(filteredSubtotal)}",
                  fontSize = 12.5.sp,
                  fontWeight = FontWeight.ExtraBold,
                  color = KpiRedIcon
                )
              }

              if (visibleHistoryItems.isEmpty()) {
                Text(
                  text = "No expense transactions recorded in this category for the selected date range.",
                  fontSize = 12.sp,
                  color = TextSecondarySlate
                )
              } else {
                visibleHistoryItems.forEachIndexed { idx, item ->
                  val (rowBg, rowBorder, badgeBg, badgeFg) = when (item.bucket) {
                    ExpenseBucket.TRIP_EXPENSES ->
                      listOf(Color(0xFFFFF7ED), KpiOrangeIcon.copy(alpha = 0.25f), KpiOrangeBg, KpiOrangeIcon)
                    ExpenseBucket.EMI_EXPENSES ->
                      listOf(Color(0xFFF5F3FF), Color(0xFF7C3AED).copy(alpha = 0.25f), Color(0xFFEDE9FE), Color(0xFF6D28D9))
                    ExpenseBucket.OTHER_PAYMENTS ->
                      listOf(Color(0xFFECF3FF), SidebarActiveBlue.copy(alpha = 0.22f), KpiBlueBg, SidebarActiveBlue)
                    ExpenseBucket.OPERATIONAL_EXPENSES ->
                      listOf(Color(0xFFFFFBEB), KpiAmberIcon.copy(alpha = 0.28f), KpiAmberBg, KpiAmberIcon)
                  }
                  Column(
                    modifier = Modifier
                      .fillMaxWidth()
                      .clip(RoundedCornerShape(12.dp))
                      .background(rowBg)
                      .border(1.dp, rowBorder, RoundedCornerShape(12.dp))
                      .padding(12.dp)
                      .testTag("expense_history_row_${item.id}"),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                  ) {
                    Row(
                      modifier = Modifier.fillMaxWidth(),
                      horizontalArrangement = Arrangement.SpaceBetween,
                      verticalAlignment = Alignment.Top
                    ) {
                      Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                        Surface(
                          color = badgeBg,
                          shape = RoundedCornerShape(6.dp)
                        ) {
                          Text(
                            text = item.categoryLabel.uppercase(),
                            fontSize = 9.5.sp,
                            fontWeight = FontWeight.ExtraBold,
                            color = badgeFg,
                            modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp)
                          )
                        }
                        Text(
                          text = "${idx + 1}. ${item.title}",
                          fontWeight = FontWeight.Bold,
                          fontSize = 13.sp,
                          color = TextPrimaryDark
                        )
                        Text(
                          text = buildString {
                            append("Date: ${item.date}")
                            if (item.paymentMode.isNotBlank()) append(" • Mode: ${item.paymentMode}")
                            if (item.paymentStatus.isNotBlank()) append(" • ${item.paymentStatus}")
                          },
                          fontSize = 11.sp,
                          color = TextSecondarySlate
                        )
                        if (item.description.isNotBlank()) {
                          Text(
                            text = item.description,
                            fontSize = 11.sp,
                            color = TextSecondarySlate
                          )
                        }
                        if (item.linkedTripLabel.isNotBlank() && item.sourcePayment != null) {
                          Text(
                            text = "Linked Booking / Trip: ${item.linkedTripLabel}",
                            fontSize = 11.sp,
                            fontWeight = FontWeight.SemiBold,
                            color = SidebarActiveBlue
                          )
                        }
                      }
                      Spacer(modifier = Modifier.width(8.dp))
                      Text(
                        text = formatInr(item.amount),
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 14.sp,
                        color = badgeFg
                      )
                    }

                    // Contextual edit / delete actions
                    item.sourceBooking?.let { bookingRef ->
                      Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(
                          onClick = { onEditTripExpenses(bookingRef) },
                          border = BorderStroke(1.dp, Color(0xFFBFD6F6)),
                          contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                          shape = RoundedCornerShape(8.dp)
                        ) {
                          Icon(Icons.Default.Edit, contentDescription = null, tint = SidebarActiveBlue, modifier = Modifier.size(12.dp))
                          Spacer(modifier = Modifier.width(4.dp))
                          Text("Edit Trip Expense", fontSize = 10.5.sp, color = TextPrimaryDark, fontWeight = FontWeight.Bold)
                        }
                      }
                    }
                    item.sourcePayment?.let { paymentRef ->
                      Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(
                          onClick = { onEditPayment(paymentRef) },
                          border = BorderStroke(1.dp, Color(0xFFBFD6F6)),
                          contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                          shape = RoundedCornerShape(8.dp),
                          modifier = Modifier.testTag("expense_history_edit_payment_${paymentRef.id}")
                        ) {
                          Icon(Icons.Default.Edit, contentDescription = null, tint = SidebarActiveBlue, modifier = Modifier.size(12.dp))
                          Spacer(modifier = Modifier.width(4.dp))
                          Text("Edit Payment", fontSize = 10.5.sp, color = TextPrimaryDark, fontWeight = FontWeight.Bold)
                        }
                        OutlinedButton(
                          onClick = { onDeletePaymentRecord(paymentRef.id) },
                          border = BorderStroke(1.dp, KpiRedIcon.copy(alpha = 0.4f)),
                          contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                          shape = RoundedCornerShape(8.dp),
                          modifier = Modifier.testTag("expense_history_delete_payment_${paymentRef.id}")
                        ) {
                          Icon(Icons.Default.DeleteOutline, contentDescription = null, tint = KpiRedIcon, modifier = Modifier.size(12.dp))
                          Spacer(modifier = Modifier.width(4.dp))
                          Text("Delete", fontSize = 10.5.sp, color = KpiRedIcon, fontWeight = FontWeight.Bold)
                        }
                      }
                    }
                  }
                }
              }

              Button(
                onClick = { activePdfReportType = "EXPENSES" },
                colors = ButtonDefaults.buttonColors(containerColor = KpiOrangeIcon),
                shape = RoundedCornerShape(10.dp),
                modifier = Modifier
                  .fillMaxWidth()
                  .testTag("save_expenses_history_pdf_button")
              ) {
                Icon(Icons.Default.PictureAsPdf, contentDescription = null, modifier = Modifier.size(16.dp))
                Spacer(modifier = Modifier.width(8.dp))
                Text("Save Expenses History (PDF)", fontWeight = FontWeight.Bold, color = Color.White)
              }
              OutlinedButton(
                onClick = { saveExcelLauncher.launch("Travel_CRM_Expenses_Report.xls") },
                border = BorderStroke(1.dp, NewBookingGreen),
                shape = RoundedCornerShape(10.dp),
                modifier = Modifier
                  .fillMaxWidth()
                  .testTag("save_expenses_history_excel_button")
              ) {
                Icon(Icons.Default.Download, contentDescription = null, tint = NewBookingGreen, modifier = Modifier.size(16.dp))
                Spacer(modifier = Modifier.width(8.dp))
                Text("Save Expenses Report (Excel .xls)", fontWeight = FontWeight.Bold, color = NewBookingGreen)
              }
            }
          }
        }

        // 3. PROFITS HISTORY SECTION
        if (selectedReportTab == 0 || selectedReportTab == 3) {
          Card(
            shape = RoundedCornerShape(18.dp),
            colors = CardDefaults.cardColors(containerColor = CardSurface),
            border = BorderStroke(1.dp, CardBorder),
            elevation = CardDefaults.cardElevation(defaultElevation = 3.dp),
            modifier = Modifier.fillMaxWidth()
          ) {
            Column(modifier = Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
              Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp)
              ) {
                Box(
                  modifier = Modifier
                    .size(36.dp)
                    .clip(RoundedCornerShape(10.dp))
                    .background(NewBookingGreen),
                  contentAlignment = Alignment.Center
                ) {
                  Icon(Icons.Default.Payments, contentDescription = null, tint = Color.White, modifier = Modifier.size(19.dp))
                }
                Text("Profits History", fontWeight = FontWeight.ExtraBold, fontSize = 16.sp, color = TextPrimaryDark)
              }
              HorizontalDivider(color = CardBorder)
              TaxRow("Total Trip Revenue", formatInr(totalRevenue), isBold = true, color = SidebarActiveBlue)
              TaxRow("Less: Total Trip Expenses", formatInr(totalTripExpenses), color = KpiOrangeIcon)
              TaxRow("Less: Total EMI Expenses", formatInr(totalEmiExpenses), color = Color(0xFF6D28D9))
              TaxRow("Less: Total Other Payments", formatInr(totalOtherPayments), color = SidebarActiveBlue)
              TaxRow("Less: Total Operational Expenses", formatInr(totalOperationalExpenses), color = KpiAmberIcon)
              TaxRow("Total Other Expenses", formatInr(totalOtherExpenses), isBold = true, color = TextPrimaryDark)
              TaxRow("Grand Total Expenses", formatInr(grandTotalExpenses), isBold = true, color = KpiRedIcon)
              TaxRow("Less: Output GST Collected", formatInr(totalGstCollected), color = TextSecondarySlate)
              HorizontalDivider(color = CardBorder)
              TaxRow(
                "Net Profit",
                formatInr(totalNetProfit),
                isBold = true,
                color = if (totalNetProfit >= 0L) KpiGreenIcon else KpiRedIcon
              )

              if (valid.isNotEmpty()) {
                HorizontalDivider(color = CardBorder)
                Text("Saved Trip-by-Trip Profits History (${valid.size})", fontWeight = FontWeight.Bold, fontSize = 13.sp, color = KpiGreenIcon)
                valid.forEachIndexed { idx, b ->
                  val tripExpVal = b.calculatedTripExpenses()
                  val tripProfit = b.totalAmount - tripExpVal - b.gstAmount
                  Row(
                    modifier = Modifier
                      .fillMaxWidth()
                      .clip(RoundedCornerShape(12.dp))
                      .background(Color(0xFFECF3FF))
                      .padding(12.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                  ) {
                    Column(modifier = Modifier.weight(1f)) {
                      Text(
                        text = "${idx + 1}. ${b.customerName} • ${b.pickupLocation} → ${b.dropLocation}",
                        fontWeight = FontWeight.Bold,
                        fontSize = 13.sp,
                        color = TextPrimaryDark
                      )
                      Text(
                        text = "Date: ${formatToDdMmYyyy(b.tripDate)} • Revenue: ${formatInr(b.totalAmount)} • Trip Expense: ${formatInr(tripExpVal)}",
                        fontSize = 11.sp,
                        color = TextSecondarySlate
                      )
                    }
                    Text(
                      text = "Profit: ${formatInr(tripProfit)}",
                      fontWeight = FontWeight.ExtraBold,
                      fontSize = 13.sp,
                      color = if (tripProfit >= 0L) KpiGreenIcon else KpiRedIcon
                    )
                  }
                }
              }

              Button(
                onClick = { activePdfReportType = "PROFITS" },
                colors = ButtonDefaults.buttonColors(containerColor = NewBookingGreen),
                shape = RoundedCornerShape(10.dp),
                modifier = Modifier
                  .fillMaxWidth()
                  .testTag("save_profits_history_pdf_button")
              ) {
                Icon(Icons.Default.PictureAsPdf, contentDescription = null, modifier = Modifier.size(16.dp))
                Spacer(modifier = Modifier.width(8.dp))
                Text("Save Profits History (PDF)", fontWeight = FontWeight.Bold, color = Color.White)
              }
            }
          }
        }

        // 4. COMBINED EXPORT & SAVE CARD (PDF, EXCEL .XLS & CSV)
        Card(
          shape = RoundedCornerShape(18.dp),
          colors = CardDefaults.cardColors(containerColor = CardSurface),
          border = BorderStroke(1.dp, CardBorder),
          elevation = CardDefaults.cardElevation(defaultElevation = 3.dp),
          modifier = Modifier.fillMaxWidth()
        ) {
          Column(modifier = Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Text("Save & Export Complete Financial Statement", fontWeight = FontWeight.ExtraBold, fontSize = 16.sp, color = TextPrimaryDark)
            Text(
              "Trips: ${financialSummary.validBookingsCount} | EMI: ${financialSummary.emiCount} | Other Payments: ${financialSummary.otherPaymentsCount} | Operational: ${financialSummary.operationalExpensesCount}",
              fontSize = 13.sp,
              color = TextSecondarySlate
            )
            if (!excelExportStatus.isNullOrBlank()) {
              Text(
                text = excelExportStatus ?: "",
                fontSize = 12.sp,
                fontWeight = FontWeight.SemiBold,
                color = KpiGreenIcon
              )
            }
            Button(
              onClick = { activePdfReportType = "ALL" },
              colors = ButtonDefaults.buttonColors(containerColor = SidebarActiveBlue),
              shape = RoundedCornerShape(10.dp),
              modifier = Modifier
                .fillMaxWidth()
                .testTag("save_complete_report_pdf_button")
            ) {
              Icon(Icons.Default.PictureAsPdf, contentDescription = null, modifier = Modifier.size(16.dp))
              Spacer(modifier = Modifier.width(8.dp))
              Text("Save Revenue, Expenses & Profits Report (PDF)", fontWeight = FontWeight.Bold, color = Color.White)
            }
            Button(
              onClick = { saveExcelLauncher.launch("Travel_CRM_Category_Financial_Report.xls") },
              colors = ButtonDefaults.buttonColors(containerColor = NewBookingGreen),
              shape = RoundedCornerShape(10.dp),
              modifier = Modifier
                .fillMaxWidth()
                .testTag("save_complete_report_excel_button")
            ) {
              Icon(Icons.Default.Download, contentDescription = null, modifier = Modifier.size(16.dp))
              Spacer(modifier = Modifier.width(8.dp))
              Text("Save Category-Wise Excel Report (.xls)", fontWeight = FontWeight.Bold, color = Color.White)
            }
            OutlinedButton(
              onClick = {
                val csvBuilder = StringBuilder()
                csvBuilder.append("TRAVEL REVENUE PERFORMANCE & CATEGORY SUMMARY\n")
                csvBuilder.append("Total Trip Revenue,${financialSummary.totalTripRevenue}\n")
                csvBuilder.append("A. Total Trip Expenses,${financialSummary.totalTripExpenses}\n")
                csvBuilder.append("  Toll Gate,${financialSummary.tripExpenses.tollGate}\n")
                csvBuilder.append("  Driver Bata,${financialSummary.tripExpenses.driverBata}\n")
                csvBuilder.append("  Parking,${financialSummary.tripExpenses.parking}\n")
                csvBuilder.append("  Fuel,${financialSummary.tripExpenses.fuel}\n")
                csvBuilder.append("  Other Trip,${financialSummary.tripExpenses.otherTrip}\n")
                csvBuilder.append("B1. Total EMI Expenses,${financialSummary.emiExpenses}\n")
                csvBuilder.append("B2. Total Other Payments,${financialSummary.otherPaymentsTotal}\n")
                csvBuilder.append("B3. Total Operational Expenses,${financialSummary.operationalExpensesTotal}\n")
                csvBuilder.append("  Vehicle Expenses,${financialSummary.vehicleExpenses}\n")
                csvBuilder.append("  Maintenance Expenses,${financialSummary.maintenanceExpensesTotal}\n")
                csvBuilder.append("  Office / Business Expenses,${financialSummary.officeBusinessExpenses}\n")
                csvBuilder.append("  Other Operational Expenses,${financialSummary.otherOperationalExpenses}\n")
                csvBuilder.append("B. Total Other Expenses,${financialSummary.totalOtherExpenses}\n")
                csvBuilder.append("Grand Total Expenses,${financialSummary.grandTotalExpenses}\n")
                csvBuilder.append("GST Collected,${financialSummary.totalGstCollected}\n")
                csvBuilder.append("Net Profit,${financialSummary.netProfit}\n\n")
                csvBuilder.append("SECTION A — TRIP EXPENSES\n")
                csvBuilder.append("Date,Customer,Route,TollGate,DriverBata,Parking,Fuel,OtherTrip,TotalTripExpense\n")
                valid.forEach { b ->
                  val route = "${b.pickupLocation} to ${b.dropLocation}".replace(",", " ")
                  csvBuilder.append("${formatToDdMmYyyy(b.tripDate)},${b.customerName.replace(",", " ")},$route,${b.tollExpense},${b.driverBata},${b.parkingExpense},${b.fuelExpense},${b.otherExpense},${b.calculatedTripExpenses()}\n")
                }
                csvBuilder.append("\nSECTION B — OTHER EXPENSES (EMI, OTHER PAYMENTS & OPERATIONAL)\n")
                csvBuilder.append("Date,MainCategory,Bucket,SubCategory,Title,Description,PaymentMode,Status,LinkedBookingTrip,AmountINR\n")
                financialSummary.historyItems
                  .filter { it.mainGroup == MainExpenseGroup.OTHER_EXPENSES }
                  .forEach { item ->
                    val safeTitle = item.title.replace(",", " ")
                    val safeDesc = item.description.replace(",", " ")
                    val safeLinked = item.linkedTripLabel.replace(",", " ")
                    val subLabel = item.operationalSubCategory?.label ?: item.bucket.label
                    csvBuilder.append(
                      "${item.date},${item.mainGroup.label},${item.bucket.label},$subLabel,$safeTitle,$safeDesc,${item.paymentMode},${item.paymentStatus},$safeLinked,${item.amount}\n"
                    )
                  }
                val sendIntent = Intent(Intent.ACTION_SEND).apply {
                  type = "text/plain"
                  putExtra(Intent.EXTRA_SUBJECT, "Category-Wise Financial & Expense History CSV")
                  putExtra(Intent.EXTRA_TEXT, csvBuilder.toString())
                }
                context.startActivity(Intent.createChooser(sendIntent, "Export Financial & Expense History CSV"))
              },
              border = BorderStroke(1.dp, SidebarActiveBlue),
              shape = RoundedCornerShape(10.dp),
              modifier = Modifier
                .fillMaxWidth()
                .testTag("share_complete_report_csv_button")
            ) {
              Icon(Icons.Default.Share, contentDescription = null, tint = SidebarActiveBlue, modifier = Modifier.size(16.dp))
              Spacer(modifier = Modifier.width(8.dp))
              Text("Share Category-Wise CSV", fontWeight = FontWeight.Bold, color = SidebarActiveBlue)
            }
          }
        }
      }

      if (activePdfReportType != null) {
        FinancialReportPdfDownloadDialog(
          bookings = bookings,
          vehicles = vehicles,
          payments = payments,
          agencyName = agencyName,
          agencyGstin = agencyGstin,
          reportType = activePdfReportType ?: "ALL",
          initialFromDate = reportFromDate,
          initialToDate = reportToDate,
          onDismiss = { activePdfReportType = null }
        )
      }
    }

    CrmSection.SYSTEM_SETTINGS, CrmSection.USER_ROLES -> {
      CrmModuleSectionHeader(
        title = "System Settings & User Roles",
        subtitle = "Travel company registration, GST tariff, invoice prefix, company logo, and user roles.",
        onBackToDashboard = onBackToDashboard
      )
      Column(
        modifier = Modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(14.dp)
      ) {
        CompanyRegistrationFormCard(
          existingRegistration = companyRegistration,
          defaultAgencyName = agencyName,
          defaultAgencyGstin = agencyGstin,
          userEmail = userEmail,
          userId = userEmail,
          defaultGstPercent = defaultGstPercent,
          selectedPlan = com.example.auth.SubscriptionStore.PLANS.first(),
          onSelectPlan = {},
          onRegisterAndPay = { reg, _ -> onSaveCompanyRegistration(reg) },
          showPaymentSection = false,
          onSaveOnly = onSaveCompanyRegistration,
          onSignOut = onSignOut
        )

        // User Accounts & Access Roles (moved inside System Settings)
        UserAccountsAndRolesCard(
          adminEmail = userEmail,
          teamUsers = teamUsers,
          onSaveUser = onSaveTeamUser,
          onToggleUserStatus = onToggleTeamUserStatus,
          onDeleteUser = onDeleteTeamUser
        )
      }
    }

    CrmSection.SUBSCRIPTION -> {
      SubscriptionModuleContent(
        subscriptionStatus = subscriptionStatus,
        hasActiveAccess = hasSubscriptionAccess,
        gateErrorMessage = subscriptionGateError,
        userLabel = userEmail,
        companyRegistration = companyRegistration,
        defaultAgencyName = agencyName,
        defaultAgencyGstin = agencyGstin,
        defaultGstPercent = defaultGstPercent,
        onBackToDashboard = onBackToDashboard,
        onRedeemTrialCoupon = onRedeemTrialCoupon,
        onActivatePlan = onActivateSubscriptionPlan,
        onRegisterCompanyAndPay = onRegisterCompanyAndPay,
        onSignOut = onSignOut
      )
    }

    CrmSection.DASHBOARD -> Unit
  }
}

@Composable
private fun EmptyModuleCard(
  message: String,
) {
  Card(
    shape = RoundedCornerShape(18.dp),
    colors = CardDefaults.cardColors(containerColor = CardSurface),
    border = BorderStroke(1.dp, CardBorder),
    elevation = CardDefaults.cardElevation(defaultElevation = 3.dp),
    modifier = Modifier.fillMaxWidth()
  ) {
    Column(
      modifier = Modifier
        .fillMaxWidth()
        .padding(24.dp),
      horizontalAlignment = Alignment.CenterHorizontally
    ) {
      Box(
        modifier = Modifier
          .size(58.dp)
          .clip(RoundedCornerShape(14.dp))
          .background(Color(0xFFECF3FF)),
        contentAlignment = Alignment.Center
      ) {
        Icon(
          imageVector = Icons.Default.DirectionsCar,
          contentDescription = null,
          tint = SidebarActiveBlue,
          modifier = Modifier.size(32.dp)
        )
      }
      Spacer(modifier = Modifier.height(12.dp))
      Text(message, style = MaterialTheme.typography.bodyMedium, color = TextSecondarySlate)
    }
  }
}

@Composable
private fun StatusBadge(
  text: String,
  bg: Color,
  fg: Color,
) {
  Surface(color = bg, shape = RoundedCornerShape(8.dp)) {
    Text(
      text = text,
      color = fg,
      fontSize = 11.sp,
      fontWeight = FontWeight.Bold,
      modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
    )
  }
}

@Composable
private fun TaxRow(
  label: String,
  value: String,
  isBold: Boolean = false,
  color: Color = TextPrimaryDark,
) {
  Row(
    modifier = Modifier.fillMaxWidth(),
    horizontalArrangement = Arrangement.SpaceBetween,
    verticalAlignment = Alignment.CenterVertically
  ) {
    Text(
      text = label,
      fontWeight = FontWeight.Bold,
      fontSize = 14.sp,
      color = TextPrimaryDark
    )
    Text(
      text = value,
      fontWeight = if (isBold) FontWeight.ExtraBold else FontWeight.Bold,
      fontSize = 15.sp,
      color = color
    )
  }
}
