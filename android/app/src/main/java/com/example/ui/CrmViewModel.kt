package com.example.ui

import android.content.Context
import android.util.Log
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.auth.CompanyRegistration
import com.example.auth.SubscriptionStatus
import com.example.data.Booking
import com.example.data.CloudSyncStatus
import com.example.data.CrmRepository
import com.example.data.CrmSection
import com.example.data.Customer
import com.example.data.Driver
import com.example.data.InflowCategory
import com.example.data.Lead
import com.example.data.PaymentRecord
import com.example.data.UiState
import com.example.data.Vehicle
import com.example.data.WorkspaceProfile
import com.example.data.bookingMatchesCustomer
import com.example.data.findMatchingCustomer
import com.google.firebase.firestore.FirebaseFirestoreException
import java.text.NumberFormat
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

class CrmViewModel(
  private val repository: CrmRepository,
  private val currentUserId: String,
) : ViewModel() {

  private val _selectedSection = MutableStateFlow(CrmSection.DASHBOARD)
  val selectedSection: StateFlow<CrmSection> = _selectedSection.asStateFlow()

  private val _selectedInflowCategory = MutableStateFlow(InflowCategory.ALL_INFLOWS)
  val selectedInflowCategory: StateFlow<InflowCategory> = _selectedInflowCategory.asStateFlow()

  private val _statusBanner = MutableStateFlow<String?>(null)
  val statusBanner: StateFlow<String?> = _statusBanner.asStateFlow()

  private val _latestInvoiceBooking = MutableStateFlow<Booking?>(null)
  val latestInvoiceBooking: StateFlow<Booking?> = _latestInvoiceBooking.asStateFlow()

  private val _isActionBusy = MutableStateFlow(false)
  val isActionBusy: StateFlow<Boolean> = _isActionBusy.asStateFlow()

  private val _agencyName = MutableStateFlow("")
  val agencyName: StateFlow<String> = _agencyName.asStateFlow()

  private val _agencyGstin = MutableStateFlow("")
  val agencyGstin: StateFlow<String> = _agencyGstin.asStateFlow()

  private val _defaultGstPercent = MutableStateFlow(0)
  val defaultGstPercent: StateFlow<Int> = _defaultGstPercent.asStateFlow()

  val syncStatus: StateFlow<CloudSyncStatus> = repository.syncStatus

  val workspaceProfileState: StateFlow<WorkspaceProfile?> =
    repository.observeWorkspaceProfile(currentUserId)
      .stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(STOP_TIMEOUT_MILLIS),
        initialValue = null
      )

  init {
    viewModelScope.launch(kotlinx.coroutines.Dispatchers.IO) {
      repository.purgeLegacyDefaultData(currentUserId)
    }
  }

  fun triggerLocalToCloudMigration(context: Context, userEmail: String) {
    if (!repository.isCloudMode) return
    viewModelScope.launch(kotlinx.coroutines.Dispatchers.IO) {
      repository.migrateLocalRoomDataToCloud(context, currentUserId, userEmail)
    }
  }

  fun syncWorkspaceProfileToCloud(
    agencyName: String,
    agencyGstin: String,
    defaultGstPercent: Int,
    companyReg: CompanyRegistration?,
    subscription: SubscriptionStatus?,
  ) {
    if (!repository.isCloudMode) return
    val currentCloud = workspaceProfileState.value
    val nextProfile = WorkspaceProfile(
      userId = currentUserId,
      agencyName = agencyName.trim().ifBlank { companyReg?.companyName.orEmpty().trim() },
      agencyGstin = agencyGstin.trim().ifBlank { companyReg?.gstin.orEmpty().trim() },
      defaultGstPercent = defaultGstPercent.coerceIn(0, 28).toLong(),
      companyName = companyReg?.companyName?.trim().orEmpty().ifBlank { agencyName.trim() },
      businessType = companyReg?.businessType?.trim().orEmpty().ifBlank { "Tours & Travels" },
      fleetSize = companyReg?.fleetSize?.trim().orEmpty(),
      website = companyReg?.website?.trim().orEmpty(),
      ownerName = companyReg?.ownerName?.trim().orEmpty(),
      ownerDesignation = companyReg?.ownerDesignation?.trim().orEmpty().ifBlank { "Proprietor" },
      ownerPhone = companyReg?.ownerPhone?.trim().orEmpty(),
      companyAddress = companyReg?.companyAddress?.trim().orEmpty(),
      city = companyReg?.city?.trim().orEmpty(),
      state = companyReg?.state?.trim().orEmpty(),
      pincode = companyReg?.pincode?.trim().orEmpty(),
      cityState = companyReg?.formattedCityState().orEmpty(),
      mobileNumber = companyReg?.mobileNumber?.trim().orEmpty(),
      alternatePhone = companyReg?.alternatePhone?.trim().orEmpty(),
      businessEmail = companyReg?.businessEmail?.trim().orEmpty(),
      whatsappNumber = companyReg?.whatsappNumber?.trim().orEmpty(),
      panNumber = companyReg?.panNumber?.trim().orEmpty(),
      invoicePrefix = companyReg?.invoicePrefix?.trim().orEmpty().ifBlank { "INV" },
      paymentMethod = companyReg?.paymentMethod?.trim().orEmpty().ifBlank { "UPI" },
      selectedPlanId = companyReg?.selectedPlanId?.trim().orEmpty().ifBlank { "MONTHLY_99" },
      registeredAtMillis = companyReg?.registeredAtMillis ?: currentCloud?.registeredAtMillis ?: 0L,
      subPlanId = subscription?.planId.orEmpty(),
      subPlanName = subscription?.planName.orEmpty(),
      subPriceInr = (subscription?.priceInr ?: 0).toLong(),
      subIsTrial = subscription?.isTrial == true,
      subCouponCode = subscription?.couponCode.orEmpty(),
      subActivatedAtMillis = subscription?.activatedAtMillis ?: 0L,
      subExpiresAtMillis = subscription?.expiresAtMillis ?: 0L,
      version = currentCloud?.version ?: 1L,
      clientUpdatedAtMs = System.currentTimeMillis(),
    )
    viewModelScope.launch(kotlinx.coroutines.Dispatchers.IO) {
      repository.saveWorkspaceProfile(nextProfile)
    }
  }

  val bookingsState: StateFlow<UiState<List<Booking>>> =
    repository.observeBookings(currentUserId)
      .map<List<Booking>, UiState<List<Booking>>> { UiState.Success(it) }
      .catch { error ->
        val firestoreError = generateSequence(error) { it.cause }
          .filterIsInstance<FirebaseFirestoreException>()
          .firstOrNull()
        if (firestoreError == null && error is CancellationException) throw error
        val rootError = firestoreError ?: error
        Log.w(TAG, "Error observing bookings", rootError)
        emit(UiState.Error(rootError.message ?: "Failed to load bookings"))
      }
      .stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(STOP_TIMEOUT_MILLIS),
        initialValue = UiState.Loading
      )

  val driversState: StateFlow<UiState<List<Driver>>> =
    repository.observeDrivers(currentUserId)
      .map<List<Driver>, UiState<List<Driver>>> { UiState.Success(it) }
      .catch { error ->
        val firestoreError = generateSequence(error) { it.cause }
          .filterIsInstance<FirebaseFirestoreException>()
          .firstOrNull()
        if (firestoreError == null && error is CancellationException) throw error
        val rootError = firestoreError ?: error
        Log.w(TAG, "Error observing drivers", rootError)
        emit(UiState.Error(rootError.message ?: "Failed to load drivers"))
      }
      .stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(STOP_TIMEOUT_MILLIS),
        initialValue = UiState.Loading
      )

  val vehiclesState: StateFlow<UiState<List<Vehicle>>> =
    repository.observeVehicles(currentUserId)
      .map<List<Vehicle>, UiState<List<Vehicle>>> { UiState.Success(it) }
      .catch { error ->
        val firestoreError = generateSequence(error) { it.cause }
          .filterIsInstance<FirebaseFirestoreException>()
          .firstOrNull()
        if (firestoreError == null && error is CancellationException) throw error
        val rootError = firestoreError ?: error
        Log.w(TAG, "Error observing vehicles", rootError)
        emit(UiState.Error(rootError.message ?: "Failed to load vehicles"))
      }
      .stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(STOP_TIMEOUT_MILLIS),
        initialValue = UiState.Loading
      )

  val leadsState: StateFlow<UiState<List<Lead>>> =
    repository.observeLeads(currentUserId)
      .map<List<Lead>, UiState<List<Lead>>> { UiState.Success(it) }
      .catch { error ->
        val firestoreError = generateSequence(error) { it.cause }
          .filterIsInstance<FirebaseFirestoreException>()
          .firstOrNull()
        if (firestoreError == null && error is CancellationException) throw error
        val rootError = firestoreError ?: error
        Log.w(TAG, "Error observing leads", rootError)
        emit(UiState.Error(rootError.message ?: "Failed to load leads"))
      }
      .stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(STOP_TIMEOUT_MILLIS),
        initialValue = UiState.Loading
      )

  val customersState: StateFlow<UiState<List<Customer>>> =
    repository.observeCustomers(currentUserId)
      .map<List<Customer>, UiState<List<Customer>>> { UiState.Success(it) }
      .catch { error ->
        val firestoreError = generateSequence(error) { it.cause }
          .filterIsInstance<FirebaseFirestoreException>()
          .firstOrNull()
        if (firestoreError == null && error is CancellationException) throw error
        val rootError = firestoreError ?: error
        Log.w(TAG, "Error observing customers", rootError)
        emit(UiState.Error(rootError.message ?: "Failed to load customers"))
      }
      .stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(STOP_TIMEOUT_MILLIS),
        initialValue = UiState.Loading
      )

  val paymentsState: StateFlow<UiState<List<PaymentRecord>>> =
    repository.observePayments(currentUserId)
      .map<List<PaymentRecord>, UiState<List<PaymentRecord>>> { UiState.Success(it) }
      .catch { error ->
        val firestoreError = generateSequence(error) { it.cause }
          .filterIsInstance<FirebaseFirestoreException>()
          .firstOrNull()
        if (firestoreError == null && error is CancellationException) throw error
        val rootError = firestoreError ?: error
        Log.w(TAG, "Error observing payments", rootError)
        emit(UiState.Error(rootError.message ?: "Failed to load payments"))
      }
      .stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(STOP_TIMEOUT_MILLIS),
        initialValue = UiState.Loading
      )

  fun selectSection(section: CrmSection) {
    _selectedSection.value = section
  }

  fun selectInflowCategory(category: InflowCategory) {
    _selectedInflowCategory.value = category
  }

  fun clearBanner() {
    _statusBanner.value = null
  }

  fun showStatusMessage(message: String) {
    // Details saved notification disabled per user request
  }

  fun openInvoicePdfForBooking(booking: Booking) {
    _latestInvoiceBooking.value = booking
  }

  fun dismissInvoicePdfDialog() {
    _latestInvoiceBooking.value = null
  }

  fun todayDateString(): String {
    val sdf = SimpleDateFormat("dd-MM-yyyy", Locale.US)
    return sdf.format(Date())
  }

  fun loadLiveDemoData() {
    // Default/demo data seeding disabled per user requirement: keep only saved data.
  }

  fun refreshRevenueMetrics() {
    // Details saved notification disabled per user request
  }

  fun saveBookingDetails(
    existingBooking: Booking?,
    customerName: String,
    companyName: String = "",
    customerAddress: String = "",
    customerPhone: String,
    pickupLocation: String,
    dropLocation: String,
    tripPackage: String = "One-Way Cab",
    vehicleCategory: String,
    vehicleModel: String = "",
    vehicleNumber: String,
    driverName: String,
    driverPhone: String = "",
    tripStatus: String,
    paymentStatus: String,
    paymentChannel: String,
    baseAmount: Long,
    tollCharges: Long,
    parkingCharges: Long,
    gstAmount: Long,
    expenseAmount: Long,
    distanceKm: Long,
    tripDate: String,
    fuelExpense: Long = existingBooking?.fuelExpense ?: 0L,
    driverBata: Long = existingBooking?.driverBata ?: 0L,
    tollExpense: Long = existingBooking?.tollExpense ?: 0L,
    parkingExpense: Long = existingBooking?.parkingExpense ?: 0L,
    otherExpense: Long = existingBooking?.otherExpense ?: 0L,
    expenseNotes: String = existingBooking?.expenseNotes ?: "",
    pickupTime: String = existingBooking?.pickupTime ?: "",
    onSaved: ((Booking) -> Unit)? = null,
  ) {
    val safeBase = baseAmount.coerceAtLeast(0L)
    val safeToll = tollCharges.coerceAtLeast(0L)
    val safeParking = parkingCharges.coerceAtLeast(0L)
    val safeGst = gstAmount.coerceAtLeast(0L)
    val totalAmount = safeBase + safeToll + safeParking + safeGst
    val resolvedCustomer = customerName.trim()

    val resolvedTripStatus = if (tripStatus.equals("Cancelled", ignoreCase = true)) "Cancelled" else "Completed"

    viewModelScope.launch {
      _isActionBusy.value = true
        val safeFuelExp = fuelExpense.coerceAtLeast(0L)
        val safeBataExp = driverBata.coerceAtLeast(0L)
        val safeTollExp = tollExpense.coerceAtLeast(0L)
        val safeParkingExp = parkingExpense.coerceAtLeast(0L)
        val safeOtherExp = otherExpense.coerceAtLeast(0L)
        val exactTripExpensesTotal = safeFuelExp + safeBataExp + safeTollExp + safeParkingExp + safeOtherExp
        val rawBookingPayload = (existingBooking ?: Booking()).copy(
          customerName = resolvedCustomer,
          companyName = companyName.trim(),
          customerAddress = customerAddress.trim(),
          customerPhone = customerPhone.trim(),
          pickupLocation = pickupLocation.trim(),
          dropLocation = dropLocation.trim(),
          tripPackage = tripPackage.ifBlank { "One-Way Cab" },
          vehicleCategory = vehicleCategory.ifBlank { "Sedan" },
          vehicleModel = vehicleModel.trim(),
          vehicleNumber = vehicleNumber.trim(),
          driverName = driverName.trim(),
          driverPhone = driverPhone.trim(),
          tripStatus = resolvedTripStatus,
          paymentStatus = paymentStatus.ifBlank { "Paid" },
          paymentChannel = paymentChannel.trim().ifBlank { "UPI" },
          baseAmount = safeBase,
          tollCharges = safeToll,
          parkingCharges = safeParking,
          gstAmount = safeGst,
          totalAmount = totalAmount.coerceAtLeast(0L),
          expenseAmount = exactTripExpensesTotal,
          fuelExpense = safeFuelExp,
          driverBata = safeBataExp,
          tollExpense = safeTollExp,
          parkingExpense = safeParkingExp,
          otherExpense = safeOtherExp,
          expenseNotes = expenseNotes.trim(),
          distanceKm = distanceKm.coerceAtLeast(0L),
          tripDate = tripDate.trim().ifBlank { todayDateString() },
          pickupTime = pickupTime.trim(),
        )

      val isEdit = existingBooking != null && existingBooking.id.isNotBlank()
      // Before saving the booking, resolve & link existing customer (Conditions 1, 2, 3) or create a new one
      val bookingPayload = resolveAndSyncCustomerBeforeBooking(
        bookingPayload = rawBookingPayload,
        isNewBooking = !isEdit
      )

      val savedBookingId = if (isEdit) {
        repository.updateBooking(bookingPayload).map { existingBooking!!.id }
      } else {
        repository.addBooking(bookingPayload)
      }
      _isActionBusy.value = false
      savedBookingId.fold(
        onSuccess = { resolvedId ->
          val finalBooking = bookingPayload.copy(id = resolvedId)
          _latestInvoiceBooking.value = finalBooking
          onSaved?.invoke(finalBooking)
        },
        onFailure = { }
      )
    }
  }

  /**
   * Checks whether an existing customer matches the booking before saving using exact 3-condition matching:
   * 1. Customer Name + Address + Phone Number match -> link to existing customer
   * 2. Customer Name + Address match -> link to existing customer
   * 3. Customer Name + Phone Number match -> link to existing customer
   * If none match, creates a new customer record and returns the booking linked to it.
   */
  private suspend fun resolveAndSyncCustomerBeforeBooking(
    bookingPayload: Booking,
    isNewBooking: Boolean,
  ): Booking {
    val resolvedName = bookingPayload.customerName.trim()
    if (resolvedName.isBlank()) return bookingPayload

    val currentCustomers = (customersState.value as? UiState.Success<List<Customer>>)?.data ?: emptyList()
    val currentBookings = (bookingsState.value as? UiState.Success<List<Booking>>)?.data ?: emptyList()
    val resolvedAddress = bookingPayload.customerAddress.trim()
    val resolvedPhone = bookingPayload.customerPhone.trim()

    val existingCust = findMatchingCustomer(
      customers = currentCustomers,
      customerName = resolvedName,
      customerAddress = resolvedAddress,
      customerPhone = resolvedPhone
    )

    if (existingCust != null) {
      val mergedAddress = existingCust.address.ifBlank { resolvedAddress }
      val mergedPhone = existingCust.phone.ifBlank { resolvedPhone }
      val mergedCompany = existingCust.companyName.ifBlank { bookingPayload.companyName.trim() }

      val linkedBooking = bookingPayload.copy(
        customerName = existingCust.name.ifBlank { resolvedName },
        customerAddress = resolvedAddress.ifBlank { existingCust.address },
        customerPhone = resolvedPhone.ifBlank { existingCust.phone },
        companyName = bookingPayload.companyName.trim().ifBlank { existingCust.companyName }
      )

      val updatedCustomerRef = existingCust.copy(
        address = mergedAddress,
        phone = mergedPhone,
        companyName = mergedCompany
      )

      val otherBookings = currentBookings.filter { b ->
        (linkedBooking.id.isBlank() || b.id != linkedBooking.id) &&
          bookingMatchesCustomer(b, updatedCustomerRef)
      }
      val allLinkedBookings = otherBookings + linkedBooking
      val computedTrips = maxOf(
        allLinkedBookings.size.toLong(),
        existingCust.totalBookings + if (isNewBooking) 1L else 0L
      ).coerceAtLeast(1L)
      val computedBilled = allLinkedBookings
        .filter { !it.tripStatus.equals("Cancelled", ignoreCase = true) }
        .sumOf { it.totalAmount }
        .coerceAtLeast(0L)
      val computedPending = allLinkedBookings
        .filter { !it.tripStatus.equals("Cancelled", ignoreCase = true) && it.paymentStatus != "Paid" }
        .sumOf { it.totalAmount }
        .coerceAtLeast(0L)

      if (existingCust.id.isNotBlank()) {
        repository.updateCustomer(
          updatedCustomerRef.copy(
            totalBookings = computedTrips,
            totalBilled = maxOf(computedBilled, existingCust.totalBilled),
            pendingBalance = computedPending
          )
        )
      }
      return linkedBooking
    } else {
      val newCustomer = Customer(
        name = resolvedName,
        address = resolvedAddress,
        phone = resolvedPhone,
        email = "",
        companyName = bookingPayload.companyName.trim(),
        gstin = "",
        totalBookings = 1L,
        totalBilled = bookingPayload.totalAmount.coerceAtLeast(0L),
        pendingBalance = if (bookingPayload.paymentStatus == "Pending") bookingPayload.totalAmount.coerceAtLeast(0L) else 0L
      )
      repository.addCustomer(newCustomer)
      return bookingPayload
    }
  }

  fun createBooking(
    customerName: String,
    companyName: String = "",
    customerAddress: String = "",
    customerPhone: String,
    pickupLocation: String,
    dropLocation: String,
    tripPackage: String = "One-Way Cab",
    vehicleCategory: String,
    vehicleModel: String = "",
    vehicleNumber: String,
    driverName: String,
    driverPhone: String = "",
    tripStatus: String,
    paymentStatus: String,
    paymentChannel: String,
    baseAmount: Long,
    tollCharges: Long = 0L,
    parkingCharges: Long = 0L,
    gstAmount: Long = 0L,
    expenseAmount: Long,
    distanceKm: Long,
    tripDate: String,
    fuelExpense: Long = 0L,
    driverBata: Long = 0L,
    tollExpense: Long = 0L,
    parkingExpense: Long = 0L,
    otherExpense: Long = 0L,
    expenseNotes: String = "",
  ) {
    saveBookingDetails(
      existingBooking = null,
      customerName = customerName,
      companyName = companyName,
      customerAddress = customerAddress,
      customerPhone = customerPhone,
      pickupLocation = pickupLocation,
      dropLocation = dropLocation,
      tripPackage = tripPackage,
      vehicleCategory = vehicleCategory,
      vehicleModel = vehicleModel,
      vehicleNumber = vehicleNumber,
      driverName = driverName,
      driverPhone = driverPhone,
      tripStatus = tripStatus,
      paymentStatus = paymentStatus,
      paymentChannel = paymentChannel,
      baseAmount = baseAmount,
      tollCharges = tollCharges,
      parkingCharges = parkingCharges,
      gstAmount = gstAmount,
      expenseAmount = expenseAmount,
      distanceKm = distanceKm,
      tripDate = tripDate,
      fuelExpense = fuelExpense,
      driverBata = driverBata,
      tollExpense = tollExpense,
      parkingExpense = parkingExpense,
      otherExpense = otherExpense,
      expenseNotes = expenseNotes,
    )
  }

  fun updateBookingStatus(booking: Booking, newTripStatus: String) {
    viewModelScope.launch {
      repository.updateBooking(booking.copy(tripStatus = newTripStatus))
    }
  }

  fun toggleBookingPaymentStatus(booking: Booking) {
    val nextPayment = if (booking.paymentStatus == "Paid") "Pending" else "Paid"
    viewModelScope.launch {
      repository.updateBooking(booking.copy(paymentStatus = nextPayment))
    }
  }

  fun updateBookingPayment(booking: Booking, paymentStatus: String, paymentChannel: String) {
    val safeStatus = paymentStatus.trim().ifBlank { "Paid" }
    val safeChannel = paymentChannel.trim().ifBlank { "UPI" }
    viewModelScope.launch {
      repository.updateBooking(
        booking.copy(
          paymentStatus = safeStatus,
          paymentChannel = safeChannel
        )
      )
    }
  }

  fun updateBookingExpenses(
    booking: Booking,
    newExpense: Long,
    newDistanceKm: Long,
    fuelExpense: Long = booking.fuelExpense,
    driverBata: Long = booking.driverBata,
    tollExpense: Long = booking.tollExpense,
    parkingExpense: Long = booking.parkingExpense,
    otherExpense: Long = booking.otherExpense,
    expenseNotes: String = booking.expenseNotes,
  ) {
    val safeFuelExp = fuelExpense.coerceAtLeast(0L)
    val safeBataExp = driverBata.coerceAtLeast(0L)
    val safeTollExp = tollExpense.coerceAtLeast(0L)
    val safeParkingExp = parkingExpense.coerceAtLeast(0L)
    val safeOtherExp = otherExpense.coerceAtLeast(0L)
    val exactTripExpensesTotal = safeFuelExp + safeBataExp + safeTollExp + safeParkingExp + safeOtherExp
    viewModelScope.launch {
      repository.updateBooking(
        booking.copy(
          expenseAmount = exactTripExpensesTotal,
          fuelExpense = safeFuelExp,
          driverBata = safeBataExp,
          tollExpense = safeTollExp,
          parkingExpense = safeParkingExp,
          otherExpense = safeOtherExp,
          expenseNotes = expenseNotes.trim(),
          distanceKm = newDistanceKm.coerceAtLeast(0L)
        )
      )
    }
  }

  fun deleteBooking(bookingId: String) {
    viewModelScope.launch {
      repository.deleteBooking(bookingId)
    }
  }

  fun saveDriverDetails(
    existingDriver: Driver?,
    name: String,
    phone: String,
    address: String = "",
    licenseNumber: String,
    aadharNumber: String = "",
    selfiePhotoUri: String = "",
    documentsUploaded: String = "",
    assignedVehicle: String,
    vehicleCategory: String,
    status: String,
    tripsCompleted: Long = existingDriver?.tripsCompleted ?: 0L,
    earningsTotal: Long = existingDriver?.earningsTotal ?: 0L,
  ) {
    val resolvedName = name.trim()
    viewModelScope.launch {
      val payload = (existingDriver ?: Driver()).copy(
        name = resolvedName,
        phone = phone.trim(),
        address = address.trim(),
        licenseNumber = licenseNumber.trim(),
        aadharNumber = aadharNumber.trim(),
        selfiePhotoUri = selfiePhotoUri.trim(),
        documentsUploaded = documentsUploaded.trim(),
        assignedVehicle = assignedVehicle.trim(),
        vehicleCategory = vehicleCategory.ifBlank { "Sedan" },
        status = status.ifBlank { "Available" },
        tripsCompleted = tripsCompleted.coerceAtLeast(0L),
        earningsTotal = earningsTotal.coerceAtLeast(0L),
      )
      if (existingDriver != null && existingDriver.id.isNotBlank()) {
        repository.updateDriver(payload)
      } else {
        repository.addDriver(payload)
      }
    }
  }

  fun createDriver(
    name: String,
    phone: String,
    licenseNumber: String,
    assignedVehicle: String,
    vehicleCategory: String,
    status: String,
  ) {
    saveDriverDetails(
      existingDriver = null,
      name = name,
      phone = phone,
      licenseNumber = licenseNumber,
      assignedVehicle = assignedVehicle,
      vehicleCategory = vehicleCategory,
      status = status
    )
  }

  fun cycleDriverStatus(driver: Driver) {
    val nextStatus = when (driver.status) {
      "Available" -> "On Trip"
      "On Trip" -> "Off Duty"
      else -> "Available"
    }
    viewModelScope.launch {
      repository.updateDriver(driver.copy(status = nextStatus))
    }
  }

  fun deleteDriver(driverId: String) {
    viewModelScope.launch {
      repository.deleteDriver(driverId)
    }
  }

  fun saveVehicleDetails(
    existingVehicle: Vehicle?,
    registrationNumber: String,
    modelName: String,
    manufacturingYear: String = "",
    category: String,
    status: String = "Available",
    maintenanceCost: Long = 0L,
    serviceDate: String = "",
    nextServiceDate: String = "",
    serviceKilometers: Long = 0L,
    presentRunningKilometers: Long = 0L,
    nextServiceKilometers: Long = 0L,
    partsChanged: String = "",
    insuranceDetails: String = "",
    insuranceExpiryDate: String = "",
    fitnessDetails: String = "",
    fitnessExpiryDate: String = "",
    pollutionDetails: String = "",
    pollutionExpiryDate: String = "",
    serviceNotes: String = "",
  ) {
    val resolvedReg = registrationNumber.trim()
    viewModelScope.launch {
      val payload = (existingVehicle ?: Vehicle()).copy(
        registrationNumber = resolvedReg,
        modelName = modelName.trim(),
        manufacturingYear = manufacturingYear.trim(),
        category = category.ifBlank { "Sedan" },
        status = status.ifBlank { "Available" },
        maintenanceCost = maintenanceCost.coerceAtLeast(0L),
        serviceDate = serviceDate.trim(),
        nextServiceDate = nextServiceDate.trim(),
        serviceKilometers = serviceKilometers.coerceAtLeast(0L),
        presentRunningKilometers = presentRunningKilometers.coerceAtLeast(0L),
        nextServiceKilometers = nextServiceKilometers.coerceAtLeast(0L),
        partsChanged = partsChanged.trim(),
        insuranceDetails = insuranceDetails.trim(),
        insuranceExpiryDate = insuranceExpiryDate.trim(),
        fitnessDetails = fitnessDetails.trim(),
        fitnessExpiryDate = fitnessExpiryDate.trim(),
        pollutionDetails = pollutionDetails.trim(),
        pollutionExpiryDate = pollutionExpiryDate.trim(),
        serviceNotes = serviceNotes.trim(),
      )
      if (existingVehicle != null && existingVehicle.id.isNotBlank()) {
        repository.updateVehicle(payload)
      } else {
        repository.addVehicle(payload)
      }
    }
  }

  fun createVehicle(
    registrationNumber: String,
    modelName: String,
    category: String,
    status: String,
    maintenanceCost: Long,
    nextServiceDate: String,
    serviceNotes: String,
  ) {
    saveVehicleDetails(
      existingVehicle = null,
      registrationNumber = registrationNumber,
      modelName = modelName,
      category = category,
      status = status,
      maintenanceCost = maintenanceCost,
      nextServiceDate = nextServiceDate,
      serviceNotes = serviceNotes
    )
  }

  fun cycleVehicleStatus(vehicle: Vehicle) {
    val nextStatus = when (vehicle.status) {
      "Available" -> "On Trip"
      "On Trip" -> "Maintenance"
      else -> "Available"
    }
    viewModelScope.launch {
      repository.updateVehicle(vehicle.copy(status = nextStatus))
    }
  }

  fun deleteVehicle(vehicleId: String) {
    viewModelScope.launch {
      repository.deleteVehicle(vehicleId)
    }
  }

  fun saveLeadDetails(
    existingLead: Lead?,
    clientName: String,
    clientPhone: String,
    customerAddress: String = "",
    clientEmail: String = "",
    pickupLocation: String = "",
    dropLocation: String = "",
    routeSummary: String = "",
    travelDateTime: String = "",
    tripType: String = "One-Way Cab",
    preferredCategory: String = "AC Sedan (Dzire / Aura / Amaze)",
    quotedAmount: Long = 0L,
    source: String = "Direct Phone Call",
    status: String = existingLead?.status ?: "New (Fresh Inquiry)",
    priority: String = "Medium",
    passengersCount: Long = 1L,
    tripNotes: String = "",
    referrerName: String = "",
    referrerPhone: String = "",
    referrerOrganization: String = "",
    referralCommission: String = "",
    commissionStatus: String = "None (No Commission)",
    referenceNotes: String = "",
    onSaved: (savedLead: Lead, isNewLead: Boolean, dateTimeChanged: Boolean) -> Unit = { _, _, _ -> },
  ) {
    val resolvedClient = clientName.trim()
    val cleanPickup = pickupLocation.trim()
    val cleanDrop = dropLocation.trim()
    val resolvedRoute = routeSummary.trim().ifBlank {
      when {
        cleanPickup.isNotBlank() && cleanDrop.isNotBlank() -> "$cleanPickup to $cleanDrop"
        cleanPickup.isNotBlank() -> cleanPickup
        else -> cleanDrop
      }
    }
    viewModelScope.launch {
      val payload = (existingLead ?: Lead()).copy(
        clientName = resolvedClient,
        clientPhone = clientPhone.trim(),
        customerAddress = customerAddress.trim(),
        clientEmail = clientEmail.trim(),
        pickupLocation = cleanPickup,
        dropLocation = cleanDrop,
        routeSummary = resolvedRoute,
        travelDateTime = travelDateTime.trim(),
        tripType = tripType.ifBlank { "One-Way Cab" },
        preferredCategory = preferredCategory.ifBlank { "AC Sedan (Dzire / Aura / Amaze)" },
        quotedAmount = quotedAmount.coerceAtLeast(0L),
        status = status.ifBlank { "New (Fresh Inquiry)" },
        priority = priority.ifBlank { "Medium" },
        passengersCount = passengersCount.coerceAtLeast(1L),
        tripNotes = tripNotes.trim(),
        source = source.trim().ifBlank { "Direct Phone Call" },
        referrerName = referrerName.trim(),
        referrerPhone = referrerPhone.trim(),
        referrerOrganization = referrerOrganization.trim(),
        referralCommission = referralCommission.trim(),
        commissionStatus = commissionStatus.ifBlank { "None (No Commission)" },
        referenceNotes = referenceNotes.trim(),
      )
      val isExisting = existingLead != null && existingLead.id.isNotBlank()
      val dateTimeChanged = isExisting && existingLead!!.travelDateTime.trim() != payload.travelDateTime.trim()
      if (isExisting) {
        repository.updateLead(payload).onSuccess {
          onSaved(payload, false, dateTimeChanged)
        }
      } else {
        repository.addLead(payload).onSuccess { newId ->
          onSaved(payload.copy(id = newId), true, false)
        }
      }
    }
  }

  fun createLead(
    clientName: String,
    clientPhone: String,
    routeSummary: String,
    preferredCategory: String,
    quotedAmount: Long,
    source: String,
  ) {
    saveLeadDetails(
      existingLead = null,
      clientName = clientName,
      clientPhone = clientPhone,
      routeSummary = routeSummary,
      preferredCategory = preferredCategory,
      quotedAmount = quotedAmount,
      source = source,
      status = "New (Fresh Inquiry)"
    )
  }

  fun convertLeadToBooking(lead: Lead) {
    viewModelScope.launch {
      if (lead.id.isNotBlank()) {
        repository.updateLead(lead.copy(status = "Confirmed / Converted"))
      }
      val base = lead.quotedAmount.coerceAtLeast(0L)
      val gst = (base * _defaultGstPercent.value) / 100L
      val resolvedPickup = lead.pickupLocation.ifBlank { lead.routeSummary.substringBefore(" to ") }
      val resolvedDrop = lead.dropLocation.ifBlank { lead.routeSummary.substringAfter(" to ", lead.routeSummary) }
      val mappedFleetCategory = when {
        lead.preferredCategory.contains("Compact", ignoreCase = true) -> "Compact SUVs"
        lead.preferredCategory.contains("Traveller", ignoreCase = true) ||
          lead.preferredCategory.contains("Tempo", ignoreCase = true) -> "Tourist Travellers"
        lead.preferredCategory.contains("SUV", ignoreCase = true) -> "SUVs"
        else -> "Sedan"
      }
      val mappedTripPackage = when {
        lead.tripType.isBlank() || lead.tripType.equals("Only Drop", ignoreCase = true) -> "One-Way Cab"
        lead.tripType.contains("12", ignoreCase = true) && lead.tripType.contains("Hour", ignoreCase = true) -> "Local Package"
        else -> lead.tripType
      }
      val rawConvertedBooking = Booking(
        customerName = lead.clientName.trim(),
        companyName = lead.referrerOrganization.trim(),
        customerAddress = lead.customerAddress.trim(),
        customerPhone = lead.clientPhone.trim(),
        pickupLocation = resolvedPickup,
        dropLocation = resolvedDrop,
        tripPackage = mappedTripPackage,
        vehicleCategory = mappedFleetCategory,
        vehicleNumber = "",
        driverName = "",
        tripStatus = "Completed",
        paymentStatus = "Pending",
        paymentChannel = "UPI",
        baseAmount = base,
        tollCharges = 0L,
        parkingCharges = 0L,
        gstAmount = gst,
        totalAmount = base + gst,
        expenseAmount = 0L,
        distanceKm = 0L,
        tripDate = todayDateString(),
      )
      val convertedBooking = resolveAndSyncCustomerBeforeBooking(
        bookingPayload = rawConvertedBooking,
        isNewBooking = true
      )
      repository.addBooking(convertedBooking).onSuccess { resolvedId ->
        _latestInvoiceBooking.value = convertedBooking.copy(id = resolvedId)
      }
    }
  }

  fun deleteLead(leadId: String) {
    viewModelScope.launch {
      repository.deleteLead(leadId)
    }
  }

  fun saveCustomerDetails(
    existingCustomer: Customer?,
    name: String,
    address: String = "",
    phone: String,
    email: String = "",
    companyName: String = "",
    gstin: String = "",
    totalBookings: Long = existingCustomer?.totalBookings ?: 1L,
    totalBilled: Long = existingCustomer?.totalBilled ?: 0L,
    pendingBalance: Long = existingCustomer?.pendingBalance ?: 0L,
  ) {
    val resolvedName = name.trim()
    val resolvedCompany = companyName.trim()
    viewModelScope.launch {
      val currentCustomers = (customersState.value as? UiState.Success<List<Customer>>)?.data ?: emptyList()
      val matchedExisting = if (existingCustomer == null) {
        findMatchingCustomer(
          customers = currentCustomers,
          customerName = resolvedName,
          customerAddress = address.trim(),
          customerPhone = phone.trim()
        )
      } else {
        null
      }
      val baseCustomer = existingCustomer ?: matchedExisting
      val payload = (baseCustomer ?: Customer()).copy(
        name = resolvedName,
        address = address.trim().ifBlank { baseCustomer?.address ?: "" },
        phone = phone.trim().ifBlank { baseCustomer?.phone ?: "" },
        email = email.trim().ifBlank { baseCustomer?.email ?: "" },
        companyName = resolvedCompany.ifBlank { baseCustomer?.companyName ?: "" },
        gstin = gstin.trim().ifBlank { baseCustomer?.gstin ?: "" },
        totalBookings = totalBookings.coerceAtLeast(baseCustomer?.totalBookings ?: 0L),
        totalBilled = totalBilled.coerceAtLeast(baseCustomer?.totalBilled ?: 0L),
        pendingBalance = pendingBalance.coerceAtLeast(0L),
      )
      if (baseCustomer != null && baseCustomer.id.isNotBlank()) {
        repository.updateCustomer(payload)
      } else {
        repository.addCustomer(payload)
      }
    }
  }

  fun createCustomer(
    name: String,
    phone: String,
    email: String,
    companyName: String,
    gstin: String,
    totalBilled: Long,
    pendingBalance: Long,
  ) {
    saveCustomerDetails(null, name, "", phone, email, companyName, gstin, 1L, totalBilled, pendingBalance)
  }

  fun deleteCustomer(customerId: String) {
    viewModelScope.launch {
      if (customerId.isNotBlank()) {
        repository.deleteCustomer(customerId)
      }
    }
  }

  fun settleCustomerBalance(customer: Customer) {
    viewModelScope.launch {
      if (customer.id.isNotBlank()) {
        repository.updateCustomer(customer.copy(pendingBalance = 0L))
      }
    }
  }

  fun savePaymentRecord(
    existingPayment: PaymentRecord?,
    paymentCategory: String,
    paymentNotes: String,
    amount: Long,
    paidTo: String,
    recipientPhone: String = "",
    paymentChannel: String,
    paymentStatus: String,
    paymentDate: String,
    referenceNumber: String,
    bookingId: String = existingPayment?.bookingId.orEmpty(),
  ) {
    viewModelScope.launch {
      val payload = (existingPayment ?: PaymentRecord()).copy(
        paymentCategory = paymentCategory.trim().ifBlank { "EMI Payment" },
        paymentNotes = paymentNotes.trim(),
        amount = amount.coerceAtLeast(0L),
        paidTo = paidTo.trim(),
        recipientPhone = recipientPhone.trim(),
        paymentChannel = paymentChannel.trim().ifBlank { "UPI" },
        paymentStatus = paymentStatus.trim().ifBlank { "Paid" },
        paymentDate = paymentDate.trim().ifBlank { todayDateString() },
        referenceNumber = referenceNumber.trim(),
        bookingId = bookingId.trim(),
      )
      if (existingPayment != null && existingPayment.id.isNotBlank()) {
        repository.updatePayment(payload)
      } else {
        repository.addPayment(payload)
      }
    }
  }

  fun togglePaymentRecordStatus(payment: PaymentRecord) {
    val nextStatus = if (payment.paymentStatus == "Paid") "Pending" else "Paid"
    viewModelScope.launch {
      repository.updatePayment(payment.copy(paymentStatus = nextStatus))
    }
  }

  fun deletePaymentRecord(paymentId: String) {
    viewModelScope.launch {
      if (paymentId.isNotBlank()) {
        repository.deletePayment(paymentId)
      }
    }
  }

  fun updateSystemSettings(agency: String, gstin: String, gstSlab: Int) {
    _agencyName.value = agency.trim()
    _agencyGstin.value = gstin.trim()
    _defaultGstPercent.value = gstSlab.coerceIn(0, 18)
  }

  companion object {
    private const val TAG = "CrmViewModel"
    private const val STOP_TIMEOUT_MILLIS = 5000L
  }
}

fun formatInr(amount: Long): String {
  val formatter = NumberFormat.getNumberInstance(Locale("en", "IN"))
  return "₹${formatter.format(amount)}"
}
