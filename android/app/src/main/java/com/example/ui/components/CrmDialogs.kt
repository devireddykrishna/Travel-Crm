package com.example.ui.components

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Badge
import androidx.compose.material.icons.filled.Build
import androidx.compose.material.icons.filled.Business
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.CameraAlt
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.CurrencyRupee
import androidx.compose.material.icons.filled.DirectionsCar
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.LocalGasStation
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Payment
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Phone
import androidx.compose.material.icons.filled.ReceiptLong
import androidx.compose.material.icons.filled.Route
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material.icons.filled.Speed
import androidx.compose.material.icons.filled.UploadFile
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.DatePicker
import androidx.compose.material3.DatePickerDialog
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.ExposedDropdownMenuDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.MenuAnchorType
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TimePicker
import androidx.compose.material3.rememberDatePickerState
import androidx.compose.material3.rememberTimePickerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.example.notifications.BookingReminderManager
import com.example.data.Booking
import com.example.data.CrmSection
import com.example.data.Customer
import com.example.data.Driver
import com.example.data.Lead
import com.example.data.PaymentRecord
import com.example.data.Vehicle
import com.example.data.formatToDdMmYyyy
import com.example.data.hasIndividualExpenseBreakdown
import com.example.ui.formatInr
import com.example.ui.theme.CanvasBackground
import com.example.ui.theme.CardBorder
import com.example.ui.theme.CardSurface
import com.example.ui.theme.KpiBlueBg
import com.example.ui.theme.KpiBlueIcon
import com.example.ui.theme.KpiGreenBg
import com.example.ui.theme.KpiGreenIcon
import com.example.ui.theme.KpiOrangeBg
import com.example.ui.theme.KpiOrangeIcon
import com.example.ui.theme.KpiPurpleBg
import com.example.ui.theme.KpiPurpleIcon
import com.example.ui.theme.KpiRedIcon
import com.example.ui.theme.KpiTealBg
import com.example.ui.theme.KpiTealIcon
import com.example.ui.theme.NewBookingGreen
import com.example.ui.theme.SidebarActiveBlue
import com.example.ui.theme.TextPrimaryDark
import com.example.ui.theme.TextSecondarySlate
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone

private val VEHICLE_CATEGORIES = CAB_OPTION_SPECS.map { it.category }
private val CAB_SELECT_LABELS = CAB_OPTION_SPECS.map { it.label }
private val TRIP_DETAIL_PACKAGES = SHARED_TRIP_DETAIL_PACKAGES
private val LEAD_TRIP_TYPES = SHARED_LEAD_TRIP_TYPES
private val LEAD_VEHICLE_PREFERENCES = SHARED_LEAD_VEHICLE_PREFERENCES
private val LEAD_PRIORITIES = listOf("Medium", "High (Urgent)", "Low")
private val PAYMENT_STATUSES = listOf("Paid", "Pending")
private val PAYMENT_CHANNELS = listOf("UPI", "Bank NEFT", "Cash", "Corporate Card")
private val DRIVER_STATUSES = listOf("Available", "On Trip", "Off Duty")
private val LEAD_SOURCES = listOf(
  "Direct Phone Call",
  "WhatsApp Inquiry",
  "Walk-In Office",
  "Website Booking",
  "Driver Referral",
  "Hotel / Travel Desk",
  "Corporate Client Referral",
  "Existing Customer",
  "Social Media / Google Ads"
)
private val LEAD_STATUSES = listOf(
  "New (Fresh Inquiry)",
  "Follow-Up Pending",
  "Quotation Sent",
  "Confirmed / Converted",
  "Lost / Closed"
)
private val COMMISSION_STATUSES = listOf(
  "None (No Commission)",
  "Pending Payout",
  "Approved",
  "Paid / Settled"
)

private fun normalizeLeadVehiclePref(raw: String?): String {
  if (raw.isNullOrBlank()) return LEAD_VEHICLE_PREFERENCES.first()
  if (raw in LEAD_VEHICLE_PREFERENCES) return raw
  return cabOptionForCategory(raw).label
}

private fun normalizeLeadStatus(raw: String?): String {
  if (raw.isNullOrBlank()) return LEAD_STATUSES.first()
  if (raw in LEAD_STATUSES) return raw
  return when {
    raw.equals("Quoted", ignoreCase = true) -> "Quotation Sent"
    raw.equals("Converted", ignoreCase = true) -> "Confirmed / Converted"
    raw.equals("Lost", ignoreCase = true) -> "Lost / Closed"
    else -> "New (Fresh Inquiry)"
  }
}

private fun normalizeLeadSource(raw: String?): String {
  if (raw.isNullOrBlank()) return LEAD_SOURCES.first()
  if (raw in LEAD_SOURCES) return raw
  return when {
    raw.contains("WhatsApp", ignoreCase = true) -> "WhatsApp Inquiry"
    raw.contains("Website", ignoreCase = true) -> "Website Booking"
    raw.contains("Corporate", ignoreCase = true) -> "Corporate Client Referral"
    else -> "Direct Phone Call"
  }
}

private fun normalizeFleetCategory(raw: String?): String {
  return when {
    raw.isNullOrBlank() -> "Sedan"
    raw.equals("Sedans", ignoreCase = true) -> "Sedan"
    else -> raw
  }
}

@Composable
fun CrmFormModalShell(
  badgeText: String,
  badgeBg: Color = KpiBlueBg,
  badgeFg: Color = SidebarActiveBlue,
  title: String,
  subtitle: String,
  primaryButtonText: String,
  primaryButtonColor: Color = SidebarActiveBlue,
  showPrimaryButton: Boolean = true,
  primaryButtonEnabled: Boolean = true,
  primaryButtonHelperText: String? = null,
  activeSection: CrmSection = CrmSection.BOOKING_HISTORY,
  driverCount: Int = 0,
  onSelectSection: ((CrmSection) -> Unit)? = null,
  onClearFields: (() -> Unit)? = null,
  onDismiss: () -> Unit,
  onConfirm: () -> Unit,
  content: @Composable ColumnScope.() -> Unit,
) {
  Dialog(
    onDismissRequest = onDismiss,
    properties = DialogProperties(usePlatformDefaultWidth = false)
  ) {
    Surface(
      shape = RoundedCornerShape(0.dp),
      color = Color(0xFFEFF4FF),
      tonalElevation = 8.dp,
      shadowElevation = 18.dp,
      modifier = Modifier.fillMaxSize()
    ) {
      Column(modifier = Modifier.fillMaxSize()) {
            // Vibrant Navy-to-Royal-Blue & Cyan-Purple Wave Modal Header
            Box(
              modifier = Modifier
                .fillMaxWidth()
                .background(
                  Brush.horizontalGradient(
                    colors = listOf(
                      Color(0xFF0A1D66),
                      Color(0xFF0052D4),
                      Color(0xFF0B8CF5),
                      Color(0xFF7C3AED)
                    )
                  )
                )
            ) {
              Canvas(modifier = Modifier.matchParentSize()) {
                val w = size.width
                val h = size.height
                val headerWave = Path().apply {
                  moveTo(0f, h * 0.58f)
                  cubicTo(w * 0.34f, h * 0.92f, w * 0.68f, h * 0.25f, w, h * 0.52f)
                  lineTo(w, h)
                  lineTo(0f, h)
                  close()
                }
                drawPath(
                  path = headerWave,
                  brush = Brush.horizontalGradient(
                    colors = listOf(
                      Color(0xFF38BDF8).copy(alpha = 0.24f),
                      Color(0xFF60A5FA).copy(alpha = 0.16f),
                      Color(0xFFC084FC).copy(alpha = 0.32f)
                    )
                  )
                )
              }

              Column(
                modifier = Modifier
                  .fillMaxWidth()
                  .padding(horizontal = 12.dp, vertical = 12.dp)
              ) {
                Row(
                  modifier = Modifier.fillMaxWidth(),
                  horizontalArrangement = Arrangement.SpaceBetween,
                  verticalAlignment = Alignment.CenterVertically
                ) {
                  Surface(
                    color = Color(0xFF0B4CC9).copy(alpha = 0.72f),
                    shape = RoundedCornerShape(8.dp),
                    border = BorderStroke(1.dp, Color.White.copy(alpha = 0.35f))
                  ) {
                    Text(
                      text = badgeText,
                      color = Color.White,
                      fontSize = 9.5.sp,
                      fontWeight = FontWeight.ExtraBold,
                      letterSpacing = 0.5.sp,
                      modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                    )
                  }

                  IconButton(
                    onClick = onDismiss,
                    modifier = Modifier
                      .size(30.dp)
                      .clip(CircleShape)
                      .background(Color.White.copy(alpha = 0.18f))
                  ) {
                    Icon(
                      imageVector = Icons.Default.Close,
                      contentDescription = "Close Form",
                      tint = Color.White,
                      modifier = Modifier.size(16.dp)
                    )
                  }
                }

                Spacer(modifier = Modifier.height(6.dp))
                Row(
                  modifier = Modifier.fillMaxWidth(),
                  horizontalArrangement = Arrangement.SpaceBetween,
                  verticalAlignment = Alignment.CenterVertically
                ) {
                  Text(
                    text = title,
                    color = Color.White,
                    fontSize = 16.sp,
                    fontWeight = FontWeight.ExtraBold,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.weight(1f)
                  )
                  Icon(
                    imageVector = Icons.Default.DirectionsCar,
                    contentDescription = null,
                    tint = Color.White.copy(alpha = 0.32f),
                    modifier = Modifier.size(26.dp)
                  )
                }
              }
            }

            // Scrollable Unified Single-Form Content
            Box(
              modifier = Modifier
                .weight(1f, fill = true)
                .fillMaxWidth()
                .background(
                  Brush.verticalGradient(
                    colors = listOf(
                      Color(0xFFEEF3FF),
                      Color(0xFFE7EFFD),
                      Color(0xFFF3EEFF)
                    )
                  )
                )
            ) {
              Column(
                modifier = Modifier
                  .fillMaxWidth()
                  .verticalScroll(rememberScrollState())
                  .padding(horizontal = 10.dp, vertical = 10.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
              ) {
                content()
              }
            }

            HorizontalDivider(color = CardBorder)

            // Sticky Action Footer — Buttons Stacked Up and Down
            Box(
              modifier = Modifier
                .fillMaxWidth()
                .background(
                  Brush.verticalGradient(
                    colors = listOf(
                      Color(0xFFF8FAFF),
                      Color(0xFFEDF2FF)
                    )
                  )
                )
            ) {
              Column(
                modifier = Modifier
                  .fillMaxWidth()
                  .padding(horizontal = 10.dp, vertical = 8.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp)
              ) {
                if (!primaryButtonHelperText.isNullOrBlank()) {
                  Surface(
                    color = KpiOrangeBg,
                    shape = RoundedCornerShape(10.dp),
                    border = BorderStroke(1.dp, KpiOrangeIcon.copy(alpha = 0.45f)),
                    modifier = Modifier
                      .fillMaxWidth()
                      .testTag("modal_primary_button_hint")
                  ) {
                    Text(
                      text = primaryButtonHelperText,
                      color = KpiOrangeIcon,
                      fontWeight = FontWeight.Bold,
                      fontSize = 11.5.sp,
                      modifier = Modifier.padding(horizontal = 10.dp, vertical = 8.dp)
                    )
                  }
                }

                if (showPrimaryButton) {
                  Button(
                    onClick = onConfirm,
                    enabled = primaryButtonEnabled,
                    colors = ButtonDefaults.buttonColors(containerColor = primaryButtonColor),
                    shape = RoundedCornerShape(10.dp),
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 10.dp),
                    modifier = Modifier
                      .fillMaxWidth()
                      .testTag("modal_confirm_submit_button")
                  ) {
                    Text(
                      text = primaryButtonText,
                      fontWeight = FontWeight.ExtraBold,
                      color = Color.White,
                      fontSize = 12.sp
                    )
                  }
                }

                if (onClearFields != null) {
                  OutlinedButton(
                    onClick = onClearFields,
                    shape = RoundedCornerShape(10.dp),
                    border = BorderStroke(1.dp, Color(0xFFBFD6F6)),
                    colors = ButtonDefaults.outlinedButtonColors(containerColor = Color.White),
                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 8.dp),
                    modifier = Modifier.fillMaxWidth()
                  ) {
                    Text("Clear Fields", color = SidebarActiveBlue, fontWeight = FontWeight.ExtraBold, fontSize = 11.5.sp)
                  }
                }

                OutlinedButton(
                  onClick = onDismiss,
                  shape = RoundedCornerShape(10.dp),
                  border = BorderStroke(1.dp, Color(0xFFC2D4F2)),
                  colors = ButtonDefaults.outlinedButtonColors(containerColor = Color.White),
                  contentPadding = PaddingValues(horizontal = 10.dp, vertical = 8.dp),
                  modifier = Modifier.fillMaxWidth()
                ) {
                  Text("Cancel", color = TextPrimaryDark, fontWeight = FontWeight.ExtraBold, fontSize = 11.5.sp)
                }
              }
            }
          }
    }
  }
}

@Composable
private fun UnifiedFormContainer(
  content: @Composable ColumnScope.() -> Unit,
) {
  Column(
    modifier = Modifier
      .fillMaxWidth()
      .clip(RoundedCornerShape(14.dp))
      .background(CardSurface)
      .border(1.dp, CardBorder, RoundedCornerShape(14.dp))
      .padding(12.dp),
    verticalArrangement = Arrangement.spacedBy(8.dp)
  ) {
    content()
  }
}

