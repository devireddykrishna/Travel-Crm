package com.example.notifications

import android.Manifest
import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.example.MainActivity
import com.example.R
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale
import kotlin.math.abs

data class BookingReminderItem(
  val bookingId: String,
  val customerName: String,
  val customerPhone: String,
  val pickupLocation: String,
  val dropLocation: String,
  val vehicleModel: String,
  val vehicleNumber: String,
  val tripDate: String,
  val pickupTime: String,
  val pickupEpochMillis: Long,
  val manuallyDismissed: Boolean = false,
  val lastRemindedAtMillis: Long = 0L,
  val reminderCount: Int = 0,
)

object BookingReminderManager {
  const val CHANNEL_ID = "booking_pickup_reminders"
  const val ACTION_BOOKING_REMINDER = "com.example.ACTION_BOOKING_REMINDER"
  const val ACTION_TURN_OFF_REMINDER = "com.example.ACTION_TURN_OFF_REMINDER"
  const val EXTRA_BOOKING_ID = "extra_booking_id"

  const val TWO_HOURS_MILLIS = 2L * 60L * 60L * 1000L
  const val REPEAT_INTERVAL_MILLIS = 30L * 60L * 1000L

  private const val PREFS_NAME = "booking_reminder_prefs"
  private const val KEY_REMINDERS_JSON = "reminders_json"

