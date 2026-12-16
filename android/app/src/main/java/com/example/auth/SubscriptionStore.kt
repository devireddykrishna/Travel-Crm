package com.example.auth

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import java.io.File
import java.io.FileOutputStream
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.math.max

data class SubscriptionPlan(
  val id: String,
  val name: String,
  val priceInr: Int,
  val durationDays: Int,
  val billingCycleLabel: String,
  val badge: String?,
  val tagline: String,
  val features: List<String>,
)

data class SubscriptionStatus(
  val planId: String,
  val planName: String,
  val priceInr: Int,
  val isTrial: Boolean,
  val couponCode: String,
  val activatedAtMillis: Long,
  val expiresAtMillis: Long,
) {
  fun isActive(nowMillis: Long = System.currentTimeMillis()): Boolean {
    return expiresAtMillis > nowMillis
  }
}

data class CompanyRegistration(
  // 1. Travel Agency Details
  val companyName: String,
  val businessType: String = "Tours & Travels",
  val fleetSize: String = "",
  val website: String = "",
  // 2. Owner Details
  val ownerName: String,
  val ownerDesignation: String = "Proprietor",
  val ownerPhone: String = "",
  // 3. Office Address
  val companyAddress: String,
  val city: String = "",
  val state: String = "",
  val pincode: String = "",
  val cityState: String = "",
  // 4. Contact Details
  val mobileNumber: String,
  val alternatePhone: String = "",
  val businessEmail: String,
  val whatsappNumber: String = "",
  // 5. GST Details
  val gstin: String = "",
  val panNumber: String = "",
  val defaultGstPercent: Int = 5,
  // 6. Invoice Prefix
  val invoicePrefix: String = "INV",
  // 7. Company Logo
  val companyLogoPath: String = "",
  // Subscription checkout metadata
  val paymentMethod: String = "UPI",
  val selectedPlanId: String = "MONTHLY_99",
  val registeredAtMillis: Long = 0L,
) {
  fun formattedCityState(): String {
    val parts = listOf(city.trim(), state.trim()).filter { it.isNotBlank() }
    return if (parts.isNotEmpty()) parts.joinToString(", ") else cityState.trim()
  }

  fun formattedFullAddress(): String {
    val base = listOf(
      companyAddress.trim(),
      formattedCityState(),
      pincode.trim().takeIf { it.isNotBlank() }?.let { "PIN $it" }.orEmpty()
    ).filter { it.isNotBlank() }
    return base.joinToString(", ")
  }
}

object SubscriptionStore {
  private const val PREFS_NAME = "fleet_crm_subscriptions"
  const val TRIAL_COUPON_CODE = "Demo1day"
  private const val ONE_DAY_MILLIS = 24L * 60L * 60L * 1000L
  private const val DAY_MILLIS = 24L * 60L * 60L * 1000L

  val PLANS: List<SubscriptionPlan> = listOf(
    SubscriptionPlan(
      id = "MONTHLY_99",
      name = "Monthly Plan",
      priceInr = 99,
      durationDays = 30,
      billingCycleLabel = "/ month (30 days)",
      badge = null,
      tagline = "Flexible monthly access for growing travel agencies.",
      features = listOf(
        "Unlimited Bookings, Leads & Tax Invoices",
        "Fleet Maintenance, Drivers & Trip Expenses",
        "Payments Ledger, GST Reports & PDF Exports"
      )
    ),
    SubscriptionPlan(
      id = "SIX_MONTHS_599",
      name = "6 Months Plan",
      priceInr = 599,
      durationDays = 180,
      billingCycleLabel = "/ 6 months (180 days)",
      badge = "POPULAR",
      tagline = "Uninterrupted half-yearly SaaS fleet operations.",
      features = listOf(
        "All Monthly Plan SaaS Modules Included",
        "Complete Customer Accounts & Payment Tracking",
        "GST Filing Statements & Unlimited Downloads"
      )
    ),
    SubscriptionPlan(
      id = "YEARLY_999",
      name = "1 Year Plan",
      priceInr = 999,
      durationDays = 365,
      billingCycleLabel = "/ year (365 days)",
      badge = "BEST VALUE",
      tagline = "Maximum savings for full-year fleet & travel CRM.",
      features = listOf(
        "Full-Year Access to All FleetCRM SaaS Tools",
        "Save ₹189 compared to Monthly billing",
        "Unlimited Invoices, GST Slabs, Profit & Loss Reports"
      )
    )
  )