@Composable
private fun FormFieldInput(
  value: String,
  onValueChange: (String) -> Unit,
  label: String,
  placeholder: String,
  icon: ImageVector,
  modifier: Modifier = Modifier,
  isNumeric: Boolean = false,
  isEmail: Boolean = false,
  allCaps: Boolean = false,
  autoCapitalizeFirst: Boolean = true,
  singleLine: Boolean = true,
) {
  OutlinedTextField(
    value = value,
    onValueChange = { next ->
      val transformed = when {
        isNumeric -> next.filter { ch -> ch.isDigit() }
        allCaps -> next.uppercase()
        isEmail -> next
        autoCapitalizeFirst -> capitalizeFirstAlphabet(next)
        else -> next
      }
      onValueChange(transformed)
    },
    label = { Text(label, fontSize = 11.sp, maxLines = 1, overflow = TextOverflow.Ellipsis) },
    placeholder = if (placeholder.isNotEmpty()) {
      { Text(placeholder, fontSize = 11.sp, color = TextSecondarySlate.copy(alpha = 0.65f), maxLines = 1, overflow = TextOverflow.Ellipsis) }
    } else null,
    leadingIcon = {
      Icon(
        imageVector = icon,
        contentDescription = null,
        tint = SidebarActiveBlue,
        modifier = Modifier.size(16.dp)
      )
    },
    singleLine = singleLine,
    keyboardOptions = KeyboardOptions(
      keyboardType = when {
        isNumeric -> KeyboardType.Number
        isEmail -> KeyboardType.Email
        else -> KeyboardType.Text
      },
      capitalization = when {
        isNumeric || isEmail -> KeyboardCapitalization.None
        allCaps -> KeyboardCapitalization.Characters
        autoCapitalizeFirst -> KeyboardCapitalization.Sentences
        else -> KeyboardCapitalization.None
      }
    ),
    shape = RoundedCornerShape(10.dp),
    colors = OutlinedTextFieldDefaults.colors(
      focusedBorderColor = SidebarActiveBlue,
      unfocusedBorderColor = Color(0xFFCBD9F3),
      focusedContainerColor = Color.White,
      unfocusedContainerColor = Color(0xFFF6F9FF)
    ),
    modifier = modifier
  )
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun FormSelectDropdown(
  selectedValue: String,
  options: List<String>,
  onValueSelected: (String) -> Unit,
  label: String,
  icon: ImageVector,
  modifier: Modifier = Modifier,
  testTagName: String = "",
) {
  var expanded by remember { mutableStateOf(false) }

  ExposedDropdownMenuBox(
    expanded = expanded,
    onExpandedChange = { expanded = !expanded },
    modifier = modifier
  ) {
    OutlinedTextField(
      value = selectedValue,
      onValueChange = {},
      readOnly = true,
      singleLine = true,
      label = { Text(label, fontSize = 11.sp, maxLines = 1, overflow = TextOverflow.Ellipsis) },
      leadingIcon = {
        Icon(
          imageVector = icon,
          contentDescription = null,
          tint = SidebarActiveBlue,
          modifier = Modifier.size(16.dp)
        )
      },
      trailingIcon = {
        ExposedDropdownMenuDefaults.TrailingIcon(expanded = expanded)
      },
      shape = RoundedCornerShape(10.dp),
      colors = OutlinedTextFieldDefaults.colors(
        focusedBorderColor = SidebarActiveBlue,
        unfocusedBorderColor = Color(0xFFCBD9F3),
        focusedContainerColor = Color.White,
        unfocusedContainerColor = Color(0xFFF6F9FF)
      ),
      modifier = Modifier
        .menuAnchor(MenuAnchorType.PrimaryNotEditable)
        .fillMaxWidth()
        .then(if (testTagName.isNotBlank()) Modifier.testTag(testTagName) else Modifier)
    )

    ExposedDropdownMenu(
      expanded = expanded,
      onDismissRequest = { expanded = false },
      containerColor = Color.White
    ) {
      options.forEach { option ->
        DropdownMenuItem(
          text = {
            Text(
              text = option,
              fontSize = 12.sp,
              fontWeight = if (option == selectedValue) FontWeight.ExtraBold else FontWeight.Bold,
              color = if (option == selectedValue) SidebarActiveBlue else TextPrimaryDark
            )
          },
          onClick = {
            onValueSelected(option)
            expanded = false
          }
        )
      }
    }
  }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
internal fun FormCalendarDateField(
  dateValue: String,
  onDateChange: (String) -> Unit,
  label: String = "Date (DD-MM-YYYY)",
  modifier: Modifier = Modifier,
) {
  var showCalendarDialog by remember { mutableStateOf(false) }

  Box(modifier = modifier) {
    OutlinedTextField(
      value = dateValue,
      onValueChange = { onDateChange(it) },
      label = { Text(label, fontSize = 11.sp, maxLines = 1, overflow = TextOverflow.Ellipsis, color = TextPrimaryDark) },
      placeholder = { Text("DD-MM-YYYY", fontSize = 11.sp, color = TextSecondarySlate) },
      leadingIcon = {
        IconButton(
          onClick = { showCalendarDialog = true },
          modifier = Modifier.size(36.dp)
        ) {
          Icon(
            imageVector = Icons.Default.CalendarMonth,
            contentDescription = "Open Calendar",
            tint = SidebarActiveBlue,
            modifier = Modifier.size(18.dp)
          )
        }
      },
      trailingIcon = {
        TextButton(onClick = { showCalendarDialog = true }) {
          Text("Calendar", fontSize = 11.sp, fontWeight = FontWeight.ExtraBold, color = SidebarActiveBlue)
        }
      },
      singleLine = true,
      shape = RoundedCornerShape(10.dp),
      colors = OutlinedTextFieldDefaults.colors(
        focusedBorderColor = SidebarActiveBlue,
        unfocusedBorderColor = Color(0xFF94B4E8),
        focusedContainerColor = Color.White,
        unfocusedContainerColor = Color.White,
        focusedTextColor = TextPrimaryDark,
        unfocusedTextColor = TextPrimaryDark
      ),
      modifier = Modifier
        .fillMaxWidth()
        .testTag("calendar_date_input_field")
    )
  }

  if (showCalendarDialog) {
    val initialMillis = remember(dateValue) {
      runCatching {
        val sdf = SimpleDateFormat("dd-MM-yyyy", Locale.US).apply {
          timeZone = TimeZone.getTimeZone("UTC")
        }
        sdf.parse(formatToDdMmYyyy(dateValue))?.time
      }.getOrNull() ?: System.currentTimeMillis()
    }
    val datePickerState = rememberDatePickerState(initialSelectedDateMillis = initialMillis)

    DatePickerDialog(
      onDismissRequest = { showCalendarDialog = false },
      confirmButton = {
        Button(
          onClick = {
            val selectedMillis = datePickerState.selectedDateMillis
            if (selectedMillis != null) {
              val sdf = SimpleDateFormat("dd-MM-yyyy", Locale.US).apply {
                timeZone = TimeZone.getTimeZone("UTC")
              }
              onDateChange(sdf.format(Date(selectedMillis)))
            }
            showCalendarDialog = false
          },
          colors = ButtonDefaults.buttonColors(containerColor = SidebarActiveBlue)
        ) {
          Text("Select Date", color = Color.White, fontWeight = FontWeight.Bold)
        }
      },
      dismissButton = {
        TextButton(onClick = { showCalendarDialog = false }) {
          Text("Cancel", color = TextSecondarySlate, fontWeight = FontWeight.Bold)
        }
      }
    ) {
      DatePicker(state = datePickerState)
    }
  }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
internal fun FormPickupTimeField(
  timeValue24h: String,
  onTimeChange24h: (String) -> Unit,
  label: String = "Pickup Time (12-Hr AM/PM)",
  modifier: Modifier = Modifier,
) {
  var showTimeDialog by remember { mutableStateOf(false) }
  val displayText = BookingReminderManager.formatDisplayTime(timeValue24h)

  Box(modifier = modifier) {
    OutlinedTextField(
      value = displayText,
      onValueChange = {},
      readOnly = true,
      label = { Text(label, fontSize = 11.sp, maxLines = 1, overflow = TextOverflow.Ellipsis, color = TextPrimaryDark) },
      leadingIcon = {
        IconButton(
          onClick = { showTimeDialog = true },
          modifier = Modifier.size(36.dp)
        ) {
          Icon(
            imageVector = Icons.Default.Schedule,
            contentDescription = "Select 12-Hour Time (AM/PM)",
            tint = SidebarActiveBlue,
            modifier = Modifier.size(18.dp)
          )
        }
      },
      trailingIcon = {
        TextButton(onClick = { showTimeDialog = true }) {
          Text("AM/PM", fontSize = 11.sp, fontWeight = FontWeight.ExtraBold, color = SidebarActiveBlue)
        }
      },
      singleLine = true,
      shape = RoundedCornerShape(10.dp),
      colors = OutlinedTextFieldDefaults.colors(
        focusedBorderColor = SidebarActiveBlue,
        unfocusedBorderColor = Color(0xFF94B4E8),
        focusedContainerColor = Color.White,
        unfocusedContainerColor = Color.White,
        focusedTextColor = TextPrimaryDark,
        unfocusedTextColor = TextPrimaryDark
      ),
      modifier = Modifier
        .fillMaxWidth()
        .testTag("pickup_time_input_field")
    )
  }

  if (showTimeDialog) {
    val parts = timeValue24h.split(":")
    val initHour = parts.getOrNull(0)?.toIntOrNull()?.coerceIn(0, 23) ?: 9
    val initMinute = parts.getOrNull(1)?.filter { it.isDigit() }?.toIntOrNull()?.coerceIn(0, 59) ?: 0
    val timePickerState = rememberTimePickerState(
      initialHour = initHour,
      initialMinute = initMinute,
      is24Hour = false
    )

    AlertDialog(
      onDismissRequest = { showTimeDialog = false },
      title = { Text("Select Time (12-Hr AM/PM)", fontWeight = FontWeight.ExtraBold, fontSize = 16.sp, color = TextPrimaryDark) },
      text = {
        Box(modifier = Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
          TimePicker(state = timePickerState)
        }
      },
      confirmButton = {
        Button(
          onClick = {
            val formatted24h = String.format(Locale.US, "%02d:%02d", timePickerState.hour, timePickerState.minute)
            onTimeChange24h(formatted24h)
            showTimeDialog = false
          },
          colors = ButtonDefaults.buttonColors(containerColor = SidebarActiveBlue)
        ) {
          Text("Set Time", color = Color.White, fontWeight = FontWeight.Bold)
        }
      },
      dismissButton = {
        TextButton(onClick = { showTimeDialog = false }) {
          Text("Cancel", color = TextSecondarySlate, fontWeight = FontWeight.Bold)
        }
      }
    )
  }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun NewBookingDialog(
  defaultDate: String,
  initialBooking: Booking? = null,
  initialPickupTime: String = "",
  isInvoiceForm: Boolean = false,
  availableDrivers: List<Driver> = emptyList(),
  availableVehicles: List<Vehicle> = emptyList(),
  availableCustomers: List<Customer> = emptyList(),
  defaultGstPercent: Int = 0,
  onSelectSection: ((CrmSection) -> Unit)? = null,
  onDismiss: () -> Unit,
  onConfirm: (
    customerName: String,
    companyName: String,
    customerAddress: String,
    customerPhone: String,
    pickup: String,
    drop: String,
    tripPackage: String,
    category: String,
    vehicleModel: String,
    vehicleNumber: String,
    driverName: String,
    driverPhone: String,
    tripStatus: String,
    paymentStatus: String,
    paymentChannel: String,
    baseAmount: Long,
    tollCharges: Long,
    parkingCharges: Long,
    gstAmount: Long,
    expenseAmount: Long,
    fuelExpense: Long,
    driverBata: Long,
    tollExpense: Long,
    parkingExpense: Long,
    otherExpense: Long,
    distanceKm: Long,
    tripDate: String,
    pickupTime: String,
  ) -> Unit,
) {
  val isEditMode = initialBooking != null
  val normalizedDefaultDate = formatToDdMmYyyy(defaultDate)

  var customerName by remember(initialBooking) { mutableStateOf(initialBooking?.customerName ?: "") }
  var companyName by remember(initialBooking) { mutableStateOf(initialBooking?.companyName ?: "") }
  var customerAddress by remember(initialBooking) { mutableStateOf(initialBooking?.customerAddress ?: "") }
  var customerPhone by remember(initialBooking) { mutableStateOf(initialBooking?.customerPhone ?: "") }
  var pickup by remember(initialBooking) { mutableStateOf(initialBooking?.pickupLocation ?: "") }
  var drop by remember(initialBooking) { mutableStateOf(initialBooking?.dropLocation ?: "") }
  var tripPackage by remember(initialBooking) {
    mutableStateOf(normalizeTripDetailPackage(initialBooking?.tripPackage))
  }
  var category by remember(initialBooking) {
    mutableStateOf(cabOptionForCategory(initialBooking?.vehicleCategory).category)
  }
  var vehicleModel by remember(initialBooking) { mutableStateOf(initialBooking?.vehicleModel ?: "") }
  var vehicleNumber by remember(initialBooking) { mutableStateOf(initialBooking?.vehicleNumber ?: "") }
  var driverName by remember(initialBooking) { mutableStateOf(initialBooking?.driverName ?: "") }
  var driverPhone by remember(initialBooking) { mutableStateOf(initialBooking?.driverPhone ?: "") }
  val tripStatus = if (initialBooking?.tripStatus == "Cancelled") "Cancelled" else "Completed"
  var paymentStatus by remember(initialBooking) { mutableStateOf(initialBooking?.paymentStatus ?: "Paid") }
  var paymentChannel by remember(initialBooking) { mutableStateOf(initialBooking?.paymentChannel ?: "UPI") }
  var baseAmountText by remember(initialBooking) {
    mutableStateOf(if (initialBooking != null && initialBooking.baseAmount > 0L) initialBooking.baseAmount.toString() else "")
  }
  var tollChargesText by remember(initialBooking) {
    mutableStateOf(if (initialBooking != null && initialBooking.tollCharges > 0L) initialBooking.tollCharges.toString() else "")
  }
  var parkingChargesText by remember(initialBooking) {
    mutableStateOf(if (initialBooking != null && initialBooking.parkingCharges > 0L) initialBooking.parkingCharges.toString() else "")
  }
  var includeOptionalGst by remember(initialBooking) {
    mutableStateOf((initialBooking?.gstAmount ?: 0L) > 0L)
  }
  var selectedGstSlab by remember(initialBooking, defaultGstPercent) {
    val inferredSlab = if (initialBooking != null && initialBooking.baseAmount > 0L && initialBooking.gstAmount > 0L) {
      ((initialBooking.gstAmount * 100L) / initialBooking.baseAmount).toInt()
    } else if (defaultGstPercent > 0) {
      defaultGstPercent
    } else {
      5
    }
    mutableStateOf(if (inferredSlab in listOf(5, 12, 18)) inferredSlab else 5)
  }
  var distanceText by remember(initialBooking) {
    mutableStateOf(if (initialBooking != null && initialBooking.distanceKm > 0L) initialBooking.distanceKm.toString() else "")
  }
  var tripDate by remember(initialBooking) {
    val raw = initialBooking?.tripDate?.ifBlank { normalizedDefaultDate } ?: normalizedDefaultDate
    mutableStateOf(formatToDdMmYyyy(raw))
  }
  var pickupTime by remember(initialBooking, initialPickupTime) {
    mutableStateOf(initialPickupTime.ifBlank { BookingReminderManager.defaultPickupTime24h() })
  }

  // Integrated Trip Expenses Form state (Booking History New Booking screen)
  // Each expense field strictly maintains its own entered value (empty = 0; never split, duplicated, or added from other fields)
  var fuelExpenseText by remember(initialBooking) {
    mutableStateOf(if ((initialBooking?.fuelExpense ?: 0L) > 0L) initialBooking!!.fuelExpense.toString() else "")
  }
  var driverBataExpenseText by remember(initialBooking) {
    mutableStateOf(if ((initialBooking?.driverBata ?: 0L) > 0L) initialBooking!!.driverBata.toString() else "")
  }
  var tollExpenseText by remember(initialBooking) {
    mutableStateOf(if ((initialBooking?.tollExpense ?: 0L) > 0L) initialBooking!!.tollExpense.toString() else "")
  }
  var permitParkingExpenseText by remember(initialBooking) {
    mutableStateOf(if ((initialBooking?.parkingExpense ?: 0L) > 0L) initialBooking!!.parkingExpense.toString() else "")
  }
  var otherExpenseText by remember(initialBooking) {
    mutableStateOf(if ((initialBooking?.otherExpense ?: 0L) > 0L) initialBooking!!.otherExpense.toString() else "")
  }
  var validationError by remember(initialBooking) { mutableStateOf<String?>(null) }

  val liveBase = (baseAmountText.trim().toLongOrNull() ?: 0L).coerceAtLeast(0L)
  val liveToll = (tollChargesText.trim().toLongOrNull() ?: 0L).coerceAtLeast(0L)
  val liveParking = (parkingChargesText.trim().toLongOrNull() ?: 0L).coerceAtLeast(0L)
  val liveGst = if (includeOptionalGst) (liveBase * selectedGstSlab) / 100L else 0L
  val liveTotal = liveBase + liveToll + liveParking + liveGst

  val liveFuelExpense = (fuelExpenseText.trim().toLongOrNull() ?: 0L).coerceAtLeast(0L)
  val liveDriverBataExpense = (driverBataExpenseText.trim().toLongOrNull() ?: 0L).coerceAtLeast(0L)
  val liveTollExpense = (tollExpenseText.trim().toLongOrNull() ?: 0L).coerceAtLeast(0L)
  val livePermitParkingExpense = (permitParkingExpenseText.trim().toLongOrNull() ?: 0L).coerceAtLeast(0L)
  val liveOtherExpense = (otherExpenseText.trim().toLongOrNull() ?: 0L).coerceAtLeast(0L)
  val liveTotalTripExpenses = liveFuelExpense + liveDriverBataExpense + liveTollExpense + livePermitParkingExpense + liveOtherExpense
  val liveNetTripProfit = liveTotal - liveTotalTripExpenses - liveGst

  CrmFormModalShell(
    badgeText = when {
      isInvoiceForm && isEditMode -> "EDIT INVOICE DETAILS"
      isInvoiceForm -> "NEW INVOICE GENERATION"
      isEditMode -> "UPDATE BOOKING & TRIP EXPENSES"
      else -> "NEW BOOKING • DETAILS + TRIP EXPENSES"
    },
    badgeBg = KpiGreenBg,
    badgeFg = NewBookingGreen,
    title = when {
      isInvoiceForm && isEditMode -> "Edit Invoice Details"
      isInvoiceForm -> "Generate New Invoice"
      isEditMode -> "Edit Booking & Trip Expenses"
      else -> "New Booking (Details & Trip Expenses)"
    },
    subtitle = if (isInvoiceForm) {
      "Complete all invoice details in one form."
    } else {
      "Complete Booking Details and Trip Expenses."
    },
    primaryButtonText = when {
      isInvoiceForm -> "Save Invoice & PDF"
      isEditMode -> "Update Booking"
      else -> "Save Booking"
    },
    primaryButtonColor = NewBookingGreen,
    showPrimaryButton = true,
    primaryButtonEnabled = true,
    primaryButtonHelperText = null,
    activeSection = if (isInvoiceForm) CrmSection.INVOICES_BILLING else CrmSection.BOOKING_HISTORY,
    driverCount = availableDrivers.size,
    onSelectSection = onSelectSection,
    onClearFields = {
      customerName = ""
      companyName = ""
      customerAddress = ""
      customerPhone = ""
      pickup = ""
      drop = ""
      tripPackage = "One-Way Cab"
      category = "Sedan"
      vehicleModel = ""
      vehicleNumber = ""
      driverName = ""
      driverPhone = ""
      baseAmountText = ""
      tollChargesText = ""
      parkingChargesText = ""
      includeOptionalGst = false
      distanceText = ""
      fuelExpenseText = ""
      driverBataExpenseText = ""
      tollExpenseText = ""
      permitParkingExpenseText = ""
      otherExpenseText = ""
      validationError = null
    },
    onDismiss = onDismiss,
    onConfirm = {
      val cleanCustomer = customerName.trim()
      val cleanPickup = pickup.trim()
      val cleanDrop = drop.trim()
      val parsedBase = baseAmountText.trim().toLongOrNull()
      val parsedToll = if (tollChargesText.isBlank()) 0L else tollChargesText.trim().toLongOrNull()
      val parsedParking = if (parkingChargesText.isBlank()) 0L else parkingChargesText.trim().toLongOrNull()
      val parsedFuelExp = if (fuelExpenseText.isBlank()) 0L else fuelExpenseText.trim().toLongOrNull()
      val parsedBata = if (driverBataExpenseText.isBlank()) 0L else driverBataExpenseText.trim().toLongOrNull()
      val parsedTollExp = if (tollExpenseText.isBlank()) 0L else tollExpenseText.trim().toLongOrNull()
      val parsedPermitExp = if (permitParkingExpenseText.isBlank()) 0L else permitParkingExpenseText.trim().toLongOrNull()
      val parsedOtherExp = if (otherExpenseText.isBlank()) 0L else otherExpenseText.trim().toLongOrNull()

      val errorMsg = when {
        cleanCustomer.isEmpty() -> "Please enter Customer Name in the Booking Details Form."
        cleanPickup.isEmpty() -> "Please enter Pickup Location in the Booking Details Form."
        cleanDrop.isEmpty() -> "Please enter Drop Location in the Booking Details Form."
        baseAmountText.trim().isNotEmpty() && (parsedBase == null || parsedBase < 0L) -> "Base Fare must be a valid non-negative number."
        parsedToll == null || parsedToll < 0L -> "Toll charges must be a valid non-negative number."
        parsedParking == null || parsedParking < 0L -> "Parking charges must be a valid non-negative number."
        !isInvoiceForm && (parsedFuelExp == null || parsedFuelExp < 0L || parsedBata == null || parsedBata < 0L || parsedTollExp == null || parsedTollExp < 0L || parsedPermitExp == null || parsedPermitExp < 0L || parsedOtherExp == null || parsedOtherExp < 0L) ->
          "All Trip Expenses fields must be valid non-negative numbers."
        else -> null
      }

      if (errorMsg != null) {
        validationError = errorMsg
        return@CrmFormModalShell
      }

      validationError = null
      val resolvedBase = (parsedBase ?: 0L).coerceAtLeast(0L)
      val resolvedToll = parsedToll!!.coerceAtLeast(0L)
      val resolvedParking = parsedParking!!.coerceAtLeast(0L)
      val resolvedGst = if (includeOptionalGst) (resolvedBase * selectedGstSlab) / 100L else 0L

      val resolvedFuelExp: Long
      val resolvedBataExp: Long
      val resolvedTollExp: Long
      val resolvedParkingExp: Long
      val resolvedOtherExp: Long
      val resolvedExpenseAmount: Long

      if (isInvoiceForm) {
        resolvedFuelExp = (initialBooking?.fuelExpense ?: 0L).coerceAtLeast(0L)
        resolvedBataExp = (initialBooking?.driverBata ?: 0L).coerceAtLeast(0L)
        resolvedTollExp = (initialBooking?.tollExpense ?: 0L).coerceAtLeast(0L)
        resolvedParkingExp = (initialBooking?.parkingExpense ?: 0L).coerceAtLeast(0L)
        resolvedOtherExp = (initialBooking?.otherExpense ?: 0L).coerceAtLeast(0L)
        resolvedExpenseAmount = resolvedFuelExp + resolvedBataExp + resolvedTollExp + resolvedParkingExp + resolvedOtherExp
      } else {
        resolvedFuelExp = parsedFuelExp!!.coerceAtLeast(0L)
        resolvedBataExp = parsedBata!!.coerceAtLeast(0L)
        resolvedTollExp = parsedTollExp!!.coerceAtLeast(0L)
        resolvedParkingExp = parsedPermitExp!!.coerceAtLeast(0L)
        resolvedOtherExp = parsedOtherExp!!.coerceAtLeast(0L)
        resolvedExpenseAmount = resolvedFuelExp + resolvedBataExp + resolvedTollExp + resolvedParkingExp + resolvedOtherExp
      }

      onConfirm(
        cleanCustomer,
        companyName.trim(),
        customerAddress.trim(),
        customerPhone.trim(),
        cleanPickup,
        cleanDrop,
        tripPackage,
        category,
        vehicleModel.trim(),
        vehicleNumber.trim(),
        driverName.trim(),
        driverPhone.trim(),
        tripStatus,
        paymentStatus,
        paymentChannel,
        resolvedBase,
        resolvedToll,
        resolvedParking,
        resolvedGst,
        resolvedExpenseAmount,
        resolvedFuelExp,
        resolvedBataExp,
        resolvedTollExp,
        resolvedParkingExp,
        resolvedOtherExp,
        (distanceText.trim().toLongOrNull() ?: 0L).coerceAtLeast(0L),
        formatToDdMmYyyy(tripDate.ifBlank { normalizedDefaultDate }),
        pickupTime.ifBlank { BookingReminderManager.defaultPickupTime24h() }
      )
      onDismiss()
    }
  ) {
    if (!validationError.isNullOrBlank()) {
      Surface(
        color = Color(0xFFFEE2E2),
        shape = RoundedCornerShape(12.dp),
        border = BorderStroke(1.dp, KpiRedIcon.copy(alpha = 0.5f)),
        modifier = Modifier
          .fillMaxWidth()
          .testTag("booking_form_validation_error")
      ) {
        Text(
          text = validationError.orEmpty(),
          color = KpiRedIcon,
          fontSize = 12.sp,
          fontWeight = FontWeight.Bold,
          modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp)
        )
      }
    }

    UnifiedFormContainer {
      if (!isInvoiceForm) {
        Surface(
          color = Color(0xFFEFF6FF),
          shape = RoundedCornerShape(10.dp),
          border = BorderStroke(1.5.dp, Color(0xFF93C5FD)),
          modifier = Modifier
            .fillMaxWidth()
            .testTag("booking_details_form_section")
        ) {
          Row(
            modifier = Modifier
              .fillMaxWidth()
              .padding(horizontal = 12.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
          ) {
            Column(modifier = Modifier.weight(1f)) {
              Text(
                text = "1. Booking Details Form",
                fontSize = 14.sp,
                fontWeight = FontWeight.ExtraBold,
                color = SidebarActiveBlue
              )
              Text(
                text = "Enter customer, trip route, cab & vehicle, driver, and billing details.",
                fontSize = 11.sp,
                color = TextPrimaryDark
              )
            }
            Surface(
              color = SidebarActiveBlue,
              shape = RoundedCornerShape(50)
            ) {
              Text(
                text = "STEP 1 OF 2",
                fontSize = 10.sp,
                fontWeight = FontWeight.ExtraBold,
                color = Color.White,
                modifier = Modifier.padding(horizontal = 9.dp, vertical = 4.dp)
              )
            }
          }
        }
      }
      if (availableCustomers.isNotEmpty()) {
        val customerOptions = listOf("Enter New Customer") + availableCustomers.map { "${it.name} (${it.phone})" }
        var selectedCustomerLabel by remember { mutableStateOf("Enter New Customer") }
        FormSelectDropdown(
          selectedValue = selectedCustomerLabel,
          options = customerOptions,
          onValueSelected = { label ->
            selectedCustomerLabel = label
            val matched = availableCustomers.firstOrNull { "${it.name} (${it.phone})" == label }
            if (matched != null) {
              customerName = matched.name
              customerPhone = matched.phone
              customerAddress = matched.address
              companyName = matched.companyName.ifBlank { matched.address }
            }
          },
          label = "Select Saved Customer",
          icon = Icons.Default.Person,
          modifier = Modifier.fillMaxWidth()
        )
      }

      FormFieldInput(
        value = customerName,
        onValueChange = { customerName = it },
        label = "Customer Name",
        placeholder = "Enter customer name",
        icon = Icons.Default.Person,
        modifier = Modifier.fillMaxWidth()
      )
      FormFieldInput(
        value = companyName,
        onValueChange = { companyName = it },
        label = "Company Name",
        placeholder = "Enter company name",
        icon = Icons.Default.Business,
        modifier = Modifier.fillMaxWidth()
      )
      FormFieldInput(
        value = customerAddress,
        onValueChange = { customerAddress = it },
        label = "Customer Address",
        placeholder = "Enter customer address",
        icon = Icons.Default.LocationOn,
        modifier = Modifier.fillMaxWidth().testTag("booking_customer_address_input")
      )
      FormFieldInput(
        value = customerPhone,
        onValueChange = { customerPhone = it },
        label = "Contact Mobile",
        placeholder = "Enter mobile number",
        icon = Icons.Default.Phone,
        modifier = Modifier.fillMaxWidth()
      )
      FormCalendarDateField(
        dateValue = tripDate,
        onDateChange = { tripDate = it },
        label = "Pickup Date (DD-MM-YYYY)",
        modifier = Modifier.fillMaxWidth()
      )
      FormPickupTimeField(
        timeValue24h = pickupTime,
        onTimeChange24h = { pickupTime = it },
        label = "Pickup Time (2h Before Alert • Every 30m)",
        modifier = Modifier.fillMaxWidth()
      )
      HorizontalDivider(color = CardBorder.copy(alpha = 0.65f), modifier = Modifier.padding(vertical = 2.dp))
      FormFieldInput(
        value = pickup,
        onValueChange = { pickup = it },
        label = "Pickup Location",
        placeholder = "Enter pickup location",
        icon = Icons.Default.LocationOn,
        modifier = Modifier.fillMaxWidth()
      )
      FormFieldInput(
        value = drop,
        onValueChange = { drop = it },
        label = "Drop Location",
        placeholder = "Enter drop location",
        icon = Icons.Default.Route,
        modifier = Modifier.fillMaxWidth()
      )
      FormFieldInput(
        value = distanceText,
        onValueChange = { distanceText = it },
        label = "Distance (km)",
        placeholder = "Enter distance in km",
        icon = Icons.Default.Speed,
        isNumeric = true,
        modifier = Modifier.fillMaxWidth()
      )
      val activeCabSpec = cabOptionForCategory(category)
      FormSelectDropdown(
        selectedValue = activeCabSpec.label,
        options = CAB_SELECT_LABELS,
        onValueSelected = { selectedLabel ->
          val spec = cabOptionForLabel(selectedLabel)
          category = spec.category
        },
        label = "Select Cab",
        icon = Icons.Default.DirectionsCar,
        modifier = Modifier.fillMaxWidth(),
        testTagName = "select_fleet_category"
      )
      FormSelectDropdown(
        selectedValue = tripPackage,
        options = TRIP_DETAIL_PACKAGES,
        onValueSelected = { tripPackage = it },
        label = "Trip Details",
        icon = Icons.Default.Route,
        modifier = Modifier.fillMaxWidth(),
        testTagName = "select_trip_details"
      )
      HorizontalDivider(color = CardBorder.copy(alpha = 0.65f), modifier = Modifier.padding(vertical = 2.dp))
      if (availableVehicles.isNotEmpty()) {
        val vehicleOptions = listOf("Custom Vehicle Entry") + availableVehicles.map { "${it.modelName} (${it.registrationNumber})" }
        var selectedVehicleOption by remember { mutableStateOf("Custom Vehicle Entry") }
        FormSelectDropdown(
          selectedValue = selectedVehicleOption,
          options = vehicleOptions,
          onValueSelected = { selected ->
            selectedVehicleOption = selected
            val matched = availableVehicles.firstOrNull { "${it.modelName} (${it.registrationNumber})" == selected }
            if (matched != null) {
              vehicleModel = matched.modelName
              vehicleNumber = matched.registrationNumber
              category = cabOptionForCategory(matched.category).category
            }
          },
          label = "Select Saved Fleet Vehicle",
          icon = Icons.Default.DirectionsCar,
          modifier = Modifier.fillMaxWidth()
        )
      }

      FormFieldInput(
        value = vehicleModel,
        onValueChange = { vehicleModel = it },
        label = "Vehicle Model",
        placeholder = "",
        icon = Icons.Default.DirectionsCar,
        modifier = Modifier.fillMaxWidth().testTag("booking_vehicle_model_input")
      )
      FormFieldInput(
        value = vehicleNumber,
        onValueChange = { vehicleNumber = it },
        label = "Vehicle Reg. No.",
        placeholder = "",
        icon = Icons.Default.DirectionsCar,
        allCaps = true,
        modifier = Modifier.fillMaxWidth().testTag("booking_vehicle_reg_no_input")
      )

      if (availableDrivers.isNotEmpty()) {
        val driverOptions = listOf("Custom Driver Entry") + availableDrivers.map { "${it.name} (${it.phone})" }
        var selectedDriverOption by remember { mutableStateOf("Custom Driver Entry") }
        FormSelectDropdown(
          selectedValue = selectedDriverOption,
          options = driverOptions,
          onValueSelected = { selected ->
            selectedDriverOption = selected
            val matched = availableDrivers.firstOrNull { "${it.name} (${it.phone})" == selected }
            if (matched != null) {
              driverName = matched.name
              driverPhone = matched.phone
            }
          },
          label = "Select Saved Driver",
          icon = Icons.Default.Badge,
          modifier = Modifier.fillMaxWidth()
        )
      }

      FormFieldInput(
        value = driverName,
        onValueChange = { driverName = it },
        label = "Driver Name",
        placeholder = "Enter driver name",
        icon = Icons.Default.Badge,
        modifier = Modifier.fillMaxWidth()
      )
      FormFieldInput(
        value = driverPhone,
        onValueChange = { driverPhone = it },
        label = "Driver Mobile",
        placeholder = "Enter driver phone",
        icon = Icons.Default.Phone,
        modifier = Modifier.fillMaxWidth()
      )
      HorizontalDivider(color = CardBorder.copy(alpha = 0.65f), modifier = Modifier.padding(vertical = 2.dp))
      FormFieldInput(
        value = baseAmountText,
        onValueChange = { baseAmountText = it },
        label = "Base Fare (₹)",
        placeholder = "Enter base fare",
        icon = Icons.Default.CurrencyRupee,
        isNumeric = true,
        modifier = Modifier.fillMaxWidth()
      )
      FormFieldInput(
        value = tollChargesText,
        onValueChange = { tollChargesText = it },
        label = "Toll / FASTag Charges (₹)",
        placeholder = "0",
        icon = Icons.Default.Route,
        isNumeric = true,
        modifier = Modifier.fillMaxWidth()
      )
      FormFieldInput(
        value = parkingChargesText,
        onValueChange = { parkingChargesText = it },
        label = "Parking Charges (₹)",
        placeholder = "0",
        icon = Icons.Default.LocationOn,
        isNumeric = true,
        modifier = Modifier.fillMaxWidth()
      )

      // GST Select Tabs Stacked Up and Down
      Column(
        modifier = Modifier
          .fillMaxWidth()
          .clip(RoundedCornerShape(10.dp))
          .background(CanvasBackground)
          .border(1.dp, CardBorder, RoundedCornerShape(10.dp))
          .padding(horizontal = 8.dp, vertical = 8.dp),
        verticalArrangement = Arrangement.spacedBy(6.dp)
      ) {
        Text(
          text = "GST Select Tabs",
          fontSize = 11.sp,
          fontWeight = FontWeight.ExtraBold,
          color = SidebarActiveBlue
        )
        FilterChip(
          selected = !includeOptionalGst,
          onClick = { includeOptionalGst = false },
          label = { Text("0% GST (No GST)", fontSize = 11.sp, fontWeight = FontWeight.ExtraBold) },
          colors = FilterChipDefaults.filterChipColors(
            selectedContainerColor = SidebarActiveBlue,
            selectedLabelColor = Color.White
          ),
          modifier = Modifier.fillMaxWidth()
        )
        listOf(5, 12, 18).forEach { slab ->
          FilterChip(
            selected = includeOptionalGst && selectedGstSlab == slab,
            onClick = {
              includeOptionalGst = true
              selectedGstSlab = slab
            },
            label = { Text("$slab% GST Slab", fontSize = 11.sp, fontWeight = FontWeight.ExtraBold) },
            colors = FilterChipDefaults.filterChipColors(
              selectedContainerColor = SidebarActiveBlue,
              selectedLabelColor = Color.White
            ),
            modifier = Modifier.fillMaxWidth()
          )
        }
      }

      FormSelectDropdown(
        selectedValue = paymentStatus,
        options = PAYMENT_STATUSES,
        onValueSelected = { paymentStatus = it },
        label = "Payment Status",
        icon = Icons.Default.ReceiptLong,
        modifier = Modifier.fillMaxWidth(),
        testTagName = "select_payment_status"
      )

      FormSelectDropdown(
        selectedValue = paymentChannel,
        options = PAYMENT_CHANNELS,
        onValueSelected = { paymentChannel = it },
        label = "Select Payment Channel",
        icon = Icons.Default.Payment,
        modifier = Modifier.fillMaxWidth(),
        testTagName = "select_payment_channel"
      )

      // Live Invoice Breakdown Preview Card (Stacked Up and Down)
      Surface(
        color = KpiGreenBg,
        shape = RoundedCornerShape(10.dp),
        border = BorderStroke(1.dp, KpiGreenIcon.copy(alpha = 0.3f)),
        modifier = Modifier.fillMaxWidth()
      ) {
        Column(
          modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 10.dp, vertical = 8.dp),
          verticalArrangement = Arrangement.spacedBy(4.dp)
        ) {
          Text(
            text = "Base: ${formatInr(liveBase)} • Toll: ${formatInr(liveToll)} • Park: ${formatInr(liveParking)}",
            fontSize = 11.sp,
            color = TextPrimaryDark
          )
          Text(
            text = if (includeOptionalGst) "GST ($selectedGstSlab%): ${formatInr(liveGst)}" else "GST: ₹0 (0%)",
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold,
            color = KpiGreenIcon
          )
          Text(
            text = "TOTAL: ${formatInr(liveTotal)}",
            fontSize = 15.sp,
            fontWeight = FontWeight.ExtraBold,
            color = TextPrimaryDark
          )
        }
      }
    }

    // Form 2: Integrated Trip Expenses Form (sharp, high-contrast, identical clarity to Booking Details Form)
    if (!isInvoiceForm) {
      Column(
        modifier = Modifier
          .fillMaxWidth()
          .clip(RoundedCornerShape(14.dp))
          .background(Color.White)
          .border(1.5.dp, Color(0xFFCBD9F3), RoundedCornerShape(14.dp))
          .padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp)
      ) {
        Surface(
          color = Color(0xFFFFF7ED),
          shape = RoundedCornerShape(10.dp),
          border = BorderStroke(1.5.dp, Color(0xFFFB923C)),
          modifier = Modifier
            .fillMaxWidth()
            .testTag("trip_expenses_form_section")
        ) {
          Row(
            modifier = Modifier
              .fillMaxWidth()
              .padding(horizontal = 12.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
          ) {
            Text(
              text = "2. Trip Expenses Form",
              fontSize = 14.sp,
              fontWeight = FontWeight.ExtraBold,
              color = Color(0xFF9A3412)
            )
            Surface(
              color = Color(0xFFEA580C),
              shape = RoundedCornerShape(50)
            ) {
              Text(
                text = "STEP 2 OF 2",
                fontSize = 10.sp,
                fontWeight = FontWeight.ExtraBold,
                color = Color.White,
                modifier = Modifier.padding(horizontal = 9.dp, vertical = 4.dp)
              )
            }
          }
        }

        FormFieldInput(
          value = fuelExpenseText,
          onValueChange = {
            fuelExpenseText = it
            validationError = null
          },
          label = "Fuel Expenses (₹)",
          placeholder = "0",
          icon = Icons.Default.LocalGasStation,
          isNumeric = true,
          modifier = Modifier
            .fillMaxWidth()
            .testTag("booking_fuel_expense_input")
        )

        FormFieldInput(
          value = driverBataExpenseText,
          onValueChange = {
            driverBataExpenseText = it
            validationError = null
          },
          label = "Driver Bata / Allowance (₹)",
          placeholder = "0",
          icon = Icons.Default.Badge,
          isNumeric = true,
          modifier = Modifier
            .fillMaxWidth()
            .testTag("booking_driver_bata_input")
        )

        FormFieldInput(
          value = tollExpenseText,
          onValueChange = {
            tollExpenseText = it
            validationError = null
          },
          label = "Toll Gate / FASTag Expense (₹)",
          placeholder = "0",
          icon = Icons.Default.Route,
          isNumeric = true,
          modifier = Modifier
            .fillMaxWidth()
            .testTag("booking_toll_expense_input")
        )

        FormFieldInput(
          value = permitParkingExpenseText,
          onValueChange = {
            permitParkingExpenseText = it
            validationError = null
          },
          label = "Parking / Permit Expense (₹)",
          placeholder = "0",
          icon = Icons.Default.LocationOn,
          isNumeric = true,
          modifier = Modifier
            .fillMaxWidth()
            .testTag("booking_permit_expense_input")
        )

        FormFieldInput(
          value = otherExpenseText,
          onValueChange = {
            otherExpenseText = it
            validationError = null
          },
          label = "Other / Misc Expense (₹)",
          placeholder = "0",
          icon = Icons.Default.CurrencyRupee,
          isNumeric = true,
          modifier = Modifier
            .fillMaxWidth()
            .testTag("booking_other_expense_input")
        )

        Surface(
          color = Color(0xFFF8FAFC),
          shape = RoundedCornerShape(10.dp),
          border = BorderStroke(1.5.dp, Color(0xFFCBD9F3)),
          modifier = Modifier.fillMaxWidth()
        ) {
          Column(
            modifier = Modifier
              .fillMaxWidth()
              .padding(horizontal = 12.dp, vertical = 10.dp),
            verticalArrangement = Arrangement.spacedBy(4.dp)
          ) {
            Text(
              text = "Total Trip Expenses: ${formatInr(liveTotalTripExpenses)}",
              fontSize = 13.sp,
              fontWeight = FontWeight.ExtraBold,
              color = TextPrimaryDark
            )
            Text(
              text = "Estimated Net Profit: ${formatInr(liveNetTripProfit)}",
              fontSize = 12.5.sp,
              fontWeight = FontWeight.ExtraBold,
              color = if (liveNetTripProfit >= 0L) KpiGreenIcon else KpiRedIcon
            )
          }
        }
      }
    }
  }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun AddDriverDialog(
  initialDriver: Driver? = null,
  availableVehicles: List<Vehicle> = emptyList(),
  onSelectSection: ((CrmSection) -> Unit)? = null,
  onDismiss: () -> Unit,
  onConfirm: (
    name: String,
    phone: String,
    address: String,
    licenseNumber: String,
    aadharNumber: String,
    selfiePhotoUri: String,
    documentsUploaded: String,
    assignedVehicle: String,
    vehicleCategory: String,
    status: String,
    tripsCompleted: Long,
    earningsTotal: Long,
  ) -> Unit,
) {
  val isEditMode = initialDriver != null
  var name by remember(initialDriver) { mutableStateOf(initialDriver?.name ?: "") }
  var phone by remember(initialDriver) { mutableStateOf(initialDriver?.phone ?: "") }
  var address by remember(initialDriver) { mutableStateOf(initialDriver?.address ?: "") }
  var license by remember(initialDriver) { mutableStateOf(initialDriver?.licenseNumber ?: "") }
  var aadharNumber by remember(initialDriver) { mutableStateOf(initialDriver?.aadharNumber ?: "") }
  var selfiePhotoUri by remember(initialDriver) { mutableStateOf(initialDriver?.selfiePhotoUri ?: "") }
  var documentsUploaded by remember(initialDriver) { mutableStateOf(initialDriver?.documentsUploaded ?: "") }
  var vehicle by remember(initialDriver) { mutableStateOf(initialDriver?.assignedVehicle ?: "") }
  var category by remember(initialDriver) {
    mutableStateOf(normalizeFleetCategory(initialDriver?.vehicleCategory))
  }
  var status by remember(initialDriver) { mutableStateOf(initialDriver?.status ?: "Available") }
  var tripsText by remember(initialDriver) {
    mutableStateOf(if (initialDriver != null && initialDriver.tripsCompleted > 0L) initialDriver.tripsCompleted.toString() else "0")
  }
  var earningsText by remember(initialDriver) {
    mutableStateOf(if (initialDriver != null && initialDriver.earningsTotal > 0L) initialDriver.earningsTotal.toString() else "0")
  }

  fun appendDriverDocumentItem(label: String, fileName: String) {
    val item = "$label ($fileName)"
    val existingItems = documentsUploaded
      .split(",")
      .map { it.trim() }
      .filter { it.isNotBlank() }
    val updated = (existingItems + item).distinct().joinToString(", ")
    documentsUploaded = updated.take(480)
  }

  val selfiePhotoPickerLauncher = rememberLauncherForActivityResult(
    contract = ActivityResultContracts.PickVisualMedia()
  ) { uri ->
    if (uri != null) {
      val fileName = uri.lastPathSegment?.substringAfterLast('/')?.ifBlank { "photo.jpg" } ?: "photo.jpg"
      selfiePhotoUri = "Selfie Photo Uploaded ($fileName)".take(480)
    }
  }

  val selfieCameraLauncher = rememberLauncherForActivityResult(
    contract = ActivityResultContracts.TakePicturePreview()
  ) { bitmap ->
    if (bitmap != null) {
      selfiePhotoUri = "Driver Selfie Captured (${bitmap.width}x${bitmap.height})".take(480)
    }
  }

  val licenseDocLauncher = rememberLauncherForActivityResult(
    contract = ActivityResultContracts.OpenDocument()
  ) { uri ->
    if (uri != null) {
      val fileName = uri.lastPathSegment?.substringAfterLast('/')?.ifBlank { "license.pdf" } ?: "license.pdf"
      appendDriverDocumentItem("DL Document", fileName)
    }
  }

  val aadharDocLauncher = rememberLauncherForActivityResult(
    contract = ActivityResultContracts.OpenDocument()
  ) { uri ->
    if (uri != null) {
      val fileName = uri.lastPathSegment?.substringAfterLast('/')?.ifBlank { "aadhar.pdf" } ?: "aadhar.pdf"
      appendDriverDocumentItem("Aadhar Card", fileName)
    }
  }

  val otherDocLauncher = rememberLauncherForActivityResult(
    contract = ActivityResultContracts.OpenDocument()
  ) { uri ->
    if (uri != null) {
      val fileName = uri.lastPathSegment?.substringAfterLast('/')?.ifBlank { "document.pdf" } ?: "document.pdf"
      appendDriverDocumentItem("Badge / Verification Doc", fileName)
    }
  }

  CrmFormModalShell(
    badgeText = if (isEditMode) "UPDATE DRIVER RECORD" else "DRIVER FORM",
    badgeBg = KpiPurpleBg,
    badgeFg = KpiPurpleIcon,
    title = if (isEditMode) "Edit Driver Details" else "Add Driver Details",
    subtitle = "Complete all driver details in one form.",
    primaryButtonText = if (isEditMode) "Update Driver" else "Save Driver",
    primaryButtonColor = SidebarActiveBlue,
    activeSection = CrmSection.DRIVER_ROSTER,
    onSelectSection = onSelectSection,
    onClearFields = {
      name = ""
      phone = ""
      address = ""
      license = ""
      aadharNumber = ""
      selfiePhotoUri = ""
      documentsUploaded = ""
      vehicle = ""
      category = "Sedan"
      tripsText = "0"
      earningsText = "0"
    },
    onDismiss = onDismiss,
    onConfirm = {
      onConfirm(
        name.trim(),
        phone.trim(),
        address.trim(),
        license.trim(),
        aadharNumber.trim(),
        selfiePhotoUri.trim(),
        documentsUploaded.trim(),
        vehicle.trim(),
        category,
        status,
        tripsText.toLongOrNull() ?: 0L,
        earningsText.toLongOrNull() ?: 0L
      )
      onDismiss()
    }
  ) {
    UnifiedFormContainer {
      FormFieldInput(
        value = name,
        onValueChange = { name = it },
        label = "Driver Name",
        placeholder = "Enter driver full name",
        icon = Icons.Default.Person,
        modifier = Modifier.fillMaxWidth().testTag("driver_name_input")
      )
      FormFieldInput(
        value = phone,
        onValueChange = { phone = it },
        label = "Driver Phone",
        placeholder = "Enter phone number",
        icon = Icons.Default.Phone,
        modifier = Modifier.fillMaxWidth().testTag("driver_phone_input")
      )
      FormFieldInput(
        value = license,
        onValueChange = { license = it.uppercase() },
        label = "Driving License No.",
        placeholder = "Enter DL number",
        icon = Icons.Default.Badge,
        modifier = Modifier.fillMaxWidth().testTag("driver_license_input")
      )
      FormFieldInput(
        value = aadharNumber,
        onValueChange = { aadharNumber = it },
        label = "Aadhar Card No.",
        placeholder = "Enter 12-digit Aadhar number",
        icon = Icons.Default.Badge,
        isNumeric = true,
        modifier = Modifier.fillMaxWidth().testTag("driver_aadhar_input")
      )
      FormFieldInput(
        value = address,
        onValueChange = { address = it },
        label = "Driver Residential Address",
        placeholder = "Enter residential address",
        icon = Icons.Default.LocationOn,
        singleLine = false,
        modifier = Modifier.fillMaxWidth().testTag("driver_address_input")
      )
      HorizontalDivider(color = CardBorder.copy(alpha = 0.65f), modifier = Modifier.padding(vertical = 2.dp))
      Surface(
        color = Color(0xFFF4F8FF),
        shape = RoundedCornerShape(14.dp),
        border = BorderStroke(1.dp, SidebarActiveBlue.copy(alpha = 0.25f)),
        modifier = Modifier
          .fillMaxWidth()
          .testTag("driver_documents_upload_section_dialog")
      ) {
        Column(
          modifier = Modifier.padding(12.dp),
          verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
          Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
          ) {
            Icon(
              Icons.Default.UploadFile,
              contentDescription = null,
              tint = SidebarActiveBlue,
              modifier = Modifier.size(18.dp)
            )
            Column(modifier = Modifier.weight(1f)) {
              Text(
                text = "Driver Documents Upload Section",
                fontWeight = FontWeight.ExtraBold,
                fontSize = 13.5.sp,
                color = TextPrimaryDark
              )
              Text(
                text = "Upload Driver Selfie, Driving License (DL), Aadhar Card, and Police Verification / Badge documents.",
                fontSize = 11.sp,
                color = TextSecondarySlate
              )
            }
          }

          Button(
            onClick = {
              selfiePhotoPickerLauncher.launch(
                PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
              )
            },
            colors = ButtonDefaults.buttonColors(containerColor = SidebarActiveBlue),
            shape = RoundedCornerShape(10.dp),
            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 9.dp),
            modifier = Modifier.fillMaxWidth().testTag("upload_driver_selfie_button")
          ) {
            Icon(Icons.Default.CameraAlt, contentDescription = null, modifier = Modifier.size(15.dp))
            Spacer(modifier = Modifier.width(6.dp))
            Text("Upload Selfie from Gallery", fontWeight = FontWeight.Bold, fontSize = 11.5.sp)
          }

          OutlinedButton(
            onClick = { selfieCameraLauncher.launch(null) },
            shape = RoundedCornerShape(10.dp),
            border = BorderStroke(1.dp, SidebarActiveBlue),
            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 9.dp),
            modifier = Modifier.fillMaxWidth().testTag("capture_driver_selfie_button")
          ) {
            Icon(Icons.Default.CameraAlt, contentDescription = null, tint = SidebarActiveBlue, modifier = Modifier.size(15.dp))
            Spacer(modifier = Modifier.width(6.dp))
            Text("Capture Camera Selfie", color = SidebarActiveBlue, fontWeight = FontWeight.Bold, fontSize = 11.5.sp)
          }

          OutlinedButton(
            onClick = { licenseDocLauncher.launch(arrayOf("application/pdf", "image/*")) },
            shape = RoundedCornerShape(10.dp),
            border = BorderStroke(1.dp, KpiTealIcon),
            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 9.dp),
            modifier = Modifier.fillMaxWidth().testTag("upload_driver_dl_doc_button")
          ) {
            Icon(Icons.Default.UploadFile, contentDescription = null, tint = KpiTealIcon, modifier = Modifier.size(15.dp))
            Spacer(modifier = Modifier.width(6.dp))
            Text("Upload Driving License (DL)", color = KpiTealIcon, fontWeight = FontWeight.Bold, fontSize = 11.5.sp)
          }

          OutlinedButton(
            onClick = { aadharDocLauncher.launch(arrayOf("application/pdf", "image/*")) },
            shape = RoundedCornerShape(10.dp),
            border = BorderStroke(1.dp, KpiTealIcon),
            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 9.dp),
            modifier = Modifier.fillMaxWidth().testTag("upload_driver_aadhar_doc_button")
          ) {
            Icon(Icons.Default.UploadFile, contentDescription = null, tint = KpiTealIcon, modifier = Modifier.size(15.dp))
            Spacer(modifier = Modifier.width(6.dp))
            Text("Upload Aadhar Card Document", color = KpiTealIcon, fontWeight = FontWeight.Bold, fontSize = 11.5.sp)
          }

          OutlinedButton(
            onClick = { otherDocLauncher.launch(arrayOf("application/pdf", "image/*")) },
            shape = RoundedCornerShape(10.dp),
            border = BorderStroke(1.dp, KpiTealIcon),
            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 9.dp),
            modifier = Modifier.fillMaxWidth().testTag("upload_driver_other_doc_button")
          ) {
            Icon(Icons.Default.UploadFile, contentDescription = null, tint = KpiTealIcon, modifier = Modifier.size(15.dp))
            Spacer(modifier = Modifier.width(6.dp))
            Text("Upload Police Verification / Badge / Other Doc", color = KpiTealIcon, fontWeight = FontWeight.Bold, fontSize = 11.5.sp)
          }

          val docItems = remember(documentsUploaded) {
            documentsUploaded.split(",").map { it.trim() }.filter { it.isNotBlank() }
          }
          if (selfiePhotoUri.isNotBlank() || docItems.isNotEmpty()) {
            FlowRow(
              horizontalArrangement = Arrangement.spacedBy(6.dp),
              verticalArrangement = Arrangement.spacedBy(6.dp),
              modifier = Modifier.fillMaxWidth()
            ) {
              if (selfiePhotoUri.isNotBlank()) {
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
                      text = selfiePhotoUri,
                      fontSize = 11.sp,
                      fontWeight = FontWeight.Bold,
                      color = KpiGreenIcon
                    )
                    Spacer(modifier = Modifier.width(4.dp))
                    Text(
                      text = "×",
                      fontSize = 13.sp,
                      fontWeight = FontWeight.ExtraBold,
                      color = KpiRedIcon,
                      modifier = Modifier.clickable { selfiePhotoUri = "" }
                    )
                  }
                }
              }
              docItems.forEach { docItem ->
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
                      text = docItem,
                      fontSize = 11.sp,
                      fontWeight = FontWeight.Bold,
                      color = SidebarActiveBlue
                    )
                    Spacer(modifier = Modifier.width(4.dp))
                    Text(
                      text = "×",
                      fontSize = 13.sp,
                      fontWeight = FontWeight.ExtraBold,
                      color = KpiRedIcon,
                      modifier = Modifier.clickable {
                        documentsUploaded = docItems.filterNot { it == docItem }.joinToString(", ")
                      }
                    )
                  }
                }
              }
            }
          }

          FormFieldInput(
            value = selfiePhotoUri,
            onValueChange = { selfiePhotoUri = it.take(480) },
            label = "Selfie Status",
            placeholder = "Selfie status",
            icon = Icons.Default.CameraAlt,
            modifier = Modifier.fillMaxWidth()
          )

          FormFieldInput(
            value = documentsUploaded,
            onValueChange = { documentsUploaded = it.take(480) },
            label = "Uploaded Driver Documents Summary",
            placeholder = "Uploaded DL, Aadhar, or Badge files appear here",
            icon = Icons.Default.UploadFile,
            singleLine = false,
            modifier = Modifier.fillMaxWidth()
          )
        }
      }
      HorizontalDivider(color = CardBorder.copy(alpha = 0.65f), modifier = Modifier.padding(vertical = 2.dp))
      if (availableVehicles.isNotEmpty()) {
        val vehicleOptions = listOf("Custom Vehicle Entry") + availableVehicles.map { "${it.modelName} (${it.registrationNumber})" }
        var selectedVehicleOption by remember { mutableStateOf("Custom Vehicle Entry") }
        FormSelectDropdown(
          selectedValue = selectedVehicleOption,
          options = vehicleOptions,
          onValueSelected = { selected ->
            selectedVehicleOption = selected
            val matched = availableVehicles.firstOrNull { "${it.modelName} (${it.registrationNumber})" == selected }
            if (matched != null) {
              vehicle = "${matched.modelName} (${matched.registrationNumber})"
              category = normalizeFleetCategory(matched.category)
            }
          },
          label = "Select Saved Fleet Vehicle",
          icon = Icons.Default.DirectionsCar,
          modifier = Modifier.fillMaxWidth()
        )
      }

      FormFieldInput(
        value = vehicle,
        onValueChange = { vehicle = it },
        label = "Assigned Vehicle",
        placeholder = "",
        icon = Icons.Default.DirectionsCar,
        modifier = Modifier.fillMaxWidth()
      )
      FormSelectDropdown(
        selectedValue = cabOptionForCategory(category).label,
        options = CAB_SELECT_LABELS,
        onValueSelected = { category = cabOptionForLabel(it).category },
        label = "Select Cab",
        icon = Icons.Default.DirectionsCar,
        modifier = Modifier.fillMaxWidth()
      )
      FormSelectDropdown(
        selectedValue = status,
        options = DRIVER_STATUSES,
        onValueSelected = { status = it },
        label = "Duty Status",
        icon = Icons.Default.Badge,
        modifier = Modifier.fillMaxWidth()
      )
      FormFieldInput(
        value = tripsText,
        onValueChange = { tripsText = it },
        label = "Completed Trips",
        placeholder = "0",
        icon = Icons.Default.Route,
        isNumeric = true,
        modifier = Modifier.fillMaxWidth()
      )
      FormFieldInput(
        value = earningsText,
        onValueChange = { earningsText = it },
        label = "Total Driver Earnings / Bata (₹)",
        placeholder = "0",
        icon = Icons.Default.CurrencyRupee,
        isNumeric = true,
        modifier = Modifier.fillMaxWidth()
      )
    }
  }
}

