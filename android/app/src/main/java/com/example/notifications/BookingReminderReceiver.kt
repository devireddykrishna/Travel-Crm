package com.example.notifications

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class BookingReminderReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val bookingId = intent.getStringExtra(BookingReminderManager.EXTRA_BOOKING_ID) ?: return
    when (intent.action) {
      BookingReminderManager.ACTION_BOOKING_REMINDER -> {
        BookingReminderManager.fireReminderNowAndScheduleRepeat(context.applicationContext, bookingId)
      }
      BookingReminderManager.ACTION_TURN_OFF_REMINDER -> {
        BookingReminderManager.turnOffReminderManually(context.applicationContext, bookingId)
      }
    }
  }
}
