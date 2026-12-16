package com.example.data

import android.content.Context
import android.net.Uri
import android.util.Log
import com.example.auth.SubscriptionStatus
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone

/**
 * Background tenant-scoped sync client that links saved Android Travel CRM data
 * (company profile, active subscription/trial, bookings, module stats, and actual
 * database + file storage telemetry) to the Master Admin Dashboard API without
 * blocking offline or Firestore operations.
 */
object MasterAdminSyncClient {
  private const val TAG = "MasterAdminSync"
  private const val PREFS_NAME = "master_admin_sync_prefs"
  private const val KEY_API_BASE_URL = "api_base_url"

  // Firebase Hosting deployment URL (active once user runs `firebase deploy`)
  const val FIREBASE_HOSTING_API_BASE_URL =
    "https://gen-lang-client-0224613684.web.app"

  // Live preview Master Admin API base URL (can also be overridden for custom Laravel deployments)
  const val DEFAULT_API_BASE_URL =
    "https://ais-dev-l66tvqdvfhd4hbcwy4g3fc-937331295206.asia-east1.run.app"

  fun getApiBaseUrl(context: Context): String {
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    val custom = prefs.getString(KEY_API_BASE_URL, null)?.trim().orEmpty()
    return custom.ifBlank { FIREBASE_HOSTING_API_BASE_URL }.trimEnd('/')
  }

  private fun getSyncCandidateBaseUrls(context: Context): List<String> {
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    val custom = prefs.getString(KEY_API_BASE_URL, null)?.trim().orEmpty().trimEnd('/')
    return listOf(custom, FIREBASE_HOSTING_API_BASE_URL, DEFAULT_API_BASE_URL)
      .filter { it.isNotBlank() }
      .distinct()
  }

  private fun measureUtf8Bytes(json: String): Long =
    json.toByteArray(Charsets.UTF_8).size.toLong()

  private fun bookingRecordToJson(b: Booking): JSONObject = JSONObject().apply {
    put("id", b.id)
    put("userId", b.userId)
    put("customerName", b.customerName)
    put("companyName", b.companyName)
    put("customerAddress", b.customerAddress)
    put("customerPhone", b.customerPhone)
    put("pickupLocation", b.pickupLocation)
    put("dropLocation", b.dropLocation)
    put("tripPackage", b.tripPackage)
    put("vehicleCategory", b.vehicleCategory)
    put("vehicleModel", b.vehicleModel)
    put("vehicleNumber", b.vehicleNumber)
    put("driverName", b.driverName)
    put("driverPhone", b.driverPhone)
    put("tripStatus", b.tripStatus)
    put("paymentStatus", b.paymentStatus)
    put("paymentChannel", b.paymentChannel)
    put("baseAmount", b.baseAmount)
    put("tollCharges", b.tollCharges)
    put("parkingCharges", b.parkingCharges)
    put("gstAmount", b.gstAmount)
    put("gstPercent", b.gstPercent)
    put("totalAmount", b.totalAmount)
    put("expenseAmount", b.expenseAmount)
    put("fuelExpense", b.fuelExpense)
    put("driverBata", b.driverBata)
    put("tollExpense", b.tollExpense)
    put("parkingExpense", b.parkingExpense)
    put("otherExpense", b.otherExpense)
    put("expenseNotes", b.expenseNotes)
    put("distanceKm", b.distanceKm)
    put("tripDate", b.tripDate)
    put("pickupTime", b.pickupTime)
    put("version", b.version)
    put("clientUpdatedAtMs", b.clientUpdatedAtMs)
  }

  private fun customerRecordToJson(c: Customer): JSONObject = JSONObject().apply {
    put("id", c.id)
    put("userId", c.userId)
    put("name", c.name)
    put("address", c.address)
    put("phone", c.phone)
    put("email", c.email)
    put("companyName", c.companyName)
    put("gstin", c.gstin)
    put("totalBookings", c.totalBookings)
    put("totalBilled", c.totalBilled)
    put("pendingBalance", c.pendingBalance)
    put("version", c.version)
    put("clientUpdatedAtMs", c.clientUpdatedAtMs)
  }