/**
 * FORM 1: Vehicle Details & Vehicle Documents (Stacked Up and Down).
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun AddVehicleDetailsDialog(
  initialVehicle: Vehicle? = null,
  onSelectSection: ((CrmSection) -> Unit)? = null,
  onDismiss: () -> Unit,
  onConfirm: (
    registrationNumber: String,
    modelName: String,
    manufacturingYear: String,
    category: String,
    status: String,
    maintenanceCost: Long,
    serviceDate: String,
    nextServiceDate: String,
    serviceKilometers: Long,
    presentRunningKilometers: Long,
    nextServiceKilometers: Long,
    partsChanged: String,
    insuranceDetails: String,
    insuranceExpiryDate: String,
    fitnessDetails: String,
    fitnessExpiryDate: String,
    pollutionDetails: String,
    pollutionExpiryDate: String,
    serviceNotes: String,
  ) -> Unit,
) {
  val isEditMode = initialVehicle != null

  var model by remember(initialVehicle) { mutableStateOf(initialVehicle?.modelName ?: "") }
  var regNo by remember(initialVehicle) { mutableStateOf(initialVehicle?.registrationNumber ?: "") }
  var manufacturingYear by remember(initialVehicle) {
    mutableStateOf(initialVehicle?.manufacturingYear ?: "")
  }
  var category by remember(initialVehicle) {
    mutableStateOf(normalizeFleetCategory(initialVehicle?.category))
  }
  val status = initialVehicle?.status ?: "Available"

  var insuranceDetails by remember(initialVehicle) { mutableStateOf(initialVehicle?.insuranceDetails ?: "") }
  var insuranceExpiryDate by remember(initialVehicle) {
    mutableStateOf(formatToDdMmYyyy(initialVehicle?.insuranceExpiryDate ?: ""))
  }
  var fitnessDetails by remember(initialVehicle) { mutableStateOf(initialVehicle?.fitnessDetails ?: "") }
  var fitnessExpiryDate by remember(initialVehicle) {
    mutableStateOf(formatToDdMmYyyy(initialVehicle?.fitnessExpiryDate ?: ""))
  }
  var pollutionDetails by remember(initialVehicle) { mutableStateOf(initialVehicle?.pollutionDetails ?: "") }
  var pollutionExpiryDate by remember(initialVehicle) {
    mutableStateOf(formatToDdMmYyyy(initialVehicle?.pollutionExpiryDate ?: ""))
  }

  CrmFormModalShell(
    badgeText = if (isEditMode) "UPDATE VEHICLE & DOCUMENTS" else "VEHICLE DETAILS & DOCUMENTS FORM",
    badgeBg = KpiOrangeBg,
    badgeFg = KpiOrangeIcon,
    title = if (isEditMode) "Edit Vehicle & Documents" else "Add Vehicle & Documents",
    subtitle = "Complete all vehicle details in one form.",
    primaryButtonText = if (isEditMode) "Update Vehicle" else "Save Vehicle",
    primaryButtonColor = SidebarActiveBlue,
    activeSection = CrmSection.VEHICLES_MAINTENANCE,
    onSelectSection = onSelectSection,
    onClearFields = {
      model = ""
      regNo = ""
      manufacturingYear = ""
      category = "Sedan"
      insuranceDetails = ""
      insuranceExpiryDate = ""
      fitnessDetails = ""
      fitnessExpiryDate = ""
      pollutionDetails = ""
      pollutionExpiryDate = ""
    },
    onDismiss = onDismiss,
    onConfirm = {
      onConfirm(
        regNo.trim(),
        model.trim(),
        manufacturingYear.trim(),
        category,
        status,
        initialVehicle?.maintenanceCost ?: 0L,
        initialVehicle?.serviceDate ?: "",
        initialVehicle?.nextServiceDate ?: "",
        initialVehicle?.serviceKilometers ?: 0L,
        initialVehicle?.presentRunningKilometers ?: 0L,
        initialVehicle?.nextServiceKilometers ?: 0L,
        initialVehicle?.partsChanged ?: "",
        insuranceDetails.trim(),
        formatToDdMmYyyy(insuranceExpiryDate),
        fitnessDetails.trim(),
        formatToDdMmYyyy(fitnessExpiryDate),
        pollutionDetails.trim(),
        formatToDdMmYyyy(pollutionExpiryDate),
        initialVehicle?.serviceNotes ?: ""
      )
      onDismiss()
    }
  ) {
    UnifiedFormContainer {
      val vehicleCabSpec = cabOptionForCategory(category)
      FormSelectDropdown(
        selectedValue = vehicleCabSpec.label,
        options = CAB_SELECT_LABELS,
        onValueSelected = { selectedLabel ->
          val spec = cabOptionForLabel(selectedLabel)
          category = spec.category
          if (model.isNotBlank() && model !in spec.models) {
            model = ""
          }
        },
        label = "Select Cab",
        icon = Icons.Default.DirectionsCar,
        modifier = Modifier.fillMaxWidth(),
        testTagName = "vehicle_select_fleet_category"
      )
      FlowRow(
        horizontalArrangement = Arrangement.spacedBy(6.dp),
        verticalArrangement = Arrangement.spacedBy(4.dp)
      ) {
        vehicleCabSpec.models.forEach { modelOption ->
          val isSelected = model.equals(modelOption, ignoreCase = true)
          FilterChip(
            selected = isSelected,
            onClick = { model = modelOption },
            label = { Text(modelOption, fontSize = 11.5.sp, fontWeight = FontWeight.Bold) },
            colors = FilterChipDefaults.filterChipColors(
              selectedContainerColor = SidebarActiveBlue,
              selectedLabelColor = Color.White,
              containerColor = Color(0xFFF0F6FF),
              labelColor = TextPrimaryDark
            )
          )
        }
      }
      FormFieldInput(
        value = model,
        onValueChange = { model = it },
        label = "Vehicle Model",
        placeholder = "",
        icon = Icons.Default.DirectionsCar,
        modifier = Modifier.fillMaxWidth()
      )
      FormFieldInput(
        value = regNo,
        onValueChange = { regNo = it },
        label = "Vehicle Reg. No.",
        placeholder = "",
        icon = Icons.Default.Badge,
        allCaps = true,
        modifier = Modifier.fillMaxWidth()
      )
      FormFieldInput(
        value = manufacturingYear,
        onValueChange = { manufacturingYear = it },
        label = "Manufacturing Year",
        placeholder = "YYYY",
        icon = Icons.Default.CalendarMonth,
        isNumeric = true,
        modifier = Modifier.fillMaxWidth()
      )
      HorizontalDivider(color = CardBorder.copy(alpha = 0.65f), modifier = Modifier.padding(vertical = 2.dp))
      FormFieldInput(
        value = insuranceDetails,
        onValueChange = { insuranceDetails = it },
        label = "Insurance Policy Details",
        placeholder = "Enter insurance company / policy number",
        icon = Icons.Default.ReceiptLong,
        modifier = Modifier.fillMaxWidth()
      )
      FormCalendarDateField(
        dateValue = insuranceExpiryDate,
        onDateChange = { insuranceExpiryDate = it },
        label = "Insurance Expiry Date (DD-MM-YYYY)",
        modifier = Modifier.fillMaxWidth()
      )
      FormFieldInput(
        value = fitnessDetails,
        onValueChange = { fitnessDetails = it },
        label = "Fitness Certificate (FC) Details",
        placeholder = "Enter fitness certificate details",
        icon = Icons.Default.Badge,
        modifier = Modifier.fillMaxWidth()
      )
      FormCalendarDateField(
        dateValue = fitnessExpiryDate,
        onDateChange = { fitnessExpiryDate = it },
        label = "Fitness Expiry Date (DD-MM-YYYY)",
        modifier = Modifier.fillMaxWidth()
      )
      FormFieldInput(
        value = pollutionDetails,
        onValueChange = { pollutionDetails = it },
        label = "Pollution (PUC) Details",
        placeholder = "Enter PUC certificate details",
        icon = Icons.Default.Build,
        modifier = Modifier.fillMaxWidth()
      )
      FormCalendarDateField(
        dateValue = pollutionExpiryDate,
        onDateChange = { pollutionExpiryDate = it },
        label = "Pollution Expiry Date (DD-MM-YYYY)",
        modifier = Modifier.fillMaxWidth()
      )
    }
  }
}

/**
 * FORM 2: Separate Vehicle Maintenance Form (Stacked Up and Down, Next Service Note at End).
 */
