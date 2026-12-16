package com.example.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.NotificationsActive
import androidx.compose.material.icons.filled.NotificationsOff
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.notifications.BookingReminderItem
import com.example.notifications.BookingReminderManager

@Composable
fun BookingReminderBannerList(
  dueReminders: List<BookingReminderItem>,
  onTurnOffReminder: (String) -> Unit,
  modifier: Modifier = Modifier,
) {
  if (dueReminders.isEmpty()) return

  Column(
    modifier = modifier
      .fillMaxWidth()
      .padding(bottom = 12.dp),
    verticalArrangement = Arrangement.spacedBy(8.dp)
  ) {
    dueReminders.forEach { reminder ->
      val displayTime = BookingReminderManager.formatDisplayTime(reminder.pickupTime)
      val countdown = BookingReminderManager.buildCountdownText(reminder.pickupEpochMillis)
      Card(
        shape = RoundedCornerShape(14.dp),
        colors = CardDefaults.cardColors(containerColor = Color(0xFFFFF7ED)),
        border = BorderStroke(1.5.dp, Color(0xFFEA580C)),
        elevation = CardDefaults.cardElevation(defaultElevation = 4.dp),
        modifier = Modifier
          .fillMaxWidth()
          .testTag("booking_reminder_banner_${reminder.bookingId}")
      ) {
        Column(
          modifier = Modifier
            .fillMaxWidth()
            .padding(14.dp),
          verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
          Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp),
            modifier = Modifier.fillMaxWidth()
          ) {
            Box(
              modifier = Modifier
                .size(38.dp)
                .clip(RoundedCornerShape(10.dp))
                .background(Color(0xFFEA580C)),
              contentAlignment = Alignment.Center
            ) {
              Icon(
                imageVector = Icons.Default.NotificationsActive,
                contentDescription = stringResource(R.string.booking_reminder_title),
                tint = Color.White,
                modifier = Modifier.size(20.dp)
              )
            }
            Column(modifier = Modifier.weight(1f)) {
              Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp)
              ) {
                Text(
                  text = stringResource(R.string.booking_reminder_title),
                  fontWeight = FontWeight.ExtraBold,
                  fontSize = 14.sp,
                  color = Color(0xFF9A3412)
                )
                Surface(
                  color = Color(0xFFFED7AA),
                  shape = RoundedCornerShape(999.dp)
                ) {
                  Text(
                    text = countdown,
                    fontSize = 10.5.sp,
                    fontWeight = FontWeight.ExtraBold,
                    color = Color(0xFF9A3412),
                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp)
                  )
                }
              }
              Text(
                text = "${reminder.customerName.ifBlank { "Customer" }} • ${reminder.tripDate} at $displayTime",
                fontWeight = FontWeight.Bold,
                fontSize = 12.5.sp,
                color = Color(0xFF1E293B)
              )
            }
          }

          if (reminder.pickupLocation.isNotBlank() || reminder.dropLocation.isNotBlank()) {
            Text(
              text = "${reminder.pickupLocation} → ${reminder.dropLocation}",
              fontSize = 12.sp,
              fontWeight = FontWeight.SemiBold,
              color = Color(0xFF475569)
            )
          }

          val vehicleText = listOf(reminder.vehicleModel, reminder.vehicleNumber)
            .filter { it.isNotBlank() }
            .joinToString(" • ")
          if (vehicleText.isNotBlank()) {
            Text(
              text = "Vehicle: $vehicleText",
              fontSize = 11.5.sp,
              color = Color(0xFF475569)
            )
          }

          Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
          ) {
            Text(
              text = "Repeats every 30 min until turned off",
              fontSize = 11.sp,
              fontWeight = FontWeight.Medium,
              color = Color(0xFFC2410C),
              modifier = Modifier.weight(1f)
            )
            Spacer(modifier = Modifier.width(8.dp))
            Button(
              onClick = { onTurnOffReminder(reminder.bookingId) },
              colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFDC2626)),
              shape = RoundedCornerShape(10.dp),
              contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp),
              modifier = Modifier
                .heightIn(min = 48.dp)
                .testTag("turn_off_reminder_button_${reminder.bookingId}")
            ) {
              Icon(
                imageVector = Icons.Default.NotificationsOff,
                contentDescription = stringResource(R.string.turn_off_reminder),
                tint = Color.White,
                modifier = Modifier.size(16.dp)
              )
              Spacer(modifier = Modifier.width(6.dp))
              Text(
                text = stringResource(R.string.turn_off_reminder),
                fontSize = 12.sp,
                fontWeight = FontWeight.ExtraBold,
                color = Color.White
              )
            }
          }
        }
      }
    }
  }
}
