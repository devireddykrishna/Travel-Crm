package com.example.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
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
import androidx.compose.material.icons.filled.AlarmOn
import androidx.compose.material.icons.filled.NotificationsOff
import androidx.compose.material.icons.filled.VolumeOff
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedButton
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
import com.example.notifications.ActiveRingingLeadAlarm
import com.example.notifications.LeadAlarmManager
import com.example.ui.theme.TextPrimaryDark
import com.example.ui.theme.TextSecondarySlate

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun LeadAlarmBannerList(
  ringingAlarms: List<ActiveRingingLeadAlarm>,
  onStopAlarm: (leadId: String, offsetMinutes: Int) -> Unit,
  onCancelAllAlarms: (leadId: String) -> Unit,
) {
  if (ringingAlarms.isEmpty()) return

  Column(
    modifier = Modifier
      .fillMaxWidth()
      .padding(bottom = 14.dp)
      .testTag("lead_alarm_banner_list"),
    verticalArrangement = Arrangement.spacedBy(10.dp)
  ) {
    ringingAlarms.forEach { alarm ->
      val badgeText = LeadAlarmManager.offsetBadgeText(alarm.offsetMinutes)
      val detailText = LeadAlarmManager.offsetLabel(alarm.offsetMinutes)
      val routeLine = listOf(alarm.pickupLocation, alarm.dropLocation)
        .filter { it.isNotBlank() }
        .joinToString(" → ")

      Card(
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = Color(0xFFFEF2F2)),
        border = BorderStroke(2.dp, Color(0xFFDC2626)),
        elevation = CardDefaults.cardElevation(defaultElevation = 8.dp),
        modifier = Modifier
          .fillMaxWidth()
          .testTag("lead_alarm_card_${alarm.leadId}")
      ) {
        Column(
          modifier = Modifier.padding(14.dp),
          verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
          Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
          ) {
            Row(
              verticalAlignment = Alignment.CenterVertically,
              horizontalArrangement = Arrangement.spacedBy(10.dp),
              modifier = Modifier.weight(1f)
            ) {
              Box(
                modifier = Modifier
                  .size(40.dp)
                  .clip(RoundedCornerShape(12.dp))
                  .background(Color(0xFFDC2626)),
                contentAlignment = Alignment.Center
              ) {
                Icon(
                  imageVector = Icons.Default.AlarmOn,
                  contentDescription = stringResource(R.string.lead_alarm_title),
                  tint = Color.White,
                  modifier = Modifier.size(22.dp)
                )
              }
              Column(modifier = Modifier.weight(1f)) {
                Text(
                  text = stringResource(R.string.lead_alarm_title).uppercase(),
                  fontSize = 11.sp,
                  fontWeight = FontWeight.ExtraBold,
                  color = Color(0xFFB91C1C),
                  letterSpacing = 0.6.sp
                )
                Text(
                  text = "${alarm.clientName}${if (alarm.clientPhone.isNotBlank()) " • ${alarm.clientPhone}" else ""}",
                  fontSize = 15.sp,
                  fontWeight = FontWeight.ExtraBold,
                  color = TextPrimaryDark
                )
              }
            }
            Surface(
              color = Color(0xFFDC2626),
              shape = RoundedCornerShape(999.dp)
            ) {
              Text(
                text = badgeText,
                fontSize = 11.sp,
                fontWeight = FontWeight.ExtraBold,
                color = Color.White,
                modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
              )
            }
          }

          Surface(
            color = Color.White,
            shape = RoundedCornerShape(10.dp),
            border = BorderStroke(1.dp, Color(0xFFFECACA)),
            modifier = Modifier.fillMaxWidth()
          ) {
            Column(
              modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
              verticalArrangement = Arrangement.spacedBy(2.dp)
            ) {
              Text(
                text = "Booking Time: ${alarm.travelDateTime} ($detailText)",
                fontSize = 12.5.sp,
                fontWeight = FontWeight.Bold,
                color = Color(0xFF991B1B)
              )
              if (routeLine.isNotBlank()) {
                Text(
                  text = "Route: $routeLine • ${alarm.tripType.ifBlank { "One-Way Cab" }}",
                  fontSize = 12.sp,
                  color = TextSecondarySlate
                )
              }
            }
          }

          FlowRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
          ) {
            Button(
              onClick = { onStopAlarm(alarm.leadId, alarm.offsetMinutes) },
              colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFDC2626)),
              shape = RoundedCornerShape(10.dp),
              contentPadding = PaddingValues(horizontal = 14.dp, vertical = 10.dp),
              modifier = Modifier
                .heightIn(min = 48.dp)
                .testTag("stop_lead_alarm_${alarm.leadId}")
            ) {
              Icon(
                imageVector = Icons.Default.VolumeOff,
                contentDescription = null,
                tint = Color.White,
                modifier = Modifier.size(16.dp)
              )
              Spacer(modifier = Modifier.width(6.dp))
              Text(
                text = stringResource(R.string.stop_alarm_button),
                fontSize = 13.sp,
                fontWeight = FontWeight.ExtraBold,
                color = Color.White
              )
            }

            OutlinedButton(
              onClick = { onCancelAllAlarms(alarm.leadId) },
              border = BorderStroke(1.5.dp, Color(0xFFDC2626)),
              shape = RoundedCornerShape(10.dp),
              contentPadding = PaddingValues(horizontal = 14.dp, vertical = 10.dp),
              modifier = Modifier
                .heightIn(min = 48.dp)
                .testTag("cancel_lead_alarms_${alarm.leadId}")
            ) {
              Icon(
                imageVector = Icons.Default.NotificationsOff,
                contentDescription = null,
                tint = Color(0xFFB91C1C),
                modifier = Modifier.size(16.dp)
              )
              Spacer(modifier = Modifier.width(6.dp))
              Text(
                text = stringResource(R.string.cancel_lead_alarms_button),
                fontSize = 13.sp,
                fontWeight = FontWeight.Bold,
                color = Color(0xFFB91C1C)
              )
            }
          }
        }
      }
    }
  }
}