@Composable
fun AddVehicleMaintenanceDialog(
  initialVehicle: Vehicle? = null,
  availableVehicles: List<Vehicle> = emptyList(),
  onSelectSection: ((CrmSection) -> Unit)? = null,
  onDismiss: () -> Unit,
  onConfirm: (
    targetVehicle: Vehicle?,
    registrationNumber: String,
    modelName: String,
    manufacturingYear: String,
    category: String,
    status: String,
    maintenanceCost: Long,
    serviceDate: String,
    nextServiceDate: String,
    serviceKilometers: Long,
    presentRunningKilometers: Long,
    nextServiceKilometers: Long,
    partsChanged: String,
    insuranceDetails: String,
    insuranceExpiryDate: String,
    fitnessDetails: String,
    fitnessExpiryDate: String,
    pollutionDetails: String,
    pollutionExpiryDate: String,
    serviceNotes: String,
  ) -> Unit,
) {
  var selectedVehicle by remember(initialVehicle) {
    mutableStateOf(initialVehicle)
  }

  var model by remember(selectedVehicle) { mutableStateOf(selectedVehicle?.modelName ?: "") }
  var regNo by remember(selectedVehicle) { mutableStateOf(selectedVehicle?.registrationNumber ?: "") }

  var presentRunningKmText by remember(selectedVehicle) {
    mutableStateOf(
      if (selectedVehicle != null && selectedVehicle!!.presentRunningKilometers > 0L)
        selectedVehicle!!.presentRunningKilometers.toString()
      else ""
    )
  }
  var serviceDate by remember(selectedVehicle) {
    mutableStateOf(formatToDdMmYyyy(selectedVehicle?.serviceDate ?: ""))
  }
  var serviceKmText by remember(selectedVehicle) {
    mutableStateOf(
      if (selectedVehicle != null && selectedVehicle!!.serviceKilometers > 0L)
        selectedVehicle!!.serviceKilometers.toString()
      else ""
    )
  }
  var nextServiceDate by remember(selectedVehicle) {
    mutableStateOf(formatToDdMmYyyy(selectedVehicle?.nextServiceDate ?: ""))
  }
  var nextServiceKmText by remember(selectedVehicle) {
    mutableStateOf(
      if (selectedVehicle != null && selectedVehicle!!.nextServiceKilometers > 0L)
        selectedVehicle!!.nextServiceKilometers.toString()
      else ""
    )
  }
  var partsChanged by remember(selectedVehicle) {
    mutableStateOf(selectedVehicle?.partsChanged ?: "")
  }
  var costText by remember(selectedVehicle) {
    mutableStateOf(
      if (selectedVehicle != null && selectedVehicle!!.maintenanceCost > 0L)
        selectedVehicle!!.maintenanceCost.toString()
      else ""
    )
  }
  var notes by remember(selectedVehicle) { mutableStateOf(selectedVehicle?.serviceNotes ?: "") }

  CrmFormModalShell(
    badgeText = "VEHICLE MAINTENANCE FORM",
    badgeBg = KpiBlueBg,
    badgeFg = SidebarActiveBlue,
    title = if (selectedVehicle != null) "Edit Vehicle Maintenance" else "Add Vehicle Maintenance",
    subtitle = "Complete all maintenance details in one form.",
    primaryButtonText = "Save Maintenance",
    primaryButtonColor = SidebarActiveBlue,
    activeSection = CrmSection.VEHICLES_MAINTENANCE,
    onSelectSection = onSelectSection,
    onClearFields = {
      presentRunningKmText = ""
      serviceDate = ""
      serviceKmText = ""
      nextServiceDate = ""
      nextServiceKmText = ""
      partsChanged = ""
      costText = ""
      notes = ""
    },
    onDismiss = onDismiss,
    onConfirm = {
      val baseVehicle = selectedVehicle
      onConfirm(
        baseVehicle,
        regNo.trim(),
        model.trim(),
        baseVehicle?.manufacturingYear ?: "",
        normalizeFleetCategory(baseVehicle?.category),
        baseVehicle?.status ?: "Available",
        costText.toLongOrNull() ?: 0L,
        formatToDdMmYyyy(serviceDate),
        formatToDdMmYyyy(nextServiceDate),
        serviceKmText.toLongOrNull() ?: 0L,
        presentRunningKmText.toLongOrNull() ?: 0L,
        nextServiceKmText.toLongOrNull() ?: 0L,
        partsChanged.trim(),
        baseVehicle?.insuranceDetails ?: "",
        baseVehicle?.insuranceExpiryDate ?: "",
        baseVehicle?.fitnessDetails ?: "",
        baseVehicle?.fitnessExpiryDate ?: "",
        baseVehicle?.pollutionDetails ?: "",
        baseVehicle?.pollutionExpiryDate ?: "",
        notes.trim()
      )
      onDismiss()
    }
  ) {
    UnifiedFormContainer {
      if (initialVehicle == null && availableVehicles.isNotEmpty()) {
        val vehicleOptions = listOf("Select Saved Vehicle") + availableVehicles.map { "${it.modelName} (${it.registrationNumber})" }
        val currentLabel = selectedVehicle?.let { "${it.modelName} (${it.registrationNumber})" } ?: "Select Saved Vehicle"
        FormSelectDropdown(
          selectedValue = currentLabel,
          options = vehicleOptions,
          onValueSelected = { label ->
            val match = availableVehicles.firstOrNull { "${it.modelName} (${it.registrationNumber})" == label }
            selectedVehicle = match
          },
          label = "Select Saved Vehicle for Maintenance",
          icon = Icons.Default.DirectionsCar,
          modifier = Modifier.fillMaxWidth()
        )
      }

      FormFieldInput(
        value = model,
        onValueChange = { model = it },
        label = "Vehicle Model",
        placeholder = "",
        icon = Icons.Default.DirectionsCar,
        modifier = Modifier.fillMaxWidth()
      )
      FormFieldInput(
        value = regNo,
        onValueChange = { regNo = it },
        label = "Vehicle Reg. No.",
        placeholder = "",
        icon = Icons.Default.Badge,
        allCaps = true,
        modifier = Modifier.fillMaxWidth()
      )
      HorizontalDivider(color = CardBorder.copy(alpha = 0.65f), modifier = Modifier.padding(vertical = 2.dp))
      FormFieldInput(
        value = presentRunningKmText,
        onValueChange = { presentRunningKmText = it },
        label = "Present Running Odometer KM",
        placeholder = "Enter current odometer km",
        icon = Icons.Default.Speed,
        isNumeric = true,
        modifier = Modifier.fillMaxWidth()
      )
      FormCalendarDateField(
        dateValue = serviceDate,
        onDateChange = { serviceDate = it },
        label = "Present Service Date (DD-MM-YYYY)",
        modifier = Modifier.fillMaxWidth()
      )
      FormFieldInput(
        value = serviceKmText,
        onValueChange = { serviceKmText = it },
        label = "Present Service KM",
        placeholder = "Enter service odometer km",
        icon = Icons.Default.Speed,
        isNumeric = true,
        modifier = Modifier.fillMaxWidth()
      )
      FormCalendarDateField(
        dateValue = nextServiceDate,
        onDateChange = { nextServiceDate = it },
        label = "Next Service Date (DD-MM-YYYY)",
        modifier = Modifier.fillMaxWidth()
      )
      FormFieldInput(
        value = nextServiceKmText,
        onValueChange = { nextServiceKmText = it },
        label = "Next Service KM",
        placeholder = "Enter next due service km",
        icon = Icons.Default.Speed,
        isNumeric = true,
        modifier = Modifier.fillMaxWidth()
      )
      FormFieldInput(
        value = costText,
        onValueChange = { costText = it },
        label = "Maintenance / Service Cost (₹)",
        placeholder = "Enter maintenance cost",
        icon = Icons.Default.CurrencyRupee,
        isNumeric = true,
        modifier = Modifier.fillMaxWidth()
      )
      FormFieldInput(
        value = partsChanged,
        onValueChange = {
          partsChanged = it
          notes = it
        },
        label = "Next Service Note",
        placeholder = "Enter next service note",
        icon = Icons.Default.Build,
        singleLine = false,
        modifier = Modifier.fillMaxWidth().testTag("next_service_note_input")
      )
    }
  }
}