  private fun key(userId: String, field: String): String = "sub_${userId}_$field"

  fun getStatus(context: Context, userId: String): SubscriptionStatus? {
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    val planId = prefs.getString(key(userId, "plan_id"), null) ?: return null
    val planName = prefs.getString(key(userId, "plan_name"), "") ?: ""
    val priceInr = prefs.getInt(key(userId, "price_inr"), 0)
    val isTrial = prefs.getBoolean(key(userId, "is_trial"), false)
    val couponCode = prefs.getString(key(userId, "coupon_code"), "") ?: ""
    val activatedAt = prefs.getLong(key(userId, "activated_at"), 0L)
    val expiresAt = prefs.getLong(key(userId, "expires_at"), 0L)
    if (expiresAt <= 0L) return null
    return SubscriptionStatus(
      planId = planId,
      planName = planName,
      priceInr = priceInr,
      isTrial = isTrial,
      couponCode = couponCode,
      activatedAtMillis = activatedAt,
      expiresAtMillis = expiresAt
    )
  }

  fun hasActiveAccess(context: Context, userId: String): Boolean {
    return getStatus(context, userId)?.isActive() == true
  }

  /**
   * Validates coupon code `Demo1day` (case-insensitive) and grants 24-hour SaaS free trial access.
   * Returns Pair(newStatus, errorMessage).
   */
  fun redeemTrialCoupon(
    context: Context,
    userId: String,
    rawCode: String,
  ): Pair<SubscriptionStatus?, String?> {
    val cleaned = rawCode.trim()
    if (cleaned.isEmpty()) {
      return null to "Please enter coupon code Demo1day to activate your 1-day free trial."
    }
    if (!cleaned.equals(TRIAL_COUPON_CODE, ignoreCase = true)) {
      return null to "Invalid coupon code. Enter Demo1day to start your 1-day free trial."
    }
    val now = System.currentTimeMillis()
    val status = SubscriptionStatus(
      planId = "TRIAL_1_DAY",
      planName = "1-Day Free Trial (Demo1day)",
      priceInr = 0,
      isTrial = true,
      couponCode = TRIAL_COUPON_CODE,
      activatedAtMillis = now,
      expiresAtMillis = now + ONE_DAY_MILLIS
    )
    saveStatus(context, userId, status)
    return status to null
  }

  fun activatePlan(
    context: Context,
    userId: String,
    planId: String,
  ): SubscriptionStatus? {
    val plan = PLANS.firstOrNull { it.id == planId } ?: return null
    val now = System.currentTimeMillis()
    val status = SubscriptionStatus(
      planId = plan.id,
      planName = plan.name,
      priceInr = plan.priceInr,
      isTrial = false,
      couponCode = "",
      activatedAtMillis = now,
      expiresAtMillis = now + plan.durationDays.toLong() * DAY_MILLIS
    )
    saveStatus(context, userId, status)
    return status
  }

  fun saveStatusFromCloud(context: Context, userId: String, status: SubscriptionStatus) {
    val existing = getStatus(context, userId)
    if (existing == null || status.expiresAtMillis >= existing.expiresAtMillis) {
      saveStatus(context, userId, status)
    }
  }

  private fun saveStatus(context: Context, userId: String, status: SubscriptionStatus) {
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    prefs.edit()
      .putString(key(userId, "plan_id"), status.planId)
      .putString(key(userId, "plan_name"), status.planName)
      .putInt(key(userId, "price_inr"), status.priceInr)
      .putBoolean(key(userId, "is_trial"), status.isTrial)
      .putString(key(userId, "coupon_code"), status.couponCode)
      .putLong(key(userId, "activated_at"), status.activatedAtMillis)
      .putLong(key(userId, "expires_at"), status.expiresAtMillis)
      .apply()
  }

