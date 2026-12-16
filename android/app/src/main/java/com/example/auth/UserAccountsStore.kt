package com.example.auth

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

data class TeamUserAccount(
  val id: String,
  val fullName: String,
  val email: String,
  val phone: String = "",
  val role: String = "Booking Operator",
  val status: String = "Active",
  val createdAtMillis: Long = System.currentTimeMillis(),
  val mustChangePassword: Boolean = false,
)

data class SavedAgencySettings(
  val agencyName: String = "",
  val agencyGstin: String = "",
  val defaultGstPercent: Int = 0,
)

object UserAccountsStore {
  private const val PREFS_NAME = "fleet_crm_user_accounts_prefs"

  val AVAILABLE_ROLES: List<Pair<String, String>> = listOf(
    "Admin" to "Full Access: Dashboard, Bookings, Invoices, GST, Fleet & Settings",
    "Manager" to "Operations Access: Bookings, Leads, Drivers, Vehicles & Reports",
    "Booking Operator" to "Booking Desk: New Bookings, Leads, Customers & Invoices",
    "Accountant" to "Finance Access: Invoices, GST Tax, Payments, Expenses & Reports",
    "Viewer" to "Read-Only Access: Dashboard Overview & Reports"
  )

  fun rolePermissionSummary(role: String): String {
    return AVAILABLE_ROLES.firstOrNull { it.first.equals(role, ignoreCase = true) }?.second
      ?: "Standard CRM Team Member Access"
  }

  private fun usersKey(userId: String): String = "team_users_${userId.ifBlank { "default" }}"
  private fun settingsKey(userId: String, field: String): String =
    "agency_settings_${userId.ifBlank { "default" }}_$field"

  fun getTeamUsers(context: Context, userId: String): List<TeamUserAccount> {
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    val raw = prefs.getString(usersKey(userId), null) ?: return emptyList()
    return runCatching {
      val arr = JSONArray(raw)
      buildList {
        for (i in 0 until arr.length()) {
          val obj = arr.optJSONObject(i) ?: continue
          val id = obj.optString("id", "").trim()
          val name = obj.optString("fullName", "").trim()
          val email = obj.optString("email", "").trim()
          if (id.isNotEmpty() && name.isNotEmpty()) {
            add(
              TeamUserAccount(
                id = id,
                fullName = name,
                email = email,
                phone = obj.optString("phone", "").trim(),
                role = obj.optString("role", "Booking Operator").ifBlank { "Booking Operator" },
                status = obj.optString("status", "Active").ifBlank { "Active" },
                createdAtMillis = obj.optLong("createdAtMillis", System.currentTimeMillis()),
                mustChangePassword = obj.optBoolean("mustChangePassword", false)
              )
            )
          }
        }
      }
    }.getOrDefault(emptyList())
  }

  fun saveTeamUsers(context: Context, userId: String, users: List<TeamUserAccount>) {
    val arr = JSONArray()
    users.forEach { u ->
      arr.put(
        JSONObject().apply {
          put("id", u.id)
          put("fullName", u.fullName)
          put("email", u.email)
          put("phone", u.phone)
          put("role", u.role)
          put("status", u.status)
          put("createdAtMillis", u.createdAtMillis)
          put("mustChangePassword", u.mustChangePassword)
        }
      )
    }
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    prefs.edit().putString(usersKey(userId), arr.toString()).apply()
  }

  fun getSavedAgencySettings(context: Context, userId: String): SavedAgencySettings {
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    return SavedAgencySettings(
      agencyName = prefs.getString(settingsKey(userId, "name"), "")?.trim().orEmpty(),
      agencyGstin = prefs.getString(settingsKey(userId, "gstin"), "")?.trim().orEmpty(),
      defaultGstPercent = prefs.getInt(settingsKey(userId, "gst_percent"), 0).coerceIn(0, 18)
    )
  }

  fun saveAgencySettings(
    context: Context,
    userId: String,
    agencyName: String,
    agencyGstin: String,
    defaultGstPercent: Int,
  ) {
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    prefs.edit()
      .putString(settingsKey(userId, "name"), agencyName.trim())
      .putString(settingsKey(userId, "gstin"), agencyGstin.trim())
      .putInt(settingsKey(userId, "gst_percent"), defaultGstPercent.coerceIn(0, 18))
      .apply()
  }
}