@Composable
fun AddLeadDialog(
  initialLead: Lead? = null,
  onSelectSection: ((CrmSection) -> Unit)? = null,
  onDismiss: () -> Unit,
  onConfirm: (
    clientName: String,
    clientPhone: String,
    customerAddress: String,
    clientEmail: String,
    pickupLocation: String,
    dropLocation: String,
    routeSummary: String,
    travelDateTime: String,
    tripType: String,
    preferredCategory: String,
    quotedAmount: Long,
    source: String,
    status: String,
    priority: String,
    passengersCount: Long,
    tripNotes: String,
    referrerName: String,
    referrerPhone: String,
    referrerOrganization: String,
    referralCommission: String,
    commissionStatus: String,
    referenceNotes: String,
  ) -> Unit,
) {
  val isEditMode = initialLead != null
  val defaultTravelDateTime = remember {
    val sdf = SimpleDateFormat("dd-MM-yyyy", Locale.US)
    "${sdf.format(Date())} 09:00 AM"
  }

  var name by remember(initialLead) { mutableStateOf(initialLead?.clientName ?: "") }
  var phone by remember(initialLead) { mutableStateOf(initialLead?.clientPhone ?: "") }
  var customerAddress by remember(initialLead) { mutableStateOf(initialLead?.customerAddress ?: "") }
  var clientEmail by remember(initialLead) { mutableStateOf(initialLead?.clientEmail ?: "") }
  var pickupLocation by remember(initialLead) {
    mutableStateOf(
      initialLead?.pickupLocation?.ifBlank {
        initialLead.routeSummary.substringBefore(" to ").trim()
      } ?: ""
    )
  }
  var dropLocation by remember(initialLead) {
    mutableStateOf(
      initialLead?.dropLocation?.ifBlank {
        if (initialLead.routeSummary.contains(" to ")) {
          initialLead.routeSummary.substringAfter(" to ").trim()
        } else ""
      } ?: ""
    )
  }
  val defaultTravelDate = remember {
    val sdf = SimpleDateFormat("dd-MM-yyyy", Locale.US)
    sdf.format(Date())
  }
  var travelDate by remember(initialLead) {
    val raw = initialLead?.travelDateTime?.trim().orEmpty()
    val datePart = raw.substringBefore(" ").trim()
    mutableStateOf(if (datePart.isNotBlank()) formatToDdMmYyyy(datePart) else defaultTravelDate)
  }
  var travelTime24h by remember(initialLead) {
    val raw = initialLead?.travelDateTime?.trim().orEmpty()
    val timePart = raw.substringAfter(" ", "").trim()
    val parsed24 = runCatching {
      if (timePart.isBlank()) "09:00"
      else if (timePart.uppercase(Locale.US).contains("AM") || timePart.uppercase(Locale.US).contains("PM")) {
        val inFmt = SimpleDateFormat("hh:mm a", Locale.US)
        val outFmt = SimpleDateFormat("HH:mm", Locale.US)
        outFmt.format(inFmt.parse(timePart)!!)
      } else {
        timePart.take(5)
      }
    }.getOrDefault("09:00")
    mutableStateOf(parsed24)
  }
  var tripType by remember(initialLead) {
    mutableStateOf(normalizeLeadTripType(initialLead?.tripType))
  }
  var vehiclePref by remember(initialLead) {
    mutableStateOf(normalizeLeadVehiclePref(initialLead?.preferredCategory))
  }
  var quoteText by remember(initialLead) {
    mutableStateOf(if (initialLead != null && initialLead.quotedAmount > 0L) initialLead.quotedAmount.toString() else "")
  }
  var status by remember(initialLead) { mutableStateOf(normalizeLeadStatus(initialLead?.status)) }
  var priority by remember(initialLead) { mutableStateOf(initialLead?.priority?.ifBlank { "Medium" } ?: "Medium") }
  var passengersText by remember(initialLead) {
    mutableStateOf(if (initialLead != null && initialLead.passengersCount > 0L) initialLead.passengersCount.toString() else "1")
  }
  var tripNotes by remember(initialLead) { mutableStateOf(initialLead?.tripNotes ?: "") }

  var source by remember(initialLead) { mutableStateOf(normalizeLeadSource(initialLead?.source)) }
  var referrerName by remember(initialLead) { mutableStateOf(initialLead?.referrerName ?: "") }
  var referrerPhone by remember(initialLead) { mutableStateOf(initialLead?.referrerPhone ?: "") }
  var referrerOrganization by remember(initialLead) { mutableStateOf(initialLead?.referrerOrganization ?: "") }
  var referralCommission by remember(initialLead) { mutableStateOf(initialLead?.referralCommission ?: "") }
  var commissionStatus by remember(initialLead) {
    mutableStateOf(initialLead?.commissionStatus?.ifBlank { "None (No Commission)" } ?: "None (No Commission)")
  }
  var referenceNotes by remember(initialLead) { mutableStateOf(initialLead?.referenceNotes ?: "") }

  CrmFormModalShell(
    badgeText = if (isEditMode) "UPDATE CUSTOMER LEAD ENTRY" else "NEW CUSTOMER LEAD ENTRY",
    badgeBg = KpiBlueBg,
    badgeFg = KpiBlueIcon,
    title = if (isEditMode) "Edit Customer Lead Entry" else "New Customer Lead Entry",
    subtitle = "Fill customer details and attribution reference up and down.",
    primaryButtonText = if (isEditMode) "Update Lead Entry" else "Save Lead Entry",
    primaryButtonColor = SidebarActiveBlue,
    activeSection = CrmSection.LEADS,
    onSelectSection = onSelectSection,
    onClearFields = {
      name = ""
      phone = ""
      customerAddress = ""
      clientEmail = ""
      pickupLocation = ""
      dropLocation = ""
      travelDate = defaultTravelDate
      travelTime24h = "09:00"
      tripType = "One-Way Cab"
      vehiclePref = LEAD_VEHICLE_PREFERENCES.first()
      quoteText = ""
      status = LEAD_STATUSES.first()
      priority = "Medium"
      passengersText = "1"
      tripNotes = ""
      source = LEAD_SOURCES.first()
      referrerName = ""
      referrerPhone = ""
      referrerOrganization = ""
      referralCommission = ""
      commissionStatus = COMMISSION_STATUSES.first()
      referenceNotes = ""
    },
    onDismiss = onDismiss,
    onConfirm = {
      val cleanPickup = pickupLocation.trim()
      val cleanDrop = dropLocation.trim()
      val combinedRoute = when {
        cleanPickup.isNotBlank() && cleanDrop.isNotBlank() -> "$cleanPickup to $cleanDrop"
        cleanPickup.isNotBlank() -> cleanPickup
        else -> cleanDrop
      }
      val combinedTravelDateTime = "${formatToDdMmYyyy(travelDate.ifBlank { defaultTravelDate })} ${BookingReminderManager.formatDisplayTime(travelTime24h)}"
      onConfirm(
        name.trim(),
        phone.trim(),
        customerAddress.trim(),
        clientEmail.trim(),
        cleanPickup,
        cleanDrop,
        combinedRoute,
        combinedTravelDateTime.trim(),
        tripType,
        vehiclePref,
        quoteText.toLongOrNull() ?: 0L,
        source,
        status,
        priority,
        passengersText.toLongOrNull()?.coerceAtLeast(1L) ?: 1L,
        tripNotes.trim(),
        referrerName.trim(),
        referrerPhone.trim(),
        referrerOrganization.trim(),
        referralCommission.trim(),
        commissionStatus,
        referenceNotes.trim()
      )
      onDismiss()
    }
  ) {
    UnifiedFormContainer {
      // Section Header Tab (Up & Down) — Lead Information
      Surface(
        color = Color(0xFFECF3FF),
        shape = RoundedCornerShape(10.dp),
        border = BorderStroke(1.dp, Color(0xFFBFD6F6)),
        modifier = Modifier.fillMaxWidth()
      ) {
        Text(
          text = "Lead Information",
          color = SidebarActiveBlue,
          fontSize = 12.sp,
          fontWeight = FontWeight.ExtraBold,
          modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp)
        )
      }

      FormFieldInput(
        value = name,
        onValueChange = { name = it },
        label = "Customer / Lead Name *",
        placeholder = "e.g. Ramesh Kumar",
        icon = Icons.Default.Person,
        modifier = Modifier.fillMaxWidth().testTag("lead_name_input")
      )
      FormFieldInput(
        value = phone,
        onValueChange = { phone = it },
        label = "Mobile / WhatsApp Number *",
        placeholder = "e.g. +91 98480 12345",
        icon = Icons.Default.Phone,
        modifier = Modifier.fillMaxWidth().testTag("lead_phone_input")
      )
      FormFieldInput(
        value = customerAddress,
        onValueChange = { customerAddress = it },
        label = "Customer Address",
        placeholder = "e.g. MG Road, Vijayawada",
        icon = Icons.Default.LocationOn,
        modifier = Modifier.fillMaxWidth().testTag("lead_customer_address_input")
      )
      FormFieldInput(
        value = clientEmail,
        onValueChange = { clientEmail = it },
        label = "Email Address (Optional)",
        placeholder = "Enter email address",
        icon = Icons.Default.Email,
        isEmail = true,
        autoCapitalizeFirst = false,
        modifier = Modifier.fillMaxWidth().testTag("lead_email_input")
      )

      FormSelectDropdown(
        selectedValue = tripType,
        options = LEAD_TRIP_TYPES,
        onValueSelected = { tripType = it },
        label = "Service / Trip Type",
        icon = Icons.Default.Route,
        modifier = Modifier.fillMaxWidth(),
        testTagName = "lead_select_trip_details"
      )
      FormSelectDropdown(
        selectedValue = vehiclePref,
        options = LEAD_VEHICLE_PREFERENCES,
        onValueSelected = { vehiclePref = it },
        label = "Vehicle Preference",
        icon = Icons.Default.DirectionsCar,
        modifier = Modifier.fillMaxWidth(),
        testTagName = "lead_select_vehicle_pref"
      )
      FormFieldInput(
        value = quoteText,
        onValueChange = { quoteText = it },
        label = "Estimated / Quoted Fare (₹)",
        placeholder = "e.g. 3500",
        icon = Icons.Default.CurrencyRupee,
        isNumeric = true,
        modifier = Modifier.fillMaxWidth().testTag("lead_quote_input")
      )

      FormFieldInput(
        value = pickupLocation,
        onValueChange = { pickupLocation = it },
        label = "Pickup Location / City *",
        placeholder = "e.g. Benz Circle, Vijayawada",
        icon = Icons.Default.LocationOn,
        modifier = Modifier.fillMaxWidth().testTag("lead_pickup_input")
      )
      FormFieldInput(
        value = dropLocation,
        onValueChange = { dropLocation = it },
        label = "Drop-off Destination *",
        placeholder = "e.g. Hyderabad Airport (RGIA)",
        icon = Icons.Default.Route,
        modifier = Modifier.fillMaxWidth().testTag("lead_drop_input")
      )
      FormCalendarDateField(
        dateValue = travelDate,
        onDateChange = { travelDate = it },
        label = "Travel Date (DD-MM-YYYY) *",
        modifier = Modifier.fillMaxWidth()
      )
      FormPickupTimeField(
        timeValue24h = travelTime24h,
        onTimeChange24h = { travelTime24h = it },
        label = "Travel Time (12-Hr AM/PM) *",
        modifier = Modifier.fillMaxWidth()
      )

      Surface(
        color = Color(0xFFFEF2F2),
        shape = RoundedCornerShape(10.dp),
        border = BorderStroke(1.dp, Color(0xFFFCA5A5)),
        modifier = Modifier.fillMaxWidth()
      ) {
        Text(
          text = if (isEditMode) {
            "Auto-Alarm Notice: Changing the booking date or time will automatically cancel all pending alarms for this lead."
          } else {
            "Auto-Alarm Enabled: Saving this new lead schedules mobile alarm alerts at 2h, 1h 30m, 1h, 30m before, and at the exact booking time."
          },
          color = Color(0xFF991B1B),
          fontSize = 11.5.sp,
          fontWeight = FontWeight.SemiBold,
          modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp)
        )
      }

      FormSelectDropdown(
        selectedValue = status,
        options = LEAD_STATUSES,
        onValueSelected = { status = it },
        label = "Lead Status",
        icon = Icons.Default.ReceiptLong,
        modifier = Modifier.fillMaxWidth(),
        testTagName = "lead_select_status"
      )
      FormSelectDropdown(
        selectedValue = priority,
        options = LEAD_PRIORITIES,
        onValueSelected = { priority = it },
        label = "Priority Level",
        icon = Icons.Default.Badge,
        modifier = Modifier.fillMaxWidth(),
        testTagName = "lead_select_priority"
      )
      FormFieldInput(
        value = passengersText,
        onValueChange = { passengersText = it },
        label = "Passengers Count",
        placeholder = "1",
        icon = Icons.Default.Person,
        isNumeric = true,
        modifier = Modifier.fillMaxWidth().testTag("lead_passengers_input")
      )
      FormFieldInput(
        value = tripNotes,
        onValueChange = { tripNotes = it },
        label = "Customer Requirements & Trip Notes",
        placeholder = "e.g. AC cab, luggage assistance needed, morning 5 AM pickup...",
        icon = Icons.Default.ReceiptLong,
        singleLine = false,
        modifier = Modifier.fillMaxWidth().testTag("lead_trip_notes_input")
      )

      HorizontalDivider(color = CardBorder.copy(alpha = 0.75f), modifier = Modifier.padding(vertical = 4.dp))

      // Section Header Tab (Up & Down) — Reference & Referral Details
      Surface(
        color = Color(0xFFECF3FF),
        shape = RoundedCornerShape(10.dp),
        border = BorderStroke(1.dp, Color(0xFFBFD6F6)),
        modifier = Modifier.fillMaxWidth()
      ) {
        Text(
          text = "Reference & Referral Details",
          color = SidebarActiveBlue,
          fontSize = 12.sp,
          fontWeight = FontWeight.ExtraBold,
          modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp)
        )
      }

      FormSelectDropdown(
        selectedValue = source,
        options = LEAD_SOURCES,
        onValueSelected = { source = it },
        label = "Referral / Lead Source *",
        icon = Icons.Default.Business,
        modifier = Modifier.fillMaxWidth(),
        testTagName = "lead_select_source"
      )
      FormFieldInput(
        value = referrerName,
        onValueChange = { referrerName = it },
        label = "Referrer / Agent Full Name",
        placeholder = "e.g. K. Ramesh (Driver) / Hotel Gateway",
        icon = Icons.Default.Person,
        modifier = Modifier.fillMaxWidth().testTag("lead_referrer_name_input")
      )
      FormFieldInput(
        value = referrerPhone,
        onValueChange = { referrerPhone = it },
        label = "Referrer Contact Number",
        placeholder = "e.g. +91 98481 12233",
        icon = Icons.Default.Phone,
        modifier = Modifier.fillMaxWidth().testTag("lead_referrer_phone_input")
      )
      FormFieldInput(
        value = referrerOrganization,
        onValueChange = { referrerOrganization = it },
        label = "Referrer Organization / Hotel / Agency",
        placeholder = "e.g. The Gateway Hotel MG Road",
        icon = Icons.Default.Business,
        modifier = Modifier.fillMaxWidth().testTag("lead_referrer_org_input")
      )
      FormFieldInput(
        value = referralCommission,
        onValueChange = { referralCommission = it },
        label = "Referral Commission / Incentive",
        placeholder = "e.g. ₹300 or 5%",
        icon = Icons.Default.CurrencyRupee,
        modifier = Modifier.fillMaxWidth().testTag("lead_commission_input")
      )
      FormSelectDropdown(
        selectedValue = commissionStatus,
        options = COMMISSION_STATUSES,
        onValueSelected = { commissionStatus = it },
        label = "Commission Status",
        icon = Icons.Default.ReceiptLong,
        modifier = Modifier.fillMaxWidth(),
        testTagName = "lead_select_commission_status"
      )
      FormFieldInput(
        value = referenceNotes,
        onValueChange = { referenceNotes = it },
        label = "Reference Notes & Relationship Details",
        placeholder = "e.g. Referred by regular corporate customer. Promised ₹300 incentive on trip completion...",
        icon = Icons.Default.ReceiptLong,
        singleLine = false,
        modifier = Modifier.fillMaxWidth().testTag("lead_reference_notes_input")
      )
    }
  }
}