  fun getCompanyRegistration(context: Context, userId: String): CompanyRegistration? {
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    val companyName = prefs.getString(key(userId, "company_name"), null)?.trim()
    if (companyName.isNullOrBlank()) return null

    val legacyCityState = prefs.getString(key(userId, "city_state"), "")?.trim().orEmpty()
    val savedCity = prefs.getString(key(userId, "city"), "")?.trim().orEmpty()
    val savedState = prefs.getString(key(userId, "state"), "")?.trim().orEmpty()
    val parsedCity = savedCity.ifBlank { legacyCityState.substringBefore(",", "").trim() }
    val parsedState = savedState.ifBlank {
      if (legacyCityState.contains(",")) legacyCityState.substringAfter(",").trim() else ""
    }

    val rawLogoPath = prefs.getString(key(userId, "company_logo_path"), "")?.trim().orEmpty()
    val validLogoPath = if (rawLogoPath.isNotBlank() && File(rawLogoPath).exists()) rawLogoPath else ""

    return CompanyRegistration(
      companyName = companyName,
      businessType = prefs.getString(key(userId, "business_type"), "Tours & Travels")?.trim().orEmpty().ifBlank { "Tours & Travels" },
      fleetSize = prefs.getString(key(userId, "fleet_size"), "")?.trim().orEmpty(),
      website = prefs.getString(key(userId, "website"), "")?.trim().orEmpty(),
      ownerName = prefs.getString(key(userId, "owner_name"), "")?.trim().orEmpty(),
      ownerDesignation = prefs.getString(key(userId, "owner_designation"), "Proprietor")?.trim().orEmpty().ifBlank { "Proprietor" },
      ownerPhone = prefs.getString(key(userId, "owner_phone"), "")?.trim().orEmpty(),
      companyAddress = prefs.getString(key(userId, "company_address"), "")?.trim().orEmpty(),
      city = parsedCity,
      state = parsedState,
      pincode = prefs.getString(key(userId, "pincode"), "")?.trim().orEmpty(),
      cityState = legacyCityState.ifBlank { listOf(parsedCity, parsedState).filter { it.isNotBlank() }.joinToString(", ") },
      mobileNumber = prefs.getString(key(userId, "mobile_number"), "")?.trim().orEmpty(),
      alternatePhone = prefs.getString(key(userId, "alternate_phone"), "")?.trim().orEmpty(),
      businessEmail = prefs.getString(key(userId, "business_email"), "")?.trim().orEmpty(),
      whatsappNumber = prefs.getString(key(userId, "whatsapp_number"), "")?.trim().orEmpty(),
      gstin = prefs.getString(key(userId, "gstin"), "")?.trim().orEmpty(),
      panNumber = prefs.getString(key(userId, "pan_number"), "")?.trim().orEmpty(),
      defaultGstPercent = prefs.getInt(key(userId, "default_gst_percent"), 5),
      invoicePrefix = prefs.getString(key(userId, "invoice_prefix"), "INV")?.trim().orEmpty().ifBlank { "INV" },
      companyLogoPath = validLogoPath,
      paymentMethod = prefs.getString(key(userId, "payment_method"), "UPI")?.trim().orEmpty().ifBlank { "UPI" },
      selectedPlanId = prefs.getString(key(userId, "selected_plan_id"), "MONTHLY_99")?.trim().orEmpty().ifBlank { "MONTHLY_99" },
      registeredAtMillis = prefs.getLong(key(userId, "company_registered_at"), 0L)
    )
  }

