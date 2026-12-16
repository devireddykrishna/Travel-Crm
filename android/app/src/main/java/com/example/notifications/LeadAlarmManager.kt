package com.example.notifications

import android.Manifest
import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.media.AudioAttributes
import android.media.Ringtone
import android.media.RingtoneManager
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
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
import java.util.UUID
import kotlin.math.abs

data class LeadAlarmSlot(
  val offsetMinutes: Int,
  val triggerAtMillis: Long,
  val slotKey: String,
  val delivered: Boolean = false,
)

data class LeadAlarmSchedule(
  val leadId: String,
  val clientName: String,
  val clientPhone: String,
  val pickupLocation: String,
  val dropLocation: String,
  val tripType: String,
  val travelDateTime: String,
  val bookingEpochMillis: Long,
  val originDeviceId: String,
  val createdViaNewLeadForm: Boolean,
  val active: Boolean = true,
  val cancelledReason: String = "",
  val slots: List<LeadAlarmSlot> = emptyList(),
)

data class ActiveRingingLeadAlarm(
  val leadId: String,
  val slotKey: String,
  val offsetMinutes: Int,
  val clientName: String,
  val clientPhone: String,
  val pickupLocation: String,
  val dropLocation: String,
  val tripType: String,
  val travelDateTime: String,
  val bookingEpochMillis: Long,
  val triggeredAtMillis: Long,
)

object LeadAlarmManager {
  const val ALARM_CHANNEL_ID = "lead_booking_alarm_channel_v1"
  const val ACTION_LEAD_ALARM_TRIGGER = "com.example.ACTION_LEAD_ALARM_TRIGGER"
  const val ACTION_LEAD_ALARM_STOP = "com.example.ACTION_LEAD_ALARM_STOP"
  const val ACTION_LEAD_ALARM_CANCEL_ALL = "com.example.ACTION_LEAD_ALARM_CANCEL_ALL"

  const val EXTRA_LEAD_ID = "extra_lead_id"
  const val EXTRA_OFFSET_MINUTES = "extra_offset_minutes"
  const val EXTRA_SLOT_KEY = "extra_slot_key"

  /**
   * Exact alarm schedule offsets in minutes before booking time:
   * - 120 min (2 hours before)
   * - 90 min (1 hour 30 minutes before)
   * - 60 min (1 hour before)
   * - 30 min (30 minutes before)
   * - 0 min (At the exact booking time)
   */
  val ALARM_OFFSETS_MINUTES: List<Int> = listOf(120, 90, 60, 30, 0)

  private const val PREFS_NAME = "lead_alarm_scheduler_prefs"
  private const val KEY_DEVICE_ID = "origin_device_id"
  private const val KEY_SCHEDULES_JSON = "lead_alarm_schedules_json"
  private const val KEY_DELIVERED_KEYS_JSON = "delivered_alarm_slot_keys_json"
  private const val KEY_RINGING_JSON = "active_ringing_lead_alarms_json"

  // Grace window (15 minutes) for foreground catch-up if Doze delayed delivery slightly
  private const val CATCHUP_GRACE_MILLIS = 15L * 60L * 1000L

  @Volatile
  private var activeRingtone: Ringtone? = null

  fun getOrCreateDeviceId(context: Context): String {
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    val existing = prefs.getString(KEY_DEVICE_ID, null)
    if (!existing.isNullOrBlank()) return existing
    val created = "android_${UUID.randomUUID()}"
    prefs.edit().putString(KEY_DEVICE_ID, created).apply()
    return created
  }