@Composable
fun AddCustomerDialog(
  initialCustomer: Customer? = null,
  onSelectSection: ((CrmSection) -> Unit)? = null,
  onDismiss: () -> Unit,
  onConfirm: (
    name: String,
    address: String,
    phone: String,
    email: String,
    companyName: String,
    gstin: String,
    totalBookings: Long,
    totalBilled: Long,
    pendingBalance: Long,
  ) -> Unit,
) {
  val isEditMode = initialCustomer != null
  var customerName by remember(initialCustomer) { mutableStateOf(initialCustomer?.name ?: "") }
  var address by remember(initialCustomer) {
    mutableStateOf(
      initialCustomer?.address?.ifBlank { initialCustomer.companyName } ?: ""
    )
  }
  var phone by remember(initialCustomer) { mutableStateOf(initialCustomer?.phone ?: "") }
  var bookingsCountText by remember(initialCustomer) {
    mutableStateOf(if (initialCustomer != null) initialCustomer.totalBookings.toString() else "1")
  }

  CrmFormModalShell(
    badgeText = if (isEditMode) "UPDATE CUSTOMER DATA" else "CUSTOMER DATA ENTRY",
    badgeBg = KpiTealBg,
    badgeFg = KpiTealIcon,
    title = if (isEditMode) "Edit Customer Details" else "Add Customer Details",
    subtitle = "Complete all customer details in one form.",
    primaryButtonText = if (isEditMode) "Update Customer" else "Save Customer",
    primaryButtonColor = SidebarActiveBlue,
    activeSection = CrmSection.CUSTOMERS_ACCOUNTS,
    onSelectSection = onSelectSection,
    onClearFields = {
      customerName = ""
      address = ""
      phone = ""
      bookingsCountText = "1"
    },
    onDismiss = onDismiss,
    onConfirm = {
      val cleanName = customerName.trim()
      val cleanAddress = address.trim()
      onConfirm(
        cleanName,
        cleanAddress,
        phone.trim(),
        initialCustomer?.email ?: "",
        initialCustomer?.companyName?.ifBlank { cleanAddress } ?: cleanAddress,
        initialCustomer?.gstin ?: "",
        bookingsCountText.toLongOrNull() ?: 1L,
        initialCustomer?.totalBilled ?: 0L,
        initialCustomer?.pendingBalance ?: 0L
      )
      onDismiss()
    }
  ) {
    UnifiedFormContainer {
      FormFieldInput(
        value = customerName,
        onValueChange = { customerName = it },
        label = "Customer Name",
        placeholder = "Enter customer name",
        icon = Icons.Default.Person,
        modifier = Modifier.fillMaxWidth()
      )
      FormFieldInput(
        value = phone,
        onValueChange = { phone = it },
        label = "Mobile Number",
        placeholder = "Enter mobile number",
        icon = Icons.Default.Phone,
        modifier = Modifier.fillMaxWidth()
      )
      FormFieldInput(
        value = address,
        onValueChange = { address = it },
        label = "Customer / Company Address",
        placeholder = "Enter customer address",
        icon = Icons.Default.LocationOn,
        modifier = Modifier.fillMaxWidth()
      )
      FormFieldInput(
        value = bookingsCountText,
        onValueChange = { bookingsCountText = it },
        label = "Total Trips",
        placeholder = "1",
        icon = Icons.Default.Route,
        isNumeric = true,
        modifier = Modifier.fillMaxWidth()
      )
    }
  }
}