  fun saveCompanyRegistration(
    context: Context,
    userId: String,
    registration: CompanyRegistration,
  ) {
    val cleanCity = registration.city.trim()
    val cleanState = registration.state.trim()
    val combinedCityState = listOf(cleanCity, cleanState).filter { it.isNotBlank() }
      .joinToString(", ")
      .ifBlank { registration.cityState.trim() }
    val cleanPrefix = registration.invoicePrefix.trim().uppercase(Locale.ROOT)
      .filter { it.isLetterOrDigit() || it == '-' }
      .take(10)
      .ifBlank { "INV" }

    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    prefs.edit()
      .putString(key(userId, "company_name"), registration.companyName.trim())
      .putString(key(userId, "business_type"), registration.businessType.trim().ifBlank { "Tours & Travels" })
      .putString(key(userId, "fleet_size"), registration.fleetSize.trim())
      .putString(key(userId, "website"), registration.website.trim())
      .putString(key(userId, "owner_name"), registration.ownerName.trim())
      .putString(key(userId, "owner_designation"), registration.ownerDesignation.trim().ifBlank { "Proprietor" })
      .putString(key(userId, "owner_phone"), registration.ownerPhone.trim())
      .putString(key(userId, "company_address"), registration.companyAddress.trim())
      .putString(key(userId, "city"), cleanCity)
      .putString(key(userId, "state"), cleanState)
      .putString(key(userId, "pincode"), registration.pincode.trim())
      .putString(key(userId, "city_state"), combinedCityState)
      .putString(key(userId, "mobile_number"), registration.mobileNumber.trim())
      .putString(key(userId, "alternate_phone"), registration.alternatePhone.trim())
      .putString(key(userId, "business_email"), registration.businessEmail.trim())
      .putString(key(userId, "whatsapp_number"), registration.whatsappNumber.trim())
      .putString(key(userId, "gstin"), registration.gstin.trim().uppercase(Locale.ROOT))
      .putString(key(userId, "pan_number"), registration.panNumber.trim().uppercase(Locale.ROOT))
      .putInt(key(userId, "default_gst_percent"), registration.defaultGstPercent.coerceIn(0, 28))
      .putString(key(userId, "invoice_prefix"), cleanPrefix)
      .putString(key(userId, "company_logo_path"), registration.companyLogoPath.trim())
      .putString(key(userId, "payment_method"), registration.paymentMethod.trim())
      .putString(key(userId, "selected_plan_id"), registration.selectedPlanId.trim())
      .putLong(key(userId, "company_registered_at"), registration.registeredAtMillis)
      .apply()
  }

  /**
   * Copies and resizes a user-selected company logo image (from Android Photo Picker) into app-private storage.
   * Requires zero runtime storage permissions.
   */
  fun saveCompanyLogoFromUri(context: Context, userId: String, sourceUri: Uri): String? {
    return runCatching {
      val bytes = context.contentResolver.openInputStream(sourceUri)?.use { it.readBytes() } ?: return null
      val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
      BitmapFactory.decodeByteArray(bytes, 0, bytes.size, bounds)
      val maxDim = 320
      val sample = max(1, max(bounds.outWidth / maxDim, bounds.outHeight / maxDim))
      val decodeOpts = BitmapFactory.Options().apply { inSampleSize = sample }
      val decoded = BitmapFactory.decodeByteArray(bytes, 0, bytes.size, decodeOpts) ?: return null

      val scale = maxDim.toFloat() / max(decoded.width, decoded.height).coerceAtLeast(1).toFloat()
      val finalBitmap = if (scale < 1f) {
        Bitmap.createScaledBitmap(
          decoded,
          (decoded.width * scale).toInt().coerceAtLeast(1),
          (decoded.height * scale).toInt().coerceAtLeast(1),
          true
        )
      } else {
        decoded
      }

      val safeHash = userId.hashCode().toUInt().toString(16)
      val outFile = File(context.filesDir, "company_logo_${safeHash}_${System.currentTimeMillis()}.png")
      FileOutputStream(outFile).use { fos ->
        finalBitmap.compress(Bitmap.CompressFormat.PNG, 92, fos)
      }
      if (finalBitmap !== decoded) decoded.recycle()
      finalBitmap.recycle()
      outFile.absolutePath
    }.getOrNull()
  }

  fun formatRemaining(expiresAtMillis: Long, nowMillis: Long = System.currentTimeMillis()): String {
    val diff = expiresAtMillis - nowMillis
    if (diff <= 0L) return "Expired"
    val totalMinutes = diff / (60L * 1000L)
    val days = totalMinutes / (24L * 60L)
    val hours = (totalMinutes % (24L * 60L)) / 60L
    val mins = totalMinutes % 60L
    return when {
      days >= 1L -> "${days}d ${hours}h remaining"
      hours >= 1L -> "${hours}h ${mins}m remaining"
      else -> "${mins.coerceAtLeast(1L)}m remaining"
    }
  }

  fun formatExpiryDate(expiresAtMillis: Long): String {
    val fmt = SimpleDateFormat("dd-MM-yyyy, hh:mm a", Locale.getDefault())
    return fmt.format(Date(expiresAtMillis))
  }
}