  private fun vehicleRecordToJson(v: Vehicle): JSONObject = JSONObject().apply {
    put("id", v.id)
    put("registrationNumber", v.registrationNumber)
    put("modelName", v.modelName)
    put("manufacturingYear", v.manufacturingYear)
    put("category", v.category)
    put("status", v.status)
    put("maintenanceCost", v.maintenanceCost)
    put("serviceDate", v.serviceDate)
    put("nextServiceDate", v.nextServiceDate)
    put("serviceKilometers", v.serviceKilometers)
    put("presentRunningKilometers", v.presentRunningKilometers)
    put("nextServiceKilometers", v.nextServiceKilometers)
    put("partsChanged", v.partsChanged)
    put("insuranceDetails", v.insuranceDetails)
    put("insuranceExpiryDate", v.insuranceExpiryDate)
    put("fitnessDetails", v.fitnessDetails)
    put("fitnessExpiryDate", v.fitnessExpiryDate)
    put("pollutionDetails", v.pollutionDetails)
    put("pollutionExpiryDate", v.pollutionExpiryDate)
    put("serviceNotes", v.serviceNotes)
  }

  private fun driverRecordToJson(d: Driver): JSONObject = JSONObject().apply {
    put("id", d.id)
    put("name", d.name)
    put("phone", d.phone)
    put("address", d.address)
    put("licenseNumber", d.licenseNumber)
    put("aadharNumber", d.aadharNumber)
    put("selfiePhotoUri", d.selfiePhotoUri)
    put("documentsUploaded", d.documentsUploaded)
    put("assignedVehicle", d.assignedVehicle)
    put("vehicleCategory", d.vehicleCategory)
    put("status", d.status)
    put("tripsCompleted", d.tripsCompleted)
    put("earningsTotal", d.earningsTotal)
  }

  private fun leadRecordToJson(l: Lead): JSONObject = JSONObject().apply {
    put("id", l.id)
    put("clientName", l.clientName)
    put("clientPhone", l.clientPhone)
    put("customerAddress", l.customerAddress)
    put("clientEmail", l.clientEmail)
    put("pickupLocation", l.pickupLocation)
    put("dropLocation", l.dropLocation)
    put("routeSummary", l.routeSummary)
    put("travelDateTime", l.travelDateTime)
    put("tripType", l.tripType)
    put("preferredCategory", l.preferredCategory)
    put("quotedAmount", l.quotedAmount)
    put("status", l.status)
    put("priority", l.priority)
    put("passengersCount", l.passengersCount)
    put("tripNotes", l.tripNotes)
    put("source", l.source)
    put("referrerName", l.referrerName)
    put("referrerPhone", l.referrerPhone)
    put("referrerOrganization", l.referrerOrganization)
    put("referralCommission", l.referralCommission)
    put("commissionStatus", l.commissionStatus)
    put("referenceNotes", l.referenceNotes)
  }

  private fun paymentRecordToJson(p: PaymentRecord): JSONObject = JSONObject().apply {
    put("id", p.id)
    put("paymentCategory", p.paymentCategory)
    put("paymentNotes", p.paymentNotes)
    put("amount", p.amount)
    put("paidTo", p.paidTo)
    put("recipientPhone", p.recipientPhone)
    put("paymentChannel", p.paymentChannel)
    put("paymentStatus", p.paymentStatus)
    put("paymentDate", p.paymentDate)
    put("referenceNumber", p.referenceNumber)
    put("bookingId", p.bookingId)
  }

  private fun resolveActualUriByteSize(context: Context, uriString: String): Long {
    val trimmed = uriString.trim()
    if (trimmed.isEmpty()) return 0L
    return runCatching {
      when {
        trimmed.startsWith("content://") -> {
          context.contentResolver.openAssetFileDescriptor(Uri.parse(trimmed), "r")?.use { afd ->
            if (afd.length >= 0L) afd.length else 0L
          } ?: 0L
        }
        trimmed.startsWith("file://") -> {
          val path = Uri.parse(trimmed).path.orEmpty()
          val f = File(path)
          if (f.exists() && f.isFile) f.length() else 0L
        }
        trimmed.startsWith("/") -> {
          val f = File(trimmed)
          if (f.exists() && f.isFile) f.length() else 0L
        }
        else -> 0L
      }
    }.getOrDefault(0L)
  }