@Composable
fun TripExpenseEntryDialog(
  booking: Booking,
  onSelectSection: ((CrmSection) -> Unit)? = null,
  onDismiss: () -> Unit,
  onConfirm: (
    newTotalExpense: Long,
    newDistanceKm: Long,
    fuelExpense: Long,
    driverBata: Long,
    tollExpense: Long,
    parkingExpense: Long,
    otherExpense: Long,
    expenseNotes: String,
  ) -> Unit,
) {
  // Strictly load each expense field from its own saved value (empty = 0; never split, duplicated, or added from other fields)
  var fuelText by remember(booking) {
    mutableStateOf(if (booking.fuelExpense > 0L) booking.fuelExpense.toString() else "")
  }
  var tollText by remember(booking) {
    mutableStateOf(if (booking.tollExpense > 0L) booking.tollExpense.toString() else "")
  }
  var driverBataText by remember(booking) {
    mutableStateOf(if (booking.driverBata > 0L) booking.driverBata.toString() else "")
  }
  var permitParkingText by remember(booking) {
    mutableStateOf(if (booking.parkingExpense > 0L) booking.parkingExpense.toString() else "")
  }
  var otherExpenseText by remember(booking) {
    mutableStateOf(if (booking.otherExpense > 0L) booking.otherExpense.toString() else "")
  }
  var expenseNotesText by remember(booking) { mutableStateOf(booking.expenseNotes) }
  var odometerKmText by remember(booking) { mutableStateOf(booking.distanceKm.toString()) }
  var expenseDate by remember(booking) { mutableStateOf(formatToDdMmYyyy(booking.tripDate)) }

  val parsedFuel = (fuelText.trim().toLongOrNull() ?: 0L).coerceAtLeast(0L)
  val parsedToll = (tollText.trim().toLongOrNull() ?: 0L).coerceAtLeast(0L)
  val parsedBata = (driverBataText.trim().toLongOrNull() ?: 0L).coerceAtLeast(0L)
  val parsedParking = (permitParkingText.trim().toLongOrNull() ?: 0L).coerceAtLeast(0L)
  val parsedOther = (otherExpenseText.trim().toLongOrNull() ?: 0L).coerceAtLeast(0L)
  val totalExpense = parsedFuel + parsedToll + parsedBata + parsedParking + parsedOther
  val netProfit = booking.totalAmount - totalExpense - booking.gstAmount

  CrmFormModalShell(
    badgeText = "TRIP EXPENSE & ODOMETER LOG",
    badgeBg = KpiOrangeBg,
    badgeFg = KpiOrangeIcon,
    title = "Update Trip Expenses",
    subtitle = "${booking.customerName} • ${booking.pickupLocation} → ${booking.dropLocation}",
    primaryButtonText = "Save Expenses",
    primaryButtonColor = NewBookingGreen,
    activeSection = CrmSection.TRIP_EXPENSES,
    onSelectSection = onSelectSection,
    onClearFields = {
      fuelText = ""
      tollText = ""
      driverBataText = ""
      permitParkingText = ""
      otherExpenseText = ""
      expenseNotesText = ""
    },
    onDismiss = onDismiss,
    onConfirm = {
      onConfirm(
        totalExpense,
        (odometerKmText.trim().toLongOrNull() ?: booking.distanceKm).coerceAtLeast(0L),
        parsedFuel,
        parsedBata,
        parsedToll,
        parsedParking,
        parsedOther,
        expenseNotesText.trim()
      )
      onDismiss()
    }
  ) {
    UnifiedFormContainer {
      FormCalendarDateField(
        dateValue = expenseDate,
        onDateChange = { expenseDate = it },
        label = "Expense Date (DD-MM-YYYY)",
        modifier = Modifier.fillMaxWidth()
      )
      FormFieldInput(
        value = odometerKmText,
        onValueChange = { odometerKmText = it },
        label = "Odometer Distance (km)",
        placeholder = "0",
        icon = Icons.Default.Speed,
        isNumeric = true,
        modifier = Modifier.fillMaxWidth()
      )
      FormFieldInput(
        value = fuelText,
        onValueChange = { fuelText = it },
        label = "Diesel / Fuel Expense (₹)",
        placeholder = "0",
        icon = Icons.Default.LocalGasStation,
        isNumeric = true,
        modifier = Modifier
          .fillMaxWidth()
          .testTag("trip_expense_fuel_input")
      )
      FormFieldInput(
        value = tollText,
        onValueChange = { tollText = it },
        label = "Toll Gate / FASTag Expense (₹)",
        placeholder = "0",
        icon = Icons.Default.Route,
        isNumeric = true,
        modifier = Modifier
          .fillMaxWidth()
          .testTag("trip_expense_toll_input")
      )
      FormFieldInput(
        value = driverBataText,
        onValueChange = { driverBataText = it },
        label = "Driver Bata / Allowance (₹)",
        placeholder = "0",
        icon = Icons.Default.Badge,
        isNumeric = true,
        modifier = Modifier
          .fillMaxWidth()
          .testTag("trip_expense_bata_input")
      )
      FormFieldInput(
        value = permitParkingText,
        onValueChange = { permitParkingText = it },
        label = "Parking / Permit Expense (₹)",
        placeholder = "0",
        icon = Icons.Default.ReceiptLong,
        isNumeric = true,
        modifier = Modifier
          .fillMaxWidth()
          .testTag("trip_expense_parking_input")
      )
      FormFieldInput(
        value = otherExpenseText,
        onValueChange = { otherExpenseText = it },
        label = "Other / Misc Expense (₹)",
        placeholder = "0",
        icon = Icons.Default.CurrencyRupee,
        isNumeric = true,
        modifier = Modifier
          .fillMaxWidth()
          .testTag("trip_expense_other_input")
      )
      FormFieldInput(
        value = expenseNotesText,
        onValueChange = { expenseNotesText = it },
        label = "Trip Expense Notes / Remarks",
        placeholder = "Optional receipt or toll notes",
        icon = Icons.Default.ReceiptLong,
        modifier = Modifier
          .fillMaxWidth()
          .testTag("trip_expense_notes_input")
      )
      HorizontalDivider(color = CardBorder.copy(alpha = 0.65f), modifier = Modifier.padding(vertical = 2.dp))
      Surface(
        color = KpiGreenBg,
        shape = RoundedCornerShape(10.dp),
        border = BorderStroke(1.dp, KpiGreenIcon.copy(alpha = 0.35f)),
        modifier = Modifier.fillMaxWidth()
      ) {
        Column(
          modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 12.dp, vertical = 10.dp),
          verticalArrangement = Arrangement.spacedBy(4.dp)
        ) {
          Text("Total Billed: ${formatInr(booking.totalAmount)}", fontSize = 11.5.sp, color = TextPrimaryDark)
          Text("Total Trip Expenses: ${formatInr(totalExpense)}", fontSize = 11.5.sp, color = KpiOrangeIcon, fontWeight = FontWeight.Bold)
          Text("NET PROFIT: ${formatInr(netProfit)}", fontSize = 15.sp, fontWeight = FontWeight.ExtraBold, color = KpiGreenIcon)
        }
      }
    }
  }
}