  fun ensureAlarmNotificationChannel(context: Context) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
      if (manager.getNotificationChannel(ALARM_CHANNEL_ID) == null) {
        val alarmUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
          ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
        val audioAttributes = AudioAttributes.Builder()
          .setUsage(AudioAttributes.USAGE_ALARM)
          .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
          .build()
        val channel = NotificationChannel(
          ALARM_CHANNEL_ID,
          context.getString(R.string.lead_alarm_channel_name),
          NotificationManager.IMPORTANCE_HIGH
        ).apply {
          description = context.getString(R.string.lead_alarm_channel_desc)
          enableVibration(true)
          vibrationPattern = longArrayOf(0L, 600L, 250L, 600L, 250L, 800L)
          setSound(alarmUri, audioAttributes)
          lockscreenVisibility = Notification.VISIBILITY_PUBLIC
          runCatching { setBypassDnd(true) }
        }
        manager.createNotificationChannel(channel)
      }
    }
  }

  fun offsetLabel(offsetMinutes: Int): String {
    return when (offsetMinutes) {
      120 -> "2 hours before booking"
      90 -> "1 hour 30 minutes before booking"
      60 -> "1 hour before booking"
      30 -> "30 minutes before booking"
      0 -> "Exact booking time — Now!"
      else -> if (offsetMinutes > 0) "$offsetMinutes min before booking" else "Booking time"
    }
  }

  fun offsetBadgeText(offsetMinutes: Int): String {
    return when (offsetMinutes) {
      120 -> "2h Before"
      90 -> "1h 30m Before"
      60 -> "1h Before"
      30 -> "30m Before"
      0 -> "BOOKING NOW"
      else -> "${offsetMinutes}m Before"
    }
  }

  fun buildSlotKey(leadId: String, bookingEpochMillis: Long, offsetMinutes: Int): String {
    return "${leadId}_${bookingEpochMillis}_${offsetMinutes}"
  }

  /**
   * Parses travelDateTime strings like:
   * - "15-08-2026 02:30 PM"
   * - "15-08-2026 14:30"
   * - "2026-08-15 09:00 AM"
   */
  fun parseLeadTravelDateTimeMillis(travelDateTime: String): Long? {
    val clean = travelDateTime.trim().replace(Regex("\\s+"), " ")
    if (clean.isBlank()) return null

    val fullPatterns = listOf(
      "dd-MM-yyyy hh:mm a",
      "dd-MM-yyyy h:mm a",
      "dd-MM-yyyy HH:mm",
      "yyyy-MM-dd hh:mm a",
      "yyyy-MM-dd h:mm a",
      "yyyy-MM-dd HH:mm",
      "dd/MM/yyyy hh:mm a",
      "dd/MM/yyyy HH:mm"
    )
    for (pattern in fullPatterns) {
      try {
        val sdf = SimpleDateFormat(pattern, Locale.US).apply { isLenient = false }
        val parsed = sdf.parse(clean)
        if (parsed != null) {
          val cal = Calendar.getInstance().apply {
            time = parsed
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
          }
          return cal.timeInMillis
        }
      } catch (_: Exception) {
      }
    }
    return null
  }

  /**
   * Schedules the 5 mobile alarm notifications (-120m, -90m, -60m, -30m, 0m)
   * ONLY for leads created through the New Lead Entry Form.
   */
  fun scheduleAlarmsForNewLead(
    context: Context,
    leadId: String,
    clientName: String,
    clientPhone: String,
    pickupLocation: String,
    dropLocation: String,
    tripType: String,
    travelDateTime: String,
    createdViaNewLeadForm: Boolean,
    nowMillis: Long = System.currentTimeMillis(),
  ): LeadAlarmSchedule? {
    if (!createdViaNewLeadForm || leadId.isBlank()) return null
    val bookingMillis = parseLeadTravelDateTimeMillis(travelDateTime) ?: return null

    ensureAlarmNotificationChannel(context)
    // Cancel any stale alarms for this leadId before registering the new schedule
    cancelSystemAlarmsForLead(context, leadId)

    val deviceId = getOrCreateDeviceId(context)
    val deliveredSet = loadDeliveredSlotKeys(context)

    val slots = ALARM_OFFSETS_MINUTES.map { offset ->
      val triggerAt = bookingMillis - (offset * 60_000L)
      val slotKey = buildSlotKey(leadId, bookingMillis, offset)
      val alreadyPast = triggerAt < (nowMillis - 60_000L)
      LeadAlarmSlot(
        offsetMinutes = offset,
        triggerAtMillis = triggerAt,
        slotKey = slotKey,
        delivered = alreadyPast || slotKey in deliveredSet
      )
    }

    val schedule = LeadAlarmSchedule(
      leadId = leadId,
      clientName = clientName.ifBlank { "Customer" },
      clientPhone = clientPhone,
      pickupLocation = pickupLocation,
      dropLocation = dropLocation,
      tripType = tripType.ifBlank { "One-Way Cab" },
      travelDateTime = travelDateTime,
      bookingEpochMillis = bookingMillis,
      originDeviceId = deviceId,
      createdViaNewLeadForm = true,
      active = true,
      cancelledReason = "",
      slots = slots
    )

    val all = loadAllSchedules(context).filterNot { it.leadId == leadId }.toMutableList()
    all.add(schedule)
    saveAllSchedules(context, all)

    slots.filter { !it.delivered }.forEach { slot ->
      val effectiveTrigger = if (slot.triggerAtMillis <= nowMillis) nowMillis + 1_500L else slot.triggerAtMillis
      scheduleExactSystemAlarm(context, leadId, slot.offsetMinutes, slot.slotKey, effectiveTrigger)
    }

    return schedule
  }

  /**
   * Automatically cancels ALL pending alarms for a lead (when deleted or booking date/time changed).
   */
  fun cancelAllAlarmsForLead(
    context: Context,
    leadId: String,
    reason: String = "Cancelled",
    removeRecord: Boolean = false,
  ) {
    if (leadId.isBlank()) return
    cancelSystemAlarmsForLead(context, leadId)

    // Cancel any displayed notifications for all 5 slots of this lead
    val nm = NotificationManagerCompat.from(context)
    ALARM_OFFSETS_MINUTES.forEach { offset ->
      nm.cancel(notificationIdFor(leadId, offset))
    }

    // Remove from active ringing alarms & stop ringtone if needed
    val remainingRinging = loadActiveRingingAlarms(context).filterNot { it.leadId == leadId }
    saveActiveRingingAlarms(context, remainingRinging)
    if (remainingRinging.isEmpty()) {
      stopAlarmSoundAndVibration(context)
    }

    val all = loadAllSchedules(context).toMutableList()
    if (removeRecord) {
      all.removeAll { it.leadId == leadId }
    } else {
      val idx = all.indexOfFirst { it.leadId == leadId }
      if (idx != -1) {
        all[idx] = all[idx].copy(
          active = false,
          cancelledReason = reason,
          slots = all[idx].slots.map { it.copy(delivered = true) }
        )
      }
    }
    saveAllSchedules(context, all)
  }

  /**
   * Called by LeadAlarmReceiver when a scheduled alarm fires in background or foreground.
   * Performs strict origin-device & slot-key deduplication so no duplicate notifications fire.
   */
  fun onAlarmSlotTriggered(
    context: Context,
    leadId: String,
    offsetMinutes: Int,
    slotKey: String,
    nowMillis: Long = System.currentTimeMillis(),
  ) {
    val all = loadAllSchedules(context).toMutableList()
    val idx = all.indexOfFirst { it.leadId == leadId }
    if (idx == -1) return
    val schedule = all[idx]
    val localDeviceId = getOrCreateDeviceId(context)

    // Strict guard: only active alarms created via New Lead Entry Form on this origin device
    if (!schedule.active || !schedule.createdViaNewLeadForm || schedule.originDeviceId != localDeviceId) {
      cancelSystemAlarmsForLead(context, leadId)
      return
    }

    // Deduplication check: never deliver the same slotKey twice
    val resolvedKey = slotKey.ifBlank { buildSlotKey(leadId, schedule.bookingEpochMillis, offsetMinutes) }
    val deliveredSet = loadDeliveredSlotKeys(context).toMutableSet()
    if (resolvedKey in deliveredSet) {
      return
    }

    // Claim slot atomically in persisted dedup set
    deliveredSet.add(resolvedKey)
    saveDeliveredSlotKeys(context, deliveredSet)

    val updatedSlots = schedule.slots.map { s ->
      if (s.slotKey == resolvedKey || s.offsetMinutes == offsetMinutes) s.copy(delivered = true) else s
    }
    val hasRemaining = updatedSlots.any { !it.delivered }
    all[idx] = schedule.copy(
      slots = updatedSlots,
      active = hasRemaining
    )
    saveAllSchedules(context, all)

    // Record active ringing alarm for in-app alarm banner
    val ringingItem = ActiveRingingLeadAlarm(
      leadId = schedule.leadId,
      slotKey = resolvedKey,
      offsetMinutes = offsetMinutes,
      clientName = schedule.clientName,
      clientPhone = schedule.clientPhone,
      pickupLocation = schedule.pickupLocation,
      dropLocation = schedule.dropLocation,
      tripType = schedule.tripType,
      travelDateTime = schedule.travelDateTime,
      bookingEpochMillis = schedule.bookingEpochMillis,
      triggeredAtMillis = nowMillis
    )
    val ringingList = loadActiveRingingAlarms(context)
      .filterNot { it.slotKey == resolvedKey || it.leadId == schedule.leadId }
      .toMutableList()
    ringingList.add(0, ringingItem)
    saveActiveRingingAlarms(context, ringingList)

    postAlarmNotification(context, schedule, offsetMinutes, resolvedKey)
    startAlarmSoundAndVibration(context)
  }

  /**
   * Foreground poll catch-up (every 15 seconds while app is open) so alarms fire even if
   * Android Doze delayed an inexact alarm, while preserving strict slotKey deduplication.
   */
  fun checkDueAlarmsInForeground(
    context: Context,
    nowMillis: Long = System.currentTimeMillis(),
  ): List<ActiveRingingLeadAlarm> {
    val localDeviceId = getOrCreateDeviceId(context)
    val schedules = loadAllSchedules(context)
    val deliveredSet = loadDeliveredSlotKeys(context)

    schedules.forEach { schedule ->
      if (!schedule.active || !schedule.createdViaNewLeadForm || schedule.originDeviceId != localDeviceId) {
        return@forEach
      }
      schedule.slots.forEach { slot ->
        if (!slot.delivered && slot.slotKey !in deliveredSet) {
          if (nowMillis >= slot.triggerAtMillis && (nowMillis - slot.triggerAtMillis) <= CATCHUP_GRACE_MILLIS) {
            onAlarmSlotTriggered(context, schedule.leadId, slot.offsetMinutes, slot.slotKey, nowMillis)
          }
        }
      }
    }

    return loadActiveRingingAlarms(context)
  }

  /**
   * Stops the currently ringing alarm notification & sound for a specific slot/lead,
   * while keeping any remaining future reminder slots armed.
   */
  fun stopRingingAlarm(context: Context, leadId: String, offsetMinutes: Int = -1) {
    val nm = NotificationManagerCompat.from(context)
    if (offsetMinutes >= 0) {
      nm.cancel(notificationIdFor(leadId, offsetMinutes))
    } else {
      ALARM_OFFSETS_MINUTES.forEach { nm.cancel(notificationIdFor(leadId, it)) }
    }
    val remaining = loadActiveRingingAlarms(context).filterNot { it.leadId == leadId }
    saveActiveRingingAlarms(context, remaining)
    if (remaining.isEmpty()) {
      stopAlarmSoundAndVibration(context)
    }
  }

  /**
   * Restores all future scheduled alarms after device reboot or app update.
   */
  fun rescheduleAllPendingAlarmsAfterBoot(context: Context, nowMillis: Long = System.currentTimeMillis()) {
    ensureAlarmNotificationChannel(context)
    val localDeviceId = getOrCreateDeviceId(context)
    val deliveredSet = loadDeliveredSlotKeys(context)
    loadAllSchedules(context).forEach { schedule ->
      if (!schedule.active || !schedule.createdViaNewLeadForm || schedule.originDeviceId != localDeviceId) {
        return@forEach
      }
      schedule.slots.forEach { slot ->
        if (!slot.delivered && slot.slotKey !in deliveredSet && slot.triggerAtMillis > nowMillis) {
          scheduleExactSystemAlarm(context, schedule.leadId, slot.offsetMinutes, slot.slotKey, slot.triggerAtMillis)
        }
      }
    }
  }

  fun getScheduleForLead(context: Context, leadId: String): LeadAlarmSchedule? {
    if (leadId.isBlank()) return null
    return loadAllSchedules(context).firstOrNull { it.leadId == leadId }
  }

  fun getPendingSlotsCount(schedule: LeadAlarmSchedule?, nowMillis: Long = System.currentTimeMillis()): Int {
    if (schedule == null || !schedule.active || !schedule.createdViaNewLeadForm) return 0
    return schedule.slots.count { !it.delivered && it.triggerAtMillis >= (nowMillis - 60_000L) }
  }

  fun startAlarmSoundAndVibration(context: Context) {
    runCatching {
      stopAlarmSoundAndVibration(context)
      val alarmUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
        ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)
        ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
      val ringtone = RingtoneManager.getRingtone(context.applicationContext, alarmUri)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
        ringtone?.isLooping = true
      }
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
        ringtone?.audioAttributes = AudioAttributes.Builder()
          .setUsage(AudioAttributes.USAGE_ALARM)
          .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
          .build()
      }
      ringtone?.play()
      activeRingtone = ringtone
    }
    runCatching {
      val pattern = longArrayOf(0L, 500L, 250L, 500L, 250L, 700L)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        val vm = context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
        vm?.defaultVibrator?.vibrate(VibrationEffect.createWaveform(pattern, -1))
      } else {
        @Suppress("DEPRECATION")
        val v = context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
          v?.vibrate(VibrationEffect.createWaveform(pattern, -1))
        } else {
          @Suppress("DEPRECATION")
          v?.vibrate(pattern, -1)
        }
      }
    }
  }

  fun stopAlarmSoundAndVibration(context: Context) {
    runCatching {
      activeRingtone?.stop()
      activeRingtone = null
    }
    runCatching {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        val vm = context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
        vm?.defaultVibrator?.cancel()
      } else {
        @Suppress("DEPRECATION")
        val v = context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
        v?.cancel()
      }
    }
  }

  private fun notificationIdFor(leadId: String, offsetMinutes: Int): Int {
    val base = abs(leadId.hashCode()) % 8000
    val offsetIdx = ALARM_OFFSETS_MINUTES.indexOf(offsetMinutes).coerceAtLeast(0)
    return 50000 + (base * 6) + offsetIdx
  }

  private fun alarmPendingIntent(
    context: Context,
    leadId: String,
    offsetMinutes: Int,
    slotKey: String = "",
  ): PendingIntent {
    val intent = Intent(context, LeadAlarmReceiver::class.java).apply {
      action = ACTION_LEAD_ALARM_TRIGGER
      putExtra(EXTRA_LEAD_ID, leadId)
      putExtra(EXTRA_OFFSET_MINUTES, offsetMinutes)
      putExtra(EXTRA_SLOT_KEY, slotKey)
    }
    return PendingIntent.getBroadcast(
      context,
      notificationIdFor(leadId, offsetMinutes),
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
  }

  private fun scheduleExactSystemAlarm(
    context: Context,
    leadId: String,
    offsetMinutes: Int,
    slotKey: String,
    triggerAtMillis: Long,
  ) {
    val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
    val pi = alarmPendingIntent(context, leadId, offsetMinutes, slotKey)
    alarmManager.cancel(pi)

    val canUseExact = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      runCatching { alarmManager.canScheduleExactAlarms() }.getOrDefault(false)
    } else {
      true
    }

    runCatching {
      if (canUseExact && Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
        val showIntent = Intent(context, MainActivity::class.java).apply {
          flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val showPi = PendingIntent.getActivity(
          context,
          notificationIdFor(leadId, offsetMinutes) + 100000,
          showIntent,
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        alarmManager.setAlarmClock(AlarmManager.AlarmClockInfo(triggerAtMillis, showPi), pi)
      } else if (canUseExact && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
        alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi)
      } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
        alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi)
      } else {
        alarmManager.set(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi)
      }
    }.onFailure {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
        alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi)
      }
    }
  }

  private fun cancelSystemAlarmsForLead(context: Context, leadId: String) {
    val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
    ALARM_OFFSETS_MINUTES.forEach { offset ->
      alarmManager.cancel(alarmPendingIntent(context, leadId, offset))
    }
  }

  private fun postAlarmNotification(
    context: Context,
    schedule: LeadAlarmSchedule,
    offsetMinutes: Int,
    slotKey: String,
  ) {
    ensureAlarmNotificationChannel(context)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      val granted = ContextCompat.checkSelfPermission(
        context,
        Manifest.permission.POST_NOTIFICATIONS
      ) == PackageManager.PERMISSION_GRANTED
      if (!granted) return
    }

    val notifId = notificationIdFor(schedule.leadId, offsetMinutes)
    val openIntent = Intent(context, MainActivity::class.java).apply {
      flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
      putExtra(EXTRA_LEAD_ID, schedule.leadId)
    }
    val openPi = PendingIntent.getActivity(
      context,
      notifId + 150000,
      openIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    val stopIntent = Intent(context, LeadAlarmReceiver::class.java).apply {
      action = ACTION_LEAD_ALARM_STOP
      putExtra(EXTRA_LEAD_ID, schedule.leadId)
      putExtra(EXTRA_OFFSET_MINUTES, offsetMinutes)
      putExtra(EXTRA_SLOT_KEY, slotKey)
    }
    val stopPi = PendingIntent.getBroadcast(
      context,
      notifId + 200000,
      stopIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    val cancelAllIntent = Intent(context, LeadAlarmReceiver::class.java).apply {
      action = ACTION_LEAD_ALARM_CANCEL_ALL
      putExtra(EXTRA_LEAD_ID, schedule.leadId)
    }
    val cancelAllPi = PendingIntent.getBroadcast(
      context,
      notifId + 250000,
      cancelAllIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    val badgeText = offsetBadgeText(offsetMinutes)
    val detailLine = offsetLabel(offsetMinutes)
    val routeLine = listOf(schedule.pickupLocation, schedule.dropLocation)
      .filter { it.isNotBlank() }
      .joinToString(" → ")
    val body = buildString {
      append("${schedule.clientName} (${schedule.clientPhone.ifBlank { "No phone" }})")
      append("\nBooking Time: ${schedule.travelDateTime} • $detailLine")
      if (routeLine.isNotBlank()) {
        append("\nRoute: $routeLine (${schedule.tripType})")
      }
    }

    val alarmUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
      ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)

    val notification = NotificationCompat.Builder(context, ALARM_CHANNEL_ID)
      .setSmallIcon(R.mipmap.ic_launcher)
      .setContentTitle("${context.getString(R.string.lead_alarm_title)} • $badgeText")
      .setContentText("${schedule.clientName} • ${schedule.travelDateTime}")
      .setStyle(NotificationCompat.BigTextStyle().bigText(body))
      .setPriority(NotificationCompat.PRIORITY_MAX)
      .setCategory(NotificationCompat.CATEGORY_ALARM)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setSound(alarmUri)
      .setVibrate(longArrayOf(0L, 600L, 250L, 600L, 250L, 800L))
      .setDefaults(NotificationCompat.DEFAULT_LIGHTS)
      .setContentIntent(openPi)
      .addAction(0, context.getString(R.string.stop_alarm_button), stopPi)
      .addAction(0, context.getString(R.string.cancel_lead_alarms_button), cancelAllPi)
      .setAutoCancel(false)
      .setOngoing(true)
      .build().apply {
        flags = flags or Notification.FLAG_INSISTENT
      }

    runCatching {
      // Deterministic tag (slotKey) avoids duplicate OS notifications for the same slot
      NotificationManagerCompat.from(context).notify(slotKey, notifId, notification)
    }
  }

  // --- Persistence Helpers ---

  fun loadAllSchedules(context: Context): List<LeadAlarmSchedule> {
    val raw = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      .getString(KEY_SCHEDULES_JSON, null) ?: return emptyList()
    return runCatching {
      val arr = JSONArray(raw)
      buildList {
        for (i in 0 until arr.length()) {
          val obj = arr.getJSONObject(i)
          val slotsArr = obj.optJSONArray("slots") ?: JSONArray()
          val slots = buildList {
            for (j in 0 until slotsArr.length()) {
              val sObj = slotsArr.getJSONObject(j)
              add(
                LeadAlarmSlot(
                  offsetMinutes = sObj.optInt("offsetMinutes", 0),
                  triggerAtMillis = sObj.optLong("triggerAtMillis", 0L),
                  slotKey = sObj.optString("slotKey", ""),
                  delivered = sObj.optBoolean("delivered", false)
                )
              )
            }
          }
          add(
            LeadAlarmSchedule(
              leadId = obj.optString("leadId"),
              clientName = obj.optString("clientName"),
              clientPhone = obj.optString("clientPhone"),
              pickupLocation = obj.optString("pickupLocation"),
              dropLocation = obj.optString("dropLocation"),
              tripType = obj.optString("tripType", "One-Way Cab"),
              travelDateTime = obj.optString("travelDateTime"),
              bookingEpochMillis = obj.optLong("bookingEpochMillis", 0L),
              originDeviceId = obj.optString("originDeviceId"),
              createdViaNewLeadForm = obj.optBoolean("createdViaNewLeadForm", false),
              active = obj.optBoolean("active", false),
              cancelledReason = obj.optString("cancelledReason", ""),
              slots = slots
            )
          )
        }
      }
    }.getOrDefault(emptyList())
  }

  private fun saveAllSchedules(context: Context, schedules: List<LeadAlarmSchedule>) {
    val arr = JSONArray()
    schedules.forEach { s ->
      val slotsArr = JSONArray()
      s.slots.forEach { slot ->
        slotsArr.put(
          JSONObject().apply {
            put("offsetMinutes", slot.offsetMinutes)
            put("triggerAtMillis", slot.triggerAtMillis)
            put("slotKey", slot.slotKey)
            put("delivered", slot.delivered)
          }
        )
      }
      arr.put(
        JSONObject().apply {
          put("leadId", s.leadId)
          put("clientName", s.clientName)
          put("clientPhone", s.clientPhone)
          put("pickupLocation", s.pickupLocation)
          put("dropLocation", s.dropLocation)
          put("tripType", s.tripType)
          put("travelDateTime", s.travelDateTime)
          put("bookingEpochMillis", s.bookingEpochMillis)
          put("originDeviceId", s.originDeviceId)
          put("createdViaNewLeadForm", s.createdViaNewLeadForm)
          put("active", s.active)
          put("cancelledReason", s.cancelledReason)
          put("slots", slotsArr)
        }
      )
    }
    context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      .edit()
      .putString(KEY_SCHEDULES_JSON, arr.toString())
      .apply()
  }

  private fun loadDeliveredSlotKeys(context: Context): Set<String> {
    val raw = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      .getString(KEY_DELIVERED_KEYS_JSON, null) ?: return emptySet()
    return runCatching {
      val arr = JSONArray(raw)
      buildSet {
        for (i in 0 until arr.length()) {
          val k = arr.optString(i)
          if (k.isNotBlank()) add(k)
        }
      }
    }.getOrDefault(emptySet())
  }

  private fun saveDeliveredSlotKeys(context: Context, keys: Set<String>) {
    val trimmed = keys.toList().takeLast(500)
    val arr = JSONArray()
    trimmed.forEach { arr.put(it) }
    context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      .edit()
      .putString(KEY_DELIVERED_KEYS_JSON, arr.toString())
      .apply()
  }

  fun loadActiveRingingAlarms(context: Context): List<ActiveRingingLeadAlarm> {
    val raw = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      .getString(KEY_RINGING_JSON, null) ?: return emptyList()
    return runCatching {
      val arr = JSONArray(raw)
      buildList {
        for (i in 0 until arr.length()) {
          val obj = arr.getJSONObject(i)
          add(
            ActiveRingingLeadAlarm(
              leadId = obj.optString("leadId"),
              slotKey = obj.optString("slotKey"),
              offsetMinutes = obj.optInt("offsetMinutes", 0),
              clientName = obj.optString("clientName"),
              clientPhone = obj.optString("clientPhone"),
              pickupLocation = obj.optString("pickupLocation"),
              dropLocation = obj.optString("dropLocation"),
              tripType = obj.optString("tripType", "One-Way Cab"),
              travelDateTime = obj.optString("travelDateTime"),
              bookingEpochMillis = obj.optLong("bookingEpochMillis", 0L),
              triggeredAtMillis = obj.optLong("triggeredAtMillis", 0L)
            )
          )
        }
      }
    }.getOrDefault(emptyList())
  }

  private fun saveActiveRingingAlarms(context: Context, items: List<ActiveRingingLeadAlarm>) {
    val arr = JSONArray()
    items.forEach { item ->
      arr.put(
        JSONObject().apply {
          put("leadId", item.leadId)
          put("slotKey", item.slotKey)
          put("offsetMinutes", item.offsetMinutes)
          put("clientName", item.clientName)
          put("clientPhone", item.clientPhone)
          put("pickupLocation", item.pickupLocation)
          put("dropLocation", item.dropLocation)
          put("tripType", item.tripType)
          put("travelDateTime", item.travelDateTime)
          put("bookingEpochMillis", item.bookingEpochMillis)
          put("triggeredAtMillis", item.triggeredAtMillis)
        }
      )
    }
    context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      .edit()
      .putString(KEY_RINGING_JSON, arr.toString())
      .apply()
  }
}