  private fun toIsoUtc(millis: Long): String {
    val fmt = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US)
    fmt.timeZone = TimeZone.getTimeZone("UTC")
    return fmt.format(Date(if (millis > 0L) millis else System.currentTimeMillis()))
  }

  private fun collectActualStorageFiles(
    context: Context,
    bookings: List<Booking>,
    drivers: List<Driver>,
  ): JSONArray {
    val seenKeys = LinkedHashSet<String>()
    val filesArray = JSONArray()

    fun addFile(
      fileKey: String,
      bookingRef: String,
      fileName: String,
      category: String,
      mimeType: String,
      sizeBytes: Long,
      source: String,
      uploadedAtIso: String,
    ) {
      if (fileKey.isBlank() || sizeBytes <= 0L) return
      if (!seenKeys.add(fileKey)) return
      filesArray.put(
        JSONObject().apply {
          put("file_key", fileKey)
          put("booking_ref", bookingRef)
          put("file_name", fileName)
          put("file_category", category)
          put("mime_type", mimeType)
          put("size_bytes", sizeBytes)
          put("source", source)
          put("uploaded_at", uploadedAtIso)
        }
      )
    }

    // 1. Driver selfie / uploaded file URIs on device (actual byte size only, never estimated)
    drivers.forEachIndexed { idx, drv ->
      val selfieUri = drv.selfiePhotoUri.trim()
      if (selfieUri.isNotEmpty()) {
        val bytes = resolveActualUriByteSize(context, selfieUri)
        if (bytes > 0L) {
          val fileName = Uri.parse(selfieUri).lastPathSegment ?: "driver_selfie_${drv.id.ifBlank { idx }}.jpg"
          addFile(
            fileKey = "android-driver-selfie:${drv.id.ifBlank { idx }}",
            bookingRef = "",
            fileName = fileName,
            category = "other_file",
            mimeType = "image/jpeg",
            sizeBytes = bytes,
            source = "android_driver_selfie",
            uploadedAtIso = toIsoUtc(drv.clientUpdatedAtMs)
          )
        }
      }
    }

    // 2. Generated PDFs stored in app-owned cache/files directories (matched to booking ID if present)
    val bookingIds = bookings.map { it.id }.filter { it.isNotBlank() }
    val dirsToScan = listOfNotNull(
      context.cacheDir,
      context.filesDir,
      context.getExternalFilesDir(null)
    )
    for (dir in dirsToScan) {
      val pdfFiles = runCatching {
        dir.walkTopDown().maxDepth(3).filter { it.isFile && it.extension.equals("pdf", ignoreCase = true) && it.length() > 0L }.toList()
      }.getOrDefault(emptyList())
      for (pdf in pdfFiles) {
        val matchedBookingRef = bookingIds.firstOrNull { bid ->
          pdf.name.contains(bid, ignoreCase = true)
        }.orEmpty()
        addFile(
          fileKey = "android-pdf:${pdf.canonicalPath}",
          bookingRef = matchedBookingRef,
          fileName = pdf.name,
          category = "pdf",
          mimeType = "application/pdf",
          sizeBytes = pdf.length(),
          source = "android_crm_pdf",
          uploadedAtIso = toIsoUtc(pdf.lastModified())
        )
      }
    }

    return filesArray
  }

  suspend fun syncSnapshot(
    context: Context,
    userEmail: String,
    ownerName: String,
    companyName: String,
    agencyGstin: String,
    subscription: SubscriptionStatus?,
    bookings: List<Booking>,
    customersCount: Int,
    vehiclesCount: Int,
    driversCount: Int,
    leadsCount: Int,
    paymentsCount: Int,
    mobileNumber: String = "",
    companyAddress: String = "",
    customers: List<Customer> = emptyList(),
    vehicles: List<Vehicle> = emptyList(),
    drivers: List<Driver> = emptyList(),
    leads: List<Lead> = emptyList(),
    payments: List<PaymentRecord> = emptyList(),
  ) = withContext(Dispatchers.IO) {
    val cleanEmail = userEmail.trim().lowercase()
    if (!cleanEmail.contains("@")) return@withContext

    try {
      val resolvedPhone = mobileNumber.trim().ifBlank {
        bookings.firstOrNull { it.customerPhone.isNotBlank() }?.customerPhone ?: ""
      }
      val resolvedAddress = buildList {
        if (companyAddress.isNotBlank()) add(companyAddress.trim())
        if (agencyGstin.isNotBlank()) add("GSTIN: ${agencyGstin.trim()}")
      }.joinToString(" | ")

      val customerDataBytes = customers.sumOf { measureUtf8Bytes(customerRecordToJson(it).toString()) }
      val otherDbBytes =
        vehicles.sumOf { measureUtf8Bytes(vehicleRecordToJson(it).toString()) } +
          drivers.sumOf { measureUtf8Bytes(driverRecordToJson(it).toString()) } +
          leads.sumOf { measureUtf8Bytes(leadRecordToJson(it).toString()) } +
          payments.sumOf { measureUtf8Bytes(paymentRecordToJson(it).toString()) }
      val storageFilesArray = collectActualStorageFiles(context, bookings, drivers)

      val payload = JSONObject().apply {
        put("source", "travel_crm_android")
        put("full_sync", true)
        put("email", cleanEmail)
        put("owner_name", ownerName.ifBlank { cleanEmail.substringBefore("@") })
        put("company_name", companyName)
        put("mobile_number", resolvedPhone)
        put("address", resolvedAddress)

        if (subscription != null) {
          put(
            "subscription",
            JSONObject().apply {
              put("plan_id", subscription.planId)
              put("plan_name", subscription.planName)
              put("price_inr", subscription.priceInr)
              put("is_trial", subscription.isTrial)
              put("coupon_code", subscription.couponCode)
              put("activated_at", subscription.activatedAtMillis)
              put("expires_at", subscription.expiresAtMillis)
            }
          )
        }

        val bookingsArray = JSONArray()
        bookings.forEachIndexed { index, b ->
          val route = listOf(b.pickupLocation, b.dropLocation)
            .filter { it.isNotBlank() }
            .joinToString(" -> ")
            .ifBlank { b.tripPackage.ifBlank { "Trip" } }
          val actualBookingBytes = measureUtf8Bytes(bookingRecordToJson(b).toString())
          bookingsArray.put(
            JSONObject().apply {
              put("ref", b.id.ifBlank { "AND-${index + 1}" })
              put("customer_name", b.customerName.ifBlank { "Customer" })
              put("route", route)
              put("amount_inr", if (b.totalAmount > 0L) b.totalAmount else b.baseAmount)
              put("status", b.tripStatus.ifBlank { "Active" })
              put("booking_date", b.tripDate)
              put("data_size_bytes", actualBookingBytes)
            }
          )
        }
        put("bookings", bookingsArray)

        put(
          "storage",
          JSONObject().apply {
            put("customer_data_bytes", customerDataBytes)
            put("other_db_bytes", otherDbBytes)
          }
        )
        put("storage_files", storageFilesArray)

        put(
          "stats",
          JSONObject().apply {
            put("bookings_count", bookings.size)
            put("customers_count", customersCount.coerceAtLeast(customers.size))
            put("vehicles_count", vehiclesCount.coerceAtLeast(vehicles.size))
            put("drivers_count", driversCount.coerceAtLeast(drivers.size))
            put("leads_count", leadsCount.coerceAtLeast(leads.size))
            put("payments_count", paymentsCount.coerceAtLeast(payments.size))
          }
        )
      }

      val payloadBytes = payload.toString().toByteArray(Charsets.UTF_8)
      val candidates = getSyncCandidateBaseUrls(context)
      for (baseUrl in candidates) {
        var conn: HttpURLConnection? = null
        try {
          val endpoint = URL("$baseUrl/api/sync/crm-snapshot")
          conn = (endpoint.openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"
            connectTimeout = 8000
            readTimeout = 8000
            doOutput = true
            setRequestProperty("Content-Type", "application/json; charset=UTF-8")
            setRequestProperty("Accept", "application/json")
            setRequestProperty("X-Requested-With", "XMLHttpRequest")
          }
          conn.outputStream.use { os -> os.write(payloadBytes) }
          val code = conn.responseCode
          if (code in 200..299) {
            return@withContext
          }
          Log.w(TAG, "Master Admin sync ($baseUrl) returned HTTP $code")
        } catch (e: Exception) {
          Log.d(TAG, "Master Admin sync attempt failed for $baseUrl: ${e.message}")
        } finally {
          conn?.disconnect()
        }
      }
    } catch (e: Exception) {
      // Non-blocking background sync: never disrupt local/Firestore CRM workflow when offline
      Log.d(TAG, "Skipped Master Admin sync: ${e.message}")
    }
  }
}
