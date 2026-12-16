package com.example.notifications

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class LeadAlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val appCtx = context.applicationContext
    val leadId = intent.getStringExtra(LeadAlarmManager.EXTRA_LEAD_ID).orEmpty()
    val offsetMinutes = intent.getIntExtra(LeadAlarmManager.EXTRA_OFFSET_MINUTES, 0)
    val slotKey = intent.getStringExtra(LeadAlarmManager.EXTRA_SLOT_KEY).orEmpty()

    when (intent.action) {
      LeadAlarmManager.ACTION_LEAD_ALARM_TRIGGER -> {
        if (leadId.isNotBlank()) {
          LeadAlarmManager.onAlarmSlotTriggered(appCtx, leadId, offsetMinutes, slotKey)
        }
      }
      LeadAlarmManager.ACTION_LEAD_ALARM_STOP -> {
        if (leadId.isNotBlank()) {
          LeadAlarmManager.stopRingingAlarm(appCtx, leadId, offsetMinutes)
        }
      }
      LeadAlarmManager.ACTION_LEAD_ALARM_CANCEL_ALL -> {
        if (leadId.isNotBlank()) {
          LeadAlarmManager.cancelAllAlarmsForLead(appCtx, leadId, reason = "Cancelled by user")
        }
      }
    }
  }
}

class LeadAlarmBootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val action = intent.action ?: return
    if (action == Intent.ACTION_BOOT_COMPLETED || action == Intent.ACTION_MY_PACKAGE_REPLACED) {
      LeadAlarmManager.rescheduleAllPendingAlarmsAfterBoot(context.applicationContext)
    }
  }
}