  fun ensureNotificationChannel(context: Context) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
      val existing = manager.getNotificationChannel(CHANNEL_ID)
      if (existing == null) {
        val channel = NotificationChannel(
          CHANNEL_ID,
          context.getString(R.string.booking_reminder_channel_name),
          NotificationManager.IMPORTANCE_HIGH
        ).apply {
          description = context.getString(R.string.booking_reminder_channel_desc)
          enableVibration(true)
        }
        manager.createNotificationChannel(channel)
      }
    }
  }

  fun defaultPickupTime24h(): String {
    val cal = Calendar.getInstance()
    cal.add(Calendar.HOUR_OF_DAY, 3)
    cal.set(Calendar.MINUTE, 0)
    return String.format(Locale.US, "%02d:%02d", cal.get(Calendar.HOUR_OF_DAY), cal.get(Calendar.MINUTE))
  }

  fun formatDisplayTime(rawTime: String): String {
    val trimmed = rawTime.trim()
    if (trimmed.isBlank()) return "09:00 AM"
    val upper = trimmed.uppercase(Locale.US)
    val explicitPm = upper.contains("PM")
    val explicitAm = upper.contains("AM")
    val parts = upper.replace("AM", "").replace("PM", "").trim().split(":")
    if (parts.size < 2) return trimmed
    var hour = parts[0].filter { it.isDigit() }.toIntOrNull() ?: return trimmed
    val minute = parts[1].filter { it.isDigit() }.toIntOrNull()?.coerceIn(0, 59) ?: 0
    if (explicitPm && hour in 1..11) hour += 12
    if (explicitAm && hour == 12) hour = 0
    val amPm = if (hour >= 12) "PM" else "AM"
    val hour12 = when {
      hour == 0 -> 12
      hour > 12 -> hour - 12
      else -> hour
    }
    return String.format(Locale.US, "%02d:%02d %s", hour12, minute, amPm)
  }

  fun parsePickupEpochMillis(tripDate: String, pickupTime24h: String): Long? {
    val cleanDate = tripDate.trim()
    if (cleanDate.isBlank()) return null
    val patterns = listOf("dd-MM-yyyy", "yyyy-MM-dd", "dd/MM/yyyy")
    var parsedDate: java.util.Date? = null
    for (p in patterns) {
      try {
        val sdf = SimpleDateFormat(p, Locale.US).apply { isLenient = false }
        parsedDate = sdf.parse(cleanDate)
        if (parsedDate != null) break
      } catch (_: Exception) {
      }
    }
    val date = parsedDate ?: return null
    val cal = Calendar.getInstance().apply { time = date }
    val timeParts = pickupTime24h.trim().split(":")
    val hour = timeParts.getOrNull(0)?.toIntOrNull()?.coerceIn(0, 23) ?: 9
    val minute = timeParts.getOrNull(1)?.filter { it.isDigit() }?.toIntOrNull()?.coerceIn(0, 59) ?: 0
    cal.set(Calendar.HOUR_OF_DAY, hour)
    cal.set(Calendar.MINUTE, minute)
    cal.set(Calendar.SECOND, 0)
    cal.set(Calendar.MILLISECOND, 0)
    return cal.timeInMillis
  }

  fun loadAllReminders(context: Context): List<BookingReminderItem> {
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    val raw = prefs.getString(KEY_REMINDERS_JSON, null) ?: return emptyList()
    return runCatching {
      val arr = JSONArray(raw)
      val list = mutableListOf<BookingReminderItem>()
      for (i in 0 until arr.length()) {
        val obj = arr.getJSONObject(i)
        list.add(
          BookingReminderItem(
            bookingId = obj.optString("bookingId"),
            customerName = obj.optString("customerName"),
            customerPhone = obj.optString("customerPhone"),
            pickupLocation = obj.optString("pickupLocation"),
            dropLocation = obj.optString("dropLocation"),
            vehicleModel = obj.optString("vehicleModel"),
            vehicleNumber = obj.optString("vehicleNumber"),
            tripDate = obj.optString("tripDate"),
            pickupTime = obj.optString("pickupTime", "09:00"),
            pickupEpochMillis = obj.optLong("pickupEpochMillis", 0L),
            manuallyDismissed = obj.optBoolean("manuallyDismissed", false),
            lastRemindedAtMillis = obj.optLong("lastRemindedAtMillis", 0L),
            reminderCount = obj.optInt("reminderCount", 0),
          )
        )
      }
      list
    }.getOrDefault(emptyList())
  }

  private fun saveAllReminders(context: Context, items: List<BookingReminderItem>) {
    val arr = JSONArray()
    items.forEach { item ->
      val obj = JSONObject().apply {
        put("bookingId", item.bookingId)
        put("customerName", item.customerName)
        put("customerPhone", item.customerPhone)
        put("pickupLocation", item.pickupLocation)
        put("dropLocation", item.dropLocation)
        put("vehicleModel", item.vehicleModel)
        put("vehicleNumber", item.vehicleNumber)
        put("tripDate", item.tripDate)
        put("pickupTime", item.pickupTime)
        put("pickupEpochMillis", item.pickupEpochMillis)
        put("manuallyDismissed", item.manuallyDismissed)
        put("lastRemindedAtMillis", item.lastRemindedAtMillis)
        put("reminderCount", item.reminderCount)
      }
      arr.put(obj)
    }
    context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      .edit()
      .putString(KEY_REMINDERS_JSON, arr.toString())
      .apply()
  }

  fun getReminderForBooking(context: Context, bookingId: String): BookingReminderItem? {
    if (bookingId.isBlank()) return null
    return loadAllReminders(context).firstOrNull { it.bookingId == bookingId }
  }

  fun scheduleBookingReminder(
    context: Context,
    bookingId: String,
    customerName: String,
    customerPhone: String,
    pickupLocation: String,
    dropLocation: String,
    vehicleModel: String,
    vehicleNumber: String,
    tripDate: String,
    pickupTime24h: String,
    resetDismissed: Boolean = true,
  ) {
    if (bookingId.isBlank()) return
    val pickupMillis = parsePickupEpochMillis(tripDate, pickupTime24h) ?: return
    val existingList = loadAllReminders(context).toMutableList()
    val prev = existingList.firstOrNull { it.bookingId == bookingId }
    val dismissed = if (resetDismissed) false else (prev?.manuallyDismissed ?: false)
    val updated = BookingReminderItem(
      bookingId = bookingId,
      customerName = customerName,
      customerPhone = customerPhone,
      pickupLocation = pickupLocation,
      dropLocation = dropLocation,
      vehicleModel = vehicleModel,
      vehicleNumber = vehicleNumber,
      tripDate = tripDate,
      pickupTime = pickupTime24h.ifBlank { "09:00" },
      pickupEpochMillis = pickupMillis,
      manuallyDismissed = dismissed,
      lastRemindedAtMillis = if (resetDismissed) 0L else (prev?.lastRemindedAtMillis ?: 0L),
      reminderCount = if (resetDismissed) 0 else (prev?.reminderCount ?: 0),
    )
    existingList.removeAll { it.bookingId == bookingId }
    existingList.add(updated)
    saveAllReminders(context, existingList)

    if (dismissed) {
      cancelScheduledAlarm(context, bookingId)
      return
    }

    val now = System.currentTimeMillis()
    val twoHoursBefore = pickupMillis - TWO_HOURS_MILLIS
    if (now >= twoHoursBefore) {
      // Already within 2 hours of pickup: fire notification immediately & schedule next 30-min repeat
      fireReminderNowAndScheduleRepeat(context, bookingId)
    } else {
      scheduleAlarmAt(context, bookingId, twoHoursBefore)
    }
  }

  fun fireReminderNowAndScheduleRepeat(context: Context, bookingId: String) {
    val all = loadAllReminders(context).toMutableList()
    val index = all.indexOfFirst { it.bookingId == bookingId }
    if (index == -1) return
    val item = all[index]
    if (item.manuallyDismissed) {
      cancelScheduledAlarm(context, bookingId)
      return
    }
    val now = System.currentTimeMillis()
    val updated = item.copy(
      lastRemindedAtMillis = now,
      reminderCount = item.reminderCount + 1
    )
    all[index] = updated
    saveAllReminders(context, all)

    postReminderNotification(context, updated)
    scheduleAlarmAt(context, bookingId, now + REPEAT_INTERVAL_MILLIS)
  }

  fun checkDueRemindersInForeground(context: Context, now: Long = System.currentTimeMillis()): List<BookingReminderItem> {
    val all = loadAllReminders(context).toMutableList()
    var mutated = false
    val activeDue = mutableListOf<BookingReminderItem>()
    for (i in all.indices) {
      val item = all[i]
      if (item.manuallyDismissed || item.pickupEpochMillis <= 0L) continue
      val startAt = item.pickupEpochMillis - TWO_HOURS_MILLIS
      if (now >= startAt) {
        val shouldNotifyAgain = item.lastRemindedAtMillis == 0L || (now - item.lastRemindedAtMillis) >= REPEAT_INTERVAL_MILLIS
        val current = if (shouldNotifyAgain) {
          val next = item.copy(
            lastRemindedAtMillis = now,
            reminderCount = item.reminderCount + 1
          )
          all[i] = next
          mutated = true
          postReminderNotification(context, next)
          scheduleAlarmAt(context, next.bookingId, now + REPEAT_INTERVAL_MILLIS)
          next
        } else {
          item
        }
        activeDue.add(current)
      }
    }
    if (mutated) {
      saveAllReminders(context, all)
    }
    return activeDue.sortedBy { it.pickupEpochMillis }
  }

  fun turnOffReminderManually(context: Context, bookingId: String) {
    val all = loadAllReminders(context).toMutableList()
    val index = all.indexOfFirst { it.bookingId == bookingId }
    if (index != -1) {
      all[index] = all[index].copy(manuallyDismissed = true)
      saveAllReminders(context, all)
    }
    cancelScheduledAlarm(context, bookingId)
    NotificationManagerCompat.from(context).cancel(notificationIdFor(bookingId))
  }

  fun enableReminderAgain(context: Context, bookingId: String) {
    val item = getReminderForBooking(context, bookingId) ?: return
    scheduleBookingReminder(
      context = context,
      bookingId = item.bookingId,
      customerName = item.customerName,
      customerPhone = item.customerPhone,
      pickupLocation = item.pickupLocation,
      dropLocation = item.dropLocation,
      vehicleModel = item.vehicleModel,
      vehicleNumber = item.vehicleNumber,
      tripDate = item.tripDate,
      pickupTime24h = item.pickupTime,
      resetDismissed = true
    )
  }

  fun removeReminderForBooking(context: Context, bookingId: String) {
    val all = loadAllReminders(context).filterNot { it.bookingId == bookingId }
    saveAllReminders(context, all)
    cancelScheduledAlarm(context, bookingId)
    NotificationManagerCompat.from(context).cancel(notificationIdFor(bookingId))
  }

  fun buildCountdownText(pickupEpochMillis: Long, now: Long = System.currentTimeMillis()): String {
    val diffMinutes = (pickupEpochMillis - now) / 60_000L
    return when {
      diffMinutes > 60L -> {
        val h = diffMinutes / 60L
        val m = diffMinutes % 60L
        if (m > 0L) "In ${h}h ${m}m" else "In ${h}h"
      }
      diffMinutes > 0L -> "In ${diffMinutes} min"
      diffMinutes == 0L -> "Pickup Now"
      else -> "Pickup passed ${abs(diffMinutes)} min ago"
    }
  }

  private fun notificationIdFor(bookingId: String): Int {
    return 40000 + (abs(bookingId.hashCode()) % 10000)
  }

  private fun alarmPendingIntent(context: Context, bookingId: String): PendingIntent {
    val intent = Intent(context, BookingReminderReceiver::class.java).apply {
      action = ACTION_BOOKING_REMINDER
      putExtra(EXTRA_BOOKING_ID, bookingId)
    }
    return PendingIntent.getBroadcast(
      context,
      notificationIdFor(bookingId),
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
  }

  private fun scheduleAlarmAt(context: Context, bookingId: String, triggerAtMillis: Long) {
    val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
    val pi = alarmPendingIntent(context, bookingId)
    alarmManager.cancel(pi)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
      alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi)
    } else {
      alarmManager.set(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi)
    }
  }

  private fun cancelScheduledAlarm(context: Context, bookingId: String) {
    val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
    alarmManager.cancel(alarmPendingIntent(context, bookingId))
  }

  private fun postReminderNotification(context: Context, item: BookingReminderItem) {
    ensureNotificationChannel(context)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      val granted = ContextCompat.checkSelfPermission(
        context,
        Manifest.permission.POST_NOTIFICATIONS
      ) == PackageManager.PERMISSION_GRANTED
      if (!granted) return
    }

    val openIntent = Intent(context, MainActivity::class.java).apply {
      flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
    }
    val openPendingIntent = PendingIntent.getActivity(
      context,
      notificationIdFor(item.bookingId) + 10000,
      openIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    val turnOffIntent = Intent(context, BookingReminderReceiver::class.java).apply {
      action = ACTION_TURN_OFF_REMINDER
      putExtra(EXTRA_BOOKING_ID, item.bookingId)
    }
    val turnOffPendingIntent = PendingIntent.getBroadcast(
      context,
      notificationIdFor(item.bookingId) + 20000,
      turnOffIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    val displayTime = formatDisplayTime(item.pickupTime)
    val countdown = buildCountdownText(item.pickupEpochMillis)
    val vehicleLine = listOf(item.vehicleModel, item.vehicleNumber).filter { it.isNotBlank() }.joinToString(" • ")
    val body = buildString {
      append("${item.customerName.ifBlank { "Customer" }} • ${item.tripDate} at $displayTime ($countdown)")
      if (item.pickupLocation.isNotBlank() || item.dropLocation.isNotBlank()) {
        append("\n${item.pickupLocation} → ${item.dropLocation}")
      }
      if (vehicleLine.isNotBlank()) {
        append("\nVehicle: $vehicleLine")
      }
      append("\nRepeats every 30 min until turned off manually.")
    }

    val notification = NotificationCompat.Builder(context, CHANNEL_ID)
      .setSmallIcon(R.mipmap.ic_launcher)
      .setContentTitle("${context.getString(R.string.booking_reminder_title)} ($countdown)")
      .setContentText("${item.customerName} • ${item.tripDate} at $displayTime")
      .setStyle(NotificationCompat.BigTextStyle().bigText(body))
      .setPriority(NotificationCompat.PRIORITY_HIGH)
      .setCategory(NotificationCompat.CATEGORY_REMINDER)
      .setContentIntent(openPendingIntent)
      .addAction(0, context.getString(R.string.turn_off_reminder), turnOffPendingIntent)
      .setAutoCancel(false)
      .build()

    runCatching {
      NotificationManagerCompat.from(context).notify(notificationIdFor(item.bookingId), notification)
    }
  }
}