private val PAYMENT_CATEGORY_OPTIONS = listOf(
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
  "Food & Beverages",
  "Other"
)
private val PAYMENT_STATUS_OPTIONS = listOf("Paid", "Pending")
private val PAYMENT_CHANNEL_OPTIONS = listOf("UPI", "Cash", "Bank Transfer", "Card", "Cheque")

@Composable
fun AddPaymentDialog(
  initialPayment: PaymentRecord? = null,
  bookings: List<Booking> = emptyList(),
  defaultDate: String = "",
  onSelectSection: ((CrmSection) -> Unit)? = null,
  onDismiss: () -> Unit,
  onConfirm: (
    paymentCategory: String,
    paymentNotes: String,
    amount: Long,
    paidTo: String,
    recipientPhone: String,
    paymentChannel: String,
    paymentStatus: String,
    paymentDate: String,
    referenceNumber: String,
    bookingId: String,
  ) -> Unit,
) {
  var paidTo by remember(initialPayment) { mutableStateOf(initialPayment?.paidTo ?: "") }
  var recipientPhone by remember(initialPayment) { mutableStateOf(initialPayment?.recipientPhone ?: "") }
  var paymentCategory by remember(initialPayment) {
    mutableStateOf(
      PAYMENT_CATEGORY_OPTIONS.firstOrNull {
        it.equals(initialPayment?.paymentCategory, ignoreCase = true)
      } ?: initialPayment?.paymentCategory?.takeIf { it.isNotBlank() } ?: "EMI Payment"
    )
  }
  var paymentNotes by remember(initialPayment) { mutableStateOf(initialPayment?.paymentNotes ?: "") }
  var amountText by remember(initialPayment) {
    mutableStateOf(if ((initialPayment?.amount ?: 0L) > 0L) initialPayment!!.amount.toString() else "")
  }
  var paymentChannel by remember(initialPayment) {
    mutableStateOf(
      PAYMENT_CHANNEL_OPTIONS.firstOrNull {
        it.equals(initialPayment?.paymentChannel, ignoreCase = true)
      } ?: "UPI"
    )
  }
  var paymentStatus by remember(initialPayment) {
    mutableStateOf(
      if (initialPayment?.paymentStatus.equals("Pending", ignoreCase = true)) "Pending" else "Paid"
    )
  }
  var paymentDate by remember(initialPayment) {
    mutableStateOf(formatToDdMmYyyy(initialPayment?.paymentDate?.ifBlank { defaultDate } ?: defaultDate))
  }
  var referenceNumber by remember(initialPayment) { mutableStateOf(initialPayment?.referenceNumber ?: "") }
  var selectedBookingId by remember(initialPayment) { mutableStateOf(initialPayment?.bookingId ?: "") }

  val bookingLinkEntries = remember(bookings) {
    val noneOption = "" to "None (General Payment)"
    val tripOptions = bookings.mapIndexed { idx, b ->
      val route = listOf(b.pickupLocation.trim(), b.dropLocation.trim())
        .filter { it.isNotBlank() }
        .joinToString(" → ")
        .ifBlank { "Trip" }
      val datePart = formatToDdMmYyyy(b.tripDate).ifBlank { "No Date" }
      val customerPart = b.customerName.trim().ifBlank { "Customer" }
      b.id to "#${idx + 1} $customerPart • $route ($datePart)"
    }
    listOf(noneOption) + tripOptions
  }
  val selectedBookingLabel = bookingLinkEntries.firstOrNull { it.first == selectedBookingId }?.second
    ?: "None (General Payment)"

  val parsedAmount = amountText.toLongOrNull()?.coerceAtLeast(0L) ?: 0L

  CrmFormModalShell(
    badgeText = "PAYMENTS ENTRY FORM",
    badgeBg = KpiGreenBg,
    badgeFg = KpiGreenIcon,
    title = if (initialPayment != null) "Edit Payment" else "Add New Payment",
    subtitle = "Enter Recipient Name & Phone Number, then select payment type and payment notes.",
    primaryButtonText = if (initialPayment != null) "Update Payment" else "Save Payment",
    primaryButtonColor = NewBookingGreen,
    activeSection = CrmSection.PAYMENTS,
    onSelectSection = onSelectSection,
    onClearFields = {
      paidTo = ""
      recipientPhone = ""
      paymentCategory = "EMI Payment"
      paymentNotes = ""
      amountText = ""
      paymentChannel = "UPI"
      paymentStatus = "Paid"
      referenceNumber = ""
      selectedBookingId = ""
    },
    onDismiss = onDismiss,
    onConfirm = {
      onConfirm(
        paymentCategory,
        paymentNotes,
        parsedAmount,
        paidTo,
        recipientPhone,
        paymentChannel,
        paymentStatus,
        paymentDate,
        referenceNumber,
        selectedBookingId
      )
      onDismiss()
    }
  ) {
    UnifiedFormContainer {
      // Starting of the form: Recipient Name & Phone Number
      FormFieldInput(
        value = paidTo,
        onValueChange = { paidTo = it },
        label = "Recipient Name",
        placeholder = "e.g., Bank / Staff / Landlord / Vendor",
        icon = Icons.Default.Person,
        modifier = Modifier
          .fillMaxWidth()
          .testTag("payment_paid_to_input")
      )

      FormFieldInput(
        value = recipientPhone,
        onValueChange = { recipientPhone = it },
        label = "Phone Number",
        placeholder = "Enter phone number",
        icon = Icons.Default.Phone,
        isNumeric = true,
        modifier = Modifier
          .fillMaxWidth()
          .testTag("payment_recipient_phone_input")
      )

      // Payment Type Select Tag + Payment Notes Tab right beside it
      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalAlignment = Alignment.Top
      ) {
        FormSelectDropdown(
          selectedValue = paymentCategory,
          options = PAYMENT_CATEGORY_OPTIONS,
          onValueSelected = { paymentCategory = it },
          label = "Payment Type",
          icon = Icons.Default.Payment,
          modifier = Modifier.weight(1f),
          testTagName = "payment_category_dropdown"
        )
        FormFieldInput(
          value = paymentNotes,
          onValueChange = { paymentNotes = it },
          label = "Payment Notes",
          placeholder = "Enter notes...",
          icon = Icons.Default.ReceiptLong,
          modifier = Modifier
            .weight(1f)
            .testTag("payment_notes_input")
        )
      }

      FormFieldInput(
        value = amountText,
        onValueChange = { amountText = it.filter { ch -> ch.isDigit() } },
        label = "Payment Amount (₹)",
        placeholder = "0",
        icon = Icons.Default.CurrencyRupee,
        isNumeric = true,
        modifier = Modifier
          .fillMaxWidth()
          .testTag("payment_amount_input")
      )

      FormSelectDropdown(
        selectedValue = paymentChannel,
        options = PAYMENT_CHANNEL_OPTIONS,
        onValueSelected = { paymentChannel = it },
        label = "Payment Mode",
        icon = Icons.Default.Payment,
        modifier = Modifier.fillMaxWidth(),
        testTagName = "payment_channel_dropdown"
      )

      FormSelectDropdown(
        selectedValue = paymentStatus,
        options = PAYMENT_STATUS_OPTIONS,
        onValueSelected = { paymentStatus = it },
        label = "Payment Status",
        icon = Icons.Default.CurrencyRupee,
        modifier = Modifier.fillMaxWidth(),
        testTagName = "payment_status_dropdown"
      )

      FormCalendarDateField(
        dateValue = paymentDate,
        onDateChange = { paymentDate = it },
        label = "Payment Date (DD-MM-YYYY)",
        modifier = Modifier.fillMaxWidth()
      )

      FormFieldInput(
        value = referenceNumber,
        onValueChange = { referenceNumber = it },
        label = "Transaction / Reference No.",
        placeholder = "Optional UPI / UTR / Receipt No.",
        icon = Icons.Default.ReceiptLong,
        modifier = Modifier
          .fillMaxWidth()
          .testTag("payment_reference_input")
      )

      if (bookings.isNotEmpty()) {
        FormSelectDropdown(
          selectedValue = selectedBookingLabel,
          options = bookingLinkEntries.map { it.second },
          onValueSelected = { chosenLabel ->
            selectedBookingId = bookingLinkEntries.firstOrNull { it.second == chosenLabel }?.first ?: ""
          },
          label = "Link to Booking / Trip (Optional)",
          icon = Icons.Default.DirectionsCar,
          modifier = Modifier.fillMaxWidth(),
          testTagName = "payment_booking_link_dropdown"
        )
      }

      HorizontalDivider(color = CardBorder.copy(alpha = 0.65f), modifier = Modifier.padding(vertical = 2.dp))
      Surface(
        color = if (paymentStatus == "Paid") KpiGreenBg else KpiOrangeBg,
        shape = RoundedCornerShape(10.dp),
        border = BorderStroke(
          1.dp,
          (if (paymentStatus == "Paid") KpiGreenIcon else KpiOrangeIcon).copy(alpha = 0.35f)
        ),
        modifier = Modifier.fillMaxWidth()
      ) {
        Column(
          modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 12.dp, vertical = 10.dp),
          verticalArrangement = Arrangement.spacedBy(4.dp)
        ) {
          Text(
            text = listOf(paidTo.trim(), paymentCategory, paymentNotes.trim())
              .filter { it.isNotBlank() }
              .joinToString(" • "),
            fontSize = 12.sp,
            fontWeight = FontWeight.Bold,
            color = TextPrimaryDark
          )
          Text(
            text = buildString {
              if (recipientPhone.isNotBlank()) append("Phone: $recipientPhone • ")
              append("Date: ${paymentDate.ifBlank { defaultDate }} • Mode: $paymentChannel")
            },
            fontSize = 11.5.sp,
            color = TextPrimaryDark
          )
          if (selectedBookingId.isNotBlank()) {
            Text(
              text = "Linked Trip: $selectedBookingLabel",
              fontSize = 11.sp,
              fontWeight = FontWeight.SemiBold,
              color = SidebarActiveBlue
            )
          }
          Text(
            text = "${if (paymentStatus == "Paid") "PAID" else "PENDING"}: ${formatInr(parsedAmount)}",
            fontSize = 15.sp,
            fontWeight = FontWeight.ExtraBold,
            color = if (paymentStatus == "Paid") KpiGreenIcon else KpiOrangeIcon
          )
        }
      }
    }
  }
}

@Composable
fun KpiDetailsDialog(
  spec: KpiCardSpec,
  onDismiss: () -> Unit,
  onOpenSection: (CrmSection) -> Unit,
) {
  CrmFormModalShell(
    badgeText = "LIVE TELEMETRY BREAKDOWN",
    badgeBg = spec.iconBg,
    badgeFg = spec.iconTint,
    title = spec.title.replace("\n", " "),
    subtitle = "Synchronized in real time with Cloud Firestore.",
    primaryButtonText = "Open ${spec.targetSection.title}",
    primaryButtonColor = SidebarActiveBlue,
    activeSection = spec.targetSection,
    onSelectSection = onOpenSection,
    onDismiss = onDismiss,
    onConfirm = {
      onDismiss()
      onOpenSection(spec.targetSection)
    }
  ) {
    Surface(
      color = spec.iconBg,
      shape = RoundedCornerShape(14.dp),
      border = BorderStroke(1.dp, spec.iconTint.copy(alpha = 0.3f)),
      modifier = Modifier.fillMaxWidth()
    ) {
      Column(modifier = Modifier.padding(18.dp)) {
        Text("CURRENT LIVE METRIC", fontSize = 11.sp, fontWeight = FontWeight.ExtraBold, color = spec.iconTint)
        Spacer(modifier = Modifier.height(6.dp))
        Text(spec.valueText, fontSize = 28.sp, fontWeight = FontWeight.ExtraBold, color = TextPrimaryDark)
      }
    }
    Text(
      text = "Tap 'Open ${spec.targetSection.title}' below to inspect individual records, create or edit entries, or export audit-ready reports.",
      style = MaterialTheme.typography.bodyMedium,
      color = TextSecondarySlate
    )
  }
}
