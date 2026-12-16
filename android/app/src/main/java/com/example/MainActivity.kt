package com.example

import android.Manifest
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.credentials.CredentialManager
import androidx.lifecycle.ViewModelProvider.AndroidViewModelFactory.Companion.APPLICATION_KEY
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.example.auth.AuthScreen
import com.example.auth.CompanyRegistration
import com.example.auth.EmailAuthStore
import com.example.auth.MandatoryPasswordChangeScreen
import com.example.auth.SubscriptionStatus
import com.example.auth.SubscriptionStore
import com.example.auth.attemptAutoSignIn
import com.example.auth.onGoogleSignInClicked
import com.example.auth.signOut
import com.google.firebase.Firebase
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.auth
import com.example.data.Booking
import com.example.data.CrmRepository
import com.example.data.CrmSection
import com.example.data.Customer
import com.example.data.Driver
import com.example.data.Lead
import com.example.data.PaymentRecord
import com.example.data.UiState
import com.example.data.Vehicle
import com.example.ui.CrmViewModel
import com.example.ui.components.AddCustomerDialog
import com.example.ui.components.AddDriverDialog
import com.example.ui.components.AddLeadDialog
import com.example.ui.components.AddPaymentDialog
import com.example.ui.components.AddVehicleDetailsDialog
import com.example.ui.components.AddVehicleMaintenanceDialog
import com.example.ui.components.ApkDownloadCenterDialog
import com.example.ui.components.BookingReminderBannerList
import com.example.ui.components.CommandCenterHeader
import com.example.ui.components.CrmDarkSidebar
import com.example.ui.components.CrmModuleDispatcher
import com.example.ui.components.DashboardOverviewContent
import com.example.ui.components.GstTaxPdfDownloadDialog
import com.example.ui.components.InvoicePdfGeneratedDialog
import com.example.ui.components.KpiCardSpec
import com.example.ui.components.KpiDetailsDialog
import com.example.ui.components.LeadAlarmBannerList
import com.example.ui.components.NewBookingDialog
import com.example.ui.components.TripExpenseEntryDialog
import com.example.data.MasterAdminSyncClient
import com.example.notifications.ActiveRingingLeadAlarm
import com.example.notifications.BookingReminderManager
import com.example.notifications.LeadAlarmManager
import com.example.ui.theme.CanvasBackground
import com.example.ui.theme.FleetCRMTheme
import com.example.ui.theme.SidebarNavy
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    enableEdgeToEdge()
    setContent {
      FleetCRMTheme {
        AppNavigation()
      }
    }
  }
}

@Composable
fun AppNavigation() {
  val context = LocalContext.current
  val scope = rememberCoroutineScope()
  val credentialManager = remember(context) { CredentialManager.create(context) }

  var firebaseUser by remember {
    mutableStateOf(runCatching { Firebase.auth.currentUser }.getOrNull())
  }
  var isEmailLoggedIn by remember { mutableStateOf(EmailAuthStore.isLoggedIn(context)) }
  var activeEmail by remember { mutableStateOf(EmailAuthStore.getLastEmail(context)) }
  var mustChangePassword by remember(activeEmail, isEmailLoggedIn) {
    mutableStateOf(
      isEmailLoggedIn && activeEmail.isNotBlank() && EmailAuthStore.requiresPasswordChange(context, activeEmail)
    )
  }
  var autoSignInChecked by remember { mutableStateOf(false) }

  DisposableEffect(Unit) {
    val authInstance = runCatching { Firebase.auth }.getOrNull()
    val listener = FirebaseAuth.AuthStateListener { auth ->
      firebaseUser = auth.currentUser
    }
    runCatching { authInstance?.addAuthStateListener(listener) }
    onDispose {
      runCatching { authInstance?.removeAuthStateListener(listener) }
    }
  }

  LaunchedEffect(Unit) {
    if (!autoSignInChecked && firebaseUser == null && !isEmailLoggedIn) {
      autoSignInChecked = true
      runCatching {
        attemptAutoSignIn(
          context = context,
          credentialManager = credentialManager,
          onAuthSuccess = { firebaseUser = runCatching { Firebase.auth.currentUser }.getOrNull() },
          onUnauthenticated = { },
          scope = scope
        )
      }
    }
  }

  val googleUid = firebaseUser?.uid?.takeIf { it.isNotBlank() }
  if (googleUid != null) {
    val googleEmail = firebaseUser?.email?.takeIf { it.isNotBlank() }
      ?: firebaseUser?.displayName?.takeIf { it.isNotBlank() }
      ?: "Google Account"
    key(googleUid) {
      FleetCrmCommandCenterScreen(
        currentUserId = googleUid,
        userEmail = googleEmail,
        useCloudFirestore = true,
        onSignedOut = {
          firebaseUser = runCatching { Firebase.auth.currentUser }.getOrNull()
          isEmailLoggedIn = EmailAuthStore.isLoggedIn(context)
        }
      )
    }
  } else if (isEmailLoggedIn && activeEmail.isNotBlank()) {
    if (mustChangePassword) {
      MandatoryPasswordChangeScreen(
        userEmail = activeEmail,
        onPasswordChanged = {
          mustChangePassword = false
          val ownerId = EmailAuthStore.getOwnerUserIdForAccount(context, activeEmail)
          if (!ownerId.isNullOrBlank()) {
            val existingUsers = com.example.auth.UserAccountsStore.getTeamUsers(context, ownerId)
            val synced = existingUsers.map { u ->
              if (u.email.equals(activeEmail, ignoreCase = true)) u.copy(mustChangePassword = false) else u
            }
            com.example.auth.UserAccountsStore.saveTeamUsers(context, ownerId, synced)
          }
        },
        onSignOut = {
          signOut(context = context, scope = scope) {
            isEmailLoggedIn = false
            mustChangePassword = false
            firebaseUser = runCatching { Firebase.auth.currentUser }.getOrNull()
          }
        }
      )
    } else {
      val workspaceUserId = EmailAuthStore.getOwnerUserIdForAccount(context, activeEmail)
        ?: EmailAuthStore.userIdForEmail(activeEmail)
      key(workspaceUserId, activeEmail) {
        FleetCrmCommandCenterScreen(
          currentUserId = workspaceUserId,
          userEmail = activeEmail,
          useCloudFirestore = false,
          onEnableCloudSync = {
            onGoogleSignInClicked(
              context = context,
              credentialManager = credentialManager,
              onAuthSuccess = {
                firebaseUser = runCatching { Firebase.auth.currentUser }.getOrNull()
              },
              onAuthError = { },
              scope = scope
            )
          },
          onSignedOut = {
            isEmailLoggedIn = false
            mustChangePassword = false
            firebaseUser = runCatching { Firebase.auth.currentUser }.getOrNull()
          }
        )
      }
    }
  } else {
    AuthScreen(
      onAuthSuccess = {
        firebaseUser = runCatching { Firebase.auth.currentUser }.getOrNull()
        activeEmail = EmailAuthStore.getLastEmail(context)
        isEmailLoggedIn = EmailAuthStore.isLoggedIn(context)
        mustChangePassword = isEmailLoggedIn && activeEmail.isNotBlank() &&
          EmailAuthStore.requiresPasswordChange(context, activeEmail)
      }
    )
  }
}

@Composable
fun FleetCrmCommandCenterScreen(
  currentUserId: String,
  userEmail: String,
  useCloudFirestore: Boolean = false,
  onEnableCloudSync: (() -> Unit)? = null,
  onSignedOut: () -> Unit = {},
) {
  val viewModel: CrmViewModel = viewModel(
    key = "${currentUserId}_$useCloudFirestore",
    factory = viewModelFactory {
      initializer {
        val app = checkNotNull(this[APPLICATION_KEY]) {
          "APPLICATION_KEY missing from CreationExtras"
        }
        val repo = if (useCloudFirestore) {
          CrmRepository(app)
        } else {
          CrmRepository(app, currentUserId)
        }
        CrmViewModel(repo, currentUserId)
      }
    }
  )

  val context = LocalContext.current
  val scope = rememberCoroutineScope()

  val selectedSection by viewModel.selectedSection.collectAsStateWithLifecycle()
  val selectedInflowCategory by viewModel.selectedInflowCategory.collectAsStateWithLifecycle()
  val latestInvoiceBooking by viewModel.latestInvoiceBooking.collectAsStateWithLifecycle()
  val isActionBusy by viewModel.isActionBusy.collectAsStateWithLifecycle()
  val agencyName by viewModel.agencyName.collectAsStateWithLifecycle()
  val agencyGstin by viewModel.agencyGstin.collectAsStateWithLifecycle()
  val defaultGstPercent by viewModel.defaultGstPercent.collectAsStateWithLifecycle()
  val syncStatus by viewModel.syncStatus.collectAsStateWithLifecycle()
  val cloudWorkspaceProfile by viewModel.workspaceProfileState.collectAsStateWithLifecycle()

  val bookingsState by viewModel.bookingsState.collectAsStateWithLifecycle()
  val driversState by viewModel.driversState.collectAsStateWithLifecycle()
  val vehiclesState by viewModel.vehiclesState.collectAsStateWithLifecycle()
  val leadsState by viewModel.leadsState.collectAsStateWithLifecycle()
  val customersState by viewModel.customersState.collectAsStateWithLifecycle()
  val paymentsState by viewModel.paymentsState.collectAsStateWithLifecycle()

  val bookings = (bookingsState as? UiState.Success<List<Booking>>)?.data ?: emptyList()
  val drivers = (driversState as? UiState.Success<List<Driver>>)?.data ?: emptyList()
  val vehicles = (vehiclesState as? UiState.Success<List<Vehicle>>)?.data ?: emptyList()
  val leads = (leadsState as? UiState.Success<List<Lead>>)?.data ?: emptyList()
  val customers = (customersState as? UiState.Success<List<Customer>>)?.data ?: emptyList()
  val payments = (paymentsState as? UiState.Success<List<PaymentRecord>>)?.data ?: emptyList()

  var subscriptionStatus by remember(currentUserId) {
    mutableStateOf(SubscriptionStore.getStatus(context, currentUserId))
  }
  var companyRegistration by remember(currentUserId) {
    mutableStateOf(SubscriptionStore.getCompanyRegistration(context, currentUserId))
  }
  var teamUsers by remember(currentUserId) {
    mutableStateOf(com.example.auth.UserAccountsStore.getTeamUsers(context, currentUserId))
  }
  var subscriptionGateError by remember(currentUserId) { mutableStateOf<String?>(null) }
  val hasSubscriptionAccess = subscriptionStatus?.isActive() == true
  val effectiveSection = if (hasSubscriptionAccess) selectedSection else CrmSection.SUBSCRIPTION
  val resolvedCompanyName = agencyName.ifBlank { companyRegistration?.companyName.orEmpty() }.trim()

  LaunchedEffect(currentUserId, useCloudFirestore) {
    val saved = com.example.auth.UserAccountsStore.getSavedAgencySettings(context, currentUserId)
    val reg = SubscriptionStore.getCompanyRegistration(context, currentUserId)
    val initialName = saved.agencyName.ifBlank { reg?.companyName.orEmpty() }
    val initialGstin = saved.agencyGstin.ifBlank { reg?.gstin.orEmpty() }
    if (initialName.isNotBlank() || initialGstin.isNotBlank() || saved.defaultGstPercent > 0) {
      viewModel.updateSystemSettings(initialName, initialGstin, saved.defaultGstPercent)
    }
    if (useCloudFirestore) {
      viewModel.triggerLocalToCloudMigration(context, userEmail)
    }
  }

  // Apply live WorkspaceProfile changes synced from Chrome / Cloud Firestore
  LaunchedEffect(cloudWorkspaceProfile) {
    val profile = cloudWorkspaceProfile ?: return@LaunchedEffect
    val resolvedName = profile.agencyName.ifBlank { profile.companyName }.trim()
    val resolvedGst = profile.agencyGstin.trim()
    val resolvedRate = profile.defaultGstPercent.toInt().coerceIn(0, 28)
    if (resolvedName.isNotBlank() || resolvedGst.isNotBlank() || resolvedRate != defaultGstPercent) {
      viewModel.updateSystemSettings(
        agency = resolvedName.ifBlank { agencyName },
        gstin = resolvedGst.ifBlank { agencyGstin },
        gstSlab = resolvedRate
      )
      com.example.auth.UserAccountsStore.saveAgencySettings(
        context = context,
        userId = currentUserId,
        agencyName = resolvedName.ifBlank { agencyName },
        agencyGstin = resolvedGst.ifBlank { agencyGstin },
        defaultGstPercent = resolvedRate
      )
    }
    if (profile.companyName.isNotBlank()) {
      val mergedReg = CompanyRegistration(
        companyName = profile.companyName,
        businessType = profile.businessType.ifBlank { "Tours & Travels" },
        fleetSize = profile.fleetSize,
        website = profile.website,
        ownerName = profile.ownerName,
        ownerDesignation = profile.ownerDesignation.ifBlank { "Proprietor" },
        ownerPhone = profile.ownerPhone,
        companyAddress = profile.companyAddress,
        city = profile.city,
        state = profile.state,
        pincode = profile.pincode,
        cityState = profile.cityState,
        mobileNumber = profile.mobileNumber,
        alternatePhone = profile.alternatePhone,
        businessEmail = profile.businessEmail,
        whatsappNumber = profile.whatsappNumber,
        gstin = profile.agencyGstin,
        panNumber = profile.panNumber,
        defaultGstPercent = resolvedRate,
        invoicePrefix = profile.invoicePrefix.ifBlank { "INV" },
        companyLogoPath = companyRegistration?.companyLogoPath.orEmpty(),
        paymentMethod = profile.paymentMethod.ifBlank { "UPI" },
        selectedPlanId = profile.selectedPlanId.ifBlank { "MONTHLY_99" },
        registeredAtMillis = profile.registeredAtMillis,
      )
      SubscriptionStore.saveCompanyRegistration(context, currentUserId, mergedReg)
      companyRegistration = mergedReg
    }
    if (profile.subExpiresAtMillis > 0L) {
      val cloudSub = SubscriptionStatus(
        planId = profile.subPlanId.ifBlank { "TRIAL_1_DAY" },
        planName = profile.subPlanName.ifBlank { "Active Plan" },
        priceInr = profile.subPriceInr.toInt(),
        isTrial = profile.subIsTrial,
        couponCode = profile.subCouponCode,
        activatedAtMillis = profile.subActivatedAtMillis,
        expiresAtMillis = profile.subExpiresAtMillis
      )
      val localExp = subscriptionStatus?.expiresAtMillis ?: 0L
      if (cloudSub.expiresAtMillis >= localExp) {
        val wasLocked = subscriptionStatus?.isActive() != true
        SubscriptionStore.saveStatusFromCloud(context, currentUserId, cloudSub)
        subscriptionStatus = cloudSub
        if (wasLocked && cloudSub.isActive()) {
          subscriptionGateError = null
          viewModel.selectSection(CrmSection.DASHBOARD)
        }
      }
    }
  }

  var reminderRefreshTick by remember { mutableIntStateOf(0) }
  var ringingLeadAlarms by remember { mutableStateOf<List<ActiveRingingLeadAlarm>>(emptyList()) }
  val notificationPermissionLauncher = rememberLauncherForActivityResult(
    contract = ActivityResultContracts.RequestPermission()
  ) { _ ->
    reminderRefreshTick++
  }

  LaunchedEffect(Unit) {
    runCatching { LeadAlarmManager.ensureAlarmNotificationChannel(context) }
  }

  LaunchedEffect(leads, reminderRefreshTick) {
    while (true) {
      ringingLeadAlarms = runCatching {
        LeadAlarmManager.checkDueAlarmsInForeground(context)
      }.getOrDefault(emptyList())
      delay(15_000L)
    }
  }

  LaunchedEffect(currentUserId, hasSubscriptionAccess) {
    if (!hasSubscriptionAccess && selectedSection != CrmSection.SUBSCRIPTION) {
      viewModel.selectSection(CrmSection.SUBSCRIPTION)
    }
  }

  // Automatically sync saved Android Travel CRM account, subscription, settings, bookings, and actual storage telemetry to Master Admin
  LaunchedEffect(
    currentUserId,
    userEmail,
    agencyName,
    agencyGstin,
    companyRegistration,
    subscriptionStatus,
    bookings,
    customers,
    vehicles,
    drivers,
    leads,
    payments
  ) {
    delay(800)
    val resolvedCompanyName = companyRegistration?.companyName?.ifBlank { agencyName } ?: agencyName
    val resolvedOwnerName = companyRegistration?.ownerName?.ifBlank {
      resolvedCompanyName.ifBlank { userEmail.substringBefore("@") }
    } ?: resolvedCompanyName.ifBlank { userEmail.substringBefore("@") }
    val resolvedGstin = companyRegistration?.gstin?.ifBlank { agencyGstin } ?: agencyGstin
    val resolvedAddress = companyRegistration?.formattedFullAddress().orEmpty()

    MasterAdminSyncClient.syncSnapshot(
      context = context,
      userEmail = companyRegistration?.businessEmail?.ifBlank { userEmail } ?: userEmail,
      ownerName = resolvedOwnerName,
      companyName = resolvedCompanyName,
      agencyGstin = resolvedGstin,
      subscription = subscriptionStatus,
      bookings = bookings,
      customersCount = customers.size,
      vehiclesCount = vehicles.size,
      driversCount = drivers.size,
      leadsCount = leads.size,
      paymentsCount = payments.size,
      mobileNumber = companyRegistration?.mobileNumber.orEmpty(),
      companyAddress = resolvedAddress,
      customers = customers,
      vehicles = vehicles,
      drivers = drivers,
      leads = leads,
      payments = payments
    )
  }

  val handleSelectSection: (CrmSection) -> Unit = { target ->
    val currentlyActive = subscriptionStatus?.isActive() == true
    if (!currentlyActive && target != CrmSection.SUBSCRIPTION) {
      subscriptionGateError = "Platform access is locked. Enter coupon code Demo1day for a 1-day free trial or select a plan below."
      viewModel.selectSection(CrmSection.SUBSCRIPTION)
    } else {
      subscriptionGateError = null
      viewModel.selectSection(target)
    }
  }

  var isSidebarOpen by rememberSaveable(currentUserId) { mutableStateOf(false) }

  // Handle system back press: close sidebar first if open, otherwise return to Dashboard Overview
  BackHandler(enabled = hasSubscriptionAccess && effectiveSection != CrmSection.DASHBOARD) {
    viewModel.selectSection(CrmSection.DASHBOARD)
  }
  BackHandler(enabled = isSidebarOpen) {
    isSidebarOpen = false
  }

  var showNewBookingDialog by remember { mutableStateOf(false) }
  var editingBooking by remember { mutableStateOf<Booking?>(null) }
  var isInvoiceFormMode by remember { mutableStateOf(false) }

  var showAddDriverDialog by remember { mutableStateOf(false) }
  var editingDriver by remember { mutableStateOf<Driver?>(null) }

  var showAddVehicleDetailsDialog by remember { mutableStateOf(false) }
  var editingVehicleDetails by remember { mutableStateOf<Vehicle?>(null) }

  var showAddVehicleMaintenanceDialog by remember { mutableStateOf(false) }
  var editingVehicleMaintenance by remember { mutableStateOf<Vehicle?>(null) }

  var showGstDownloadDialog by remember { mutableStateOf(false) }

  var showAddLeadDialog by remember { mutableStateOf(false) }
  var editingLead by remember { mutableStateOf<Lead?>(null) }

  var showAddCustomerDialog by remember { mutableStateOf(false) }
  var editingCustomer by remember { mutableStateOf<Customer?>(null) }

  var editingExpenseBooking by remember { mutableStateOf<Booking?>(null) }
  var showAddPaymentDialog by remember { mutableStateOf(false) }
  var editingPaymentRecord by remember { mutableStateOf<PaymentRecord?>(null) }
  var inspectedKpiSpec by remember { mutableStateOf<KpiCardSpec?>(null) }

  BoxWithConstraints(
    modifier = Modifier
      .fillMaxSize()
      .background(CanvasBackground)
      .windowInsetsPadding(WindowInsets.safeDrawing)
  ) {
    val kpiColumns = when {
      maxWidth >= 840.dp -> 4
      else -> 2
    }

    Box(modifier = Modifier.fillMaxSize()) {
      Box(
        modifier = Modifier
          .fillMaxSize()
          .background(
            Brush.verticalGradient(
              colors = listOf(
                Color(0xFFF3F6FF),
                Color(0xFFEAF1FF),
                Color(0xFFF3EEFF)
              )
            )
          )
      ) {
          // Flowing top wave header (for History & Module views) + bottom decorative waves
          Canvas(modifier = Modifier.fillMaxSize()) {
            val w = size.width
            val h = size.height

            if (effectiveSection != CrmSection.DASHBOARD) {
              val headerH = 158.dp.toPx()
              val topWave = Path().apply {
                moveTo(0f, 0f)
                lineTo(w, 0f)
                lineTo(w, headerH * 0.88f)
                cubicTo(
                  w * 0.72f, headerH * 1.12f,
                  w * 0.28f, headerH * 0.76f,
                  0f, headerH * 0.96f
                )
                close()
              }
              drawPath(
                path = topWave,
                brush = Brush.horizontalGradient(
                  colors = listOf(
                    Color(0xFF0A1D66),
                    Color(0xFF0058DF),
                    Color(0xFF0B8CF5),
                    Color(0xFF7C3AED),
                    Color(0xFFA855F7)
                  )
                )
              )

              val topGlowWave = Path().apply {
                moveTo(0f, headerH * 0.26f)
                cubicTo(
                  w * 0.34f, headerH * 0.62f,
                  w * 0.68f, headerH * 0.05f,
                  w, headerH * 0.36f
                )
                lineTo(w, headerH * 0.88f)
                cubicTo(
                  w * 0.72f, headerH * 1.12f,
                  w * 0.28f, headerH * 0.76f,
                  0f, headerH * 0.96f
                )
                close()
              }
              drawPath(
                path = topGlowWave,
                brush = Brush.horizontalGradient(
                  colors = listOf(
                    Color(0xFF38BDF8).copy(alpha = 0.22f),
                    Color(0xFF60A5FA).copy(alpha = 0.14f),
                    Color(0xFFC084FC).copy(alpha = 0.28f)
                  )
                )
              )
            }

            // Bottom subtle cyan-blue-violet wave curves matching reference screens
            val bottomWaveBack = Path().apply {
              moveTo(0f, h - 88.dp.toPx())
              cubicTo(
                w * 0.32f, h - 120.dp.toPx(),
                w * 0.66f, h - 42.dp.toPx(),
                w, h - 94.dp.toPx()
              )
              lineTo(w, h)
              lineTo(0f, h)
              close()
            }
            drawPath(
              path = bottomWaveBack,
              brush = Brush.horizontalGradient(
                colors = listOf(
                  Color(0xFF38BDF8).copy(alpha = 0.26f),
                  Color(0xFF6366F1).copy(alpha = 0.22f),
                  Color(0xFFA855F7).copy(alpha = 0.30f)
                )
              )
            )

            val bottomWaveFront = Path().apply {
              moveTo(0f, h - 46.dp.toPx())
              cubicTo(
                w * 0.38f, h - 16.dp.toPx(),
                w * 0.70f, h - 86.dp.toPx(),
                w, h - 54.dp.toPx()
              )
              lineTo(w, h)
              lineTo(0f, h)
              close()
            }
            drawPath(
              path = bottomWaveFront,
              brush = Brush.horizontalGradient(
                colors = listOf(
                  Color(0xFF0EA5E9).copy(alpha = 0.30f),
                  Color(0xFF7C3AED).copy(alpha = 0.32f),
                  Color(0xFFC084FC).copy(alpha = 0.34f)
                )
              )
            )
          }

          Column(
            modifier = Modifier
              .fillMaxSize()
              .verticalScroll(rememberScrollState())
              .padding(horizontal = 16.dp, vertical = 14.dp)
          ) {
          CommandCenterHeader(
            isCompactScreen = true,
            isBusy = isActionBusy,
            selectedSection = effectiveSection,
            companyName = resolvedCompanyName,
            syncStatus = syncStatus,
            onEnableCloudSync = if (useCloudFirestore) null else onEnableCloudSync,
            onOpenDrawer = { isSidebarOpen = true },
            onLoadDemoData = { viewModel.loadLiveDemoData() },
            onNewBooking = {
              if (hasSubscriptionAccess) {
                editingBooking = null
                isInvoiceFormMode = false
                showNewBookingDialog = true
              }
            }
          )

          LeadAlarmBannerList(
            ringingAlarms = ringingLeadAlarms,
            onStopAlarm = { leadId, offsetMinutes ->
              LeadAlarmManager.stopRingingAlarm(context, leadId, offsetMinutes)
              ringingLeadAlarms = LeadAlarmManager.checkDueAlarmsInForeground(context)
              reminderRefreshTick++
            },
            onCancelAllAlarms = { leadId ->
              LeadAlarmManager.cancelAllAlarmsForLead(context, leadId, reason = "Cancelled by user")
              ringingLeadAlarms = LeadAlarmManager.checkDueAlarmsInForeground(context)
              reminderRefreshTick++
            }
          )

          if (effectiveSection == CrmSection.DASHBOARD) {
            DashboardOverviewContent(
              bookings = bookings,
              drivers = drivers,
              vehicles = vehicles,
              customers = customers,
              leads = leads,
              payments = payments,
              companyName = resolvedCompanyName,
              todayDate = viewModel.todayDateString(),
              selectedCategory = selectedInflowCategory,
              columnsPerRow = kpiColumns,
              onSelectCategory = { viewModel.selectInflowCategory(it) },
              onRefreshRevenue = { viewModel.refreshRevenueMetrics() },
              onNavigateToSection = { handleSelectSection(it) },
              onInspectKpiDetails = { inspectedKpiSpec = it },
              onToggleBookingPayment = { viewModel.toggleBookingPaymentStatus(it) }
            )
          } else {
            CrmModuleDispatcher(
              section = effectiveSection,
              bookings = bookings,
              drivers = drivers,
              vehicles = vehicles,
              leads = leads,
              customers = customers,
              payments = payments,
              agencyName = agencyName,
              agencyGstin = agencyGstin,
              defaultGstPercent = defaultGstPercent,
              userEmail = userEmail,
              onBackToDashboard = { handleSelectSection(CrmSection.DASHBOARD) },
              onOpenNewBooking = {
                editingBooking = null
                isInvoiceFormMode = false
                showNewBookingDialog = true
              },
              onOpenNewInvoice = {
                editingBooking = null
                isInvoiceFormMode = true
                showNewBookingDialog = true
              },
              onDownloadGstDetails = {
                showGstDownloadDialog = true
              },
              onOpenAddLead = {
                editingLead = null
                showAddLeadDialog = true
              },
              onOpenAddDriver = {
                editingDriver = null
                showAddDriverDialog = true
              },
              onOpenAddVehicle = {
                editingVehicleDetails = null
                showAddVehicleDetailsDialog = true
              },
              onOpenAddVehicleMaintenance = {
                editingVehicleMaintenance = null
                showAddVehicleMaintenanceDialog = true
              },
              onOpenAddCustomer = {
                editingCustomer = null
                showAddCustomerDialog = true
              },
              onOpenAddPayment = {
                editingPaymentRecord = null
                showAddPaymentDialog = true
              },
              onConvertLead = { viewModel.convertLeadToBooking(it) },
              onDeleteLead = { leadId ->
                LeadAlarmManager.cancelAllAlarmsForLead(
                  context = context,
                  leadId = leadId,
                  reason = "Lead deleted",
                  removeRecord = true
                )
                ringingLeadAlarms = LeadAlarmManager.checkDueAlarmsInForeground(context)
                reminderRefreshTick++
                viewModel.deleteLead(leadId)
              },
              onUpdateBookingStatus = { b, st -> viewModel.updateBookingStatus(b, st) },
              onToggleBookingPayment = { viewModel.toggleBookingPaymentStatus(it) },
              onDeleteBooking = { bookingId ->
                BookingReminderManager.removeReminderForBooking(context, bookingId)
                reminderRefreshTick++
                viewModel.deleteBooking(bookingId)
              },
              onCycleDriverStatus = { viewModel.cycleDriverStatus(it) },
              onDeleteDriver = { viewModel.deleteDriver(it) },
              onCycleVehicleStatus = { viewModel.cycleVehicleStatus(it) },
              onDeleteVehicle = { viewModel.deleteVehicle(it) },
              onSettleCustomer = { viewModel.settleCustomerBalance(it) },
              onSaveSettings = { a, g, s ->
                val cleanAgency = a.trim()
                val cleanGstin = g.trim()
                viewModel.updateSystemSettings(cleanAgency, cleanGstin, s)
                com.example.auth.UserAccountsStore.saveAgencySettings(context, currentUserId, cleanAgency, cleanGstin, s)
                val updatedReg = companyRegistration?.let { reg ->
                  reg.copy(
                    companyName = cleanAgency.ifBlank { reg.companyName },
                    gstin = cleanGstin,
                    defaultGstPercent = s
                  ).also {
                    SubscriptionStore.saveCompanyRegistration(context, currentUserId, it)
                    companyRegistration = it
                  }
                }
                viewModel.syncWorkspaceProfileToCloud(cleanAgency, cleanGstin, s, updatedReg, subscriptionStatus)
              },
              onLoadDemoData = { viewModel.loadLiveDemoData() },
              onSignOut = {
                signOut(context = context, scope = scope) {
                  onSignedOut()
                }
              },
              onEditBooking = { booking ->
                editingBooking = booking
                isInvoiceFormMode = false
                showNewBookingDialog = true
              },
              onEditInvoice = { booking ->
                editingBooking = booking
                isInvoiceFormMode = true
                showNewBookingDialog = true
              },
              onEditLead = { lead ->
                editingLead = lead
                showAddLeadDialog = true
              },
              onEditDriver = { driver ->
                editingDriver = driver
                showAddDriverDialog = true
              },
              onUpdateDriverDocuments = { driver, newSelfieUri, newDocumentsUploaded ->
                viewModel.saveDriverDetails(
                  existingDriver = driver,
                  name = driver.name,
                  phone = driver.phone,
                  address = driver.address,
                  licenseNumber = driver.licenseNumber,
                  aadharNumber = driver.aadharNumber,
                  selfiePhotoUri = newSelfieUri.take(480),
                  documentsUploaded = newDocumentsUploaded.take(480),
                  assignedVehicle = driver.assignedVehicle,
                  vehicleCategory = driver.vehicleCategory,
                  status = driver.status,
                  tripsCompleted = driver.tripsCompleted,
                  earningsTotal = driver.earningsTotal
                )
              },
              onEditVehicle = { vehicle ->
                editingVehicleDetails = vehicle
                showAddVehicleDetailsDialog = true
              },
              onEditVehicleMaintenance = { vehicle ->
                editingVehicleMaintenance = vehicle
                showAddVehicleMaintenanceDialog = true
              },
              onEditCustomer = { customer ->
                editingCustomer = customer
                showAddCustomerDialog = true
              },
              onDeleteCustomer = { customer ->
                if (customer.id.startsWith("booking_cust_")) {
                  val bookingId = customer.id.removePrefix("booking_cust_")
                  viewModel.deleteBooking(bookingId)
                } else {
                  viewModel.deleteCustomer(customer.id)
                }
              },
              onEditTripExpenses = { booking ->
                editingExpenseBooking = booking
              },
              onEditPayment = { payment ->
                editingPaymentRecord = payment
                showAddPaymentDialog = true
              },
              onTogglePaymentRecord = { payment ->
                viewModel.togglePaymentRecordStatus(payment)
              },
              onDeletePaymentRecord = { paymentId ->
                viewModel.deletePaymentRecord(paymentId)
              },
              onDownloadInvoicePdf = { booking ->
                viewModel.openInvoicePdfForBooking(booking)
              },
              subscriptionStatus = subscriptionStatus,
              hasSubscriptionAccess = hasSubscriptionAccess,
              subscriptionGateError = subscriptionGateError,
              companyRegistration = companyRegistration,
              onSaveCompanyRegistration = { registration ->
                val cleanReg = registration.copy(gstin = registration.gstin.trim())
                SubscriptionStore.saveCompanyRegistration(context, currentUserId, cleanReg)
                companyRegistration = cleanReg
                viewModel.updateSystemSettings(
                  agency = cleanReg.companyName,
                  gstin = cleanReg.gstin,
                  gstSlab = cleanReg.defaultGstPercent
                )
                com.example.auth.UserAccountsStore.saveAgencySettings(
                  context = context,
                  userId = currentUserId,
                  agencyName = cleanReg.companyName,
                  agencyGstin = cleanReg.gstin,
                  defaultGstPercent = cleanReg.defaultGstPercent
                )
                viewModel.syncWorkspaceProfileToCloud(
                  agencyName = cleanReg.companyName,
                  agencyGstin = cleanReg.gstin,
                  defaultGstPercent = cleanReg.defaultGstPercent,
                  companyReg = cleanReg,
                  subscription = subscriptionStatus
                )
              },
              onRedeemTrialCoupon = { rawCode ->
                val (newStatus, err) = SubscriptionStore.redeemTrialCoupon(context, currentUserId, rawCode)
                if (newStatus != null) {
                  subscriptionStatus = newStatus
                  subscriptionGateError = null
                  viewModel.syncWorkspaceProfileToCloud(
                    agencyName = agencyName,
                    agencyGstin = agencyGstin,
                    defaultGstPercent = defaultGstPercent,
                    companyReg = companyRegistration,
                    subscription = newStatus
                  )
                  viewModel.selectSection(CrmSection.DASHBOARD)
                }
                err
              },
              onActivateSubscriptionPlan = { planId ->
                val newStatus = SubscriptionStore.activatePlan(context, currentUserId, planId)
                if (newStatus != null) {
                  subscriptionStatus = newStatus
                  subscriptionGateError = null
                  viewModel.syncWorkspaceProfileToCloud(
                    agencyName = agencyName,
                    agencyGstin = agencyGstin,
                    defaultGstPercent = defaultGstPercent,
                    companyReg = companyRegistration,
                    subscription = newStatus
                  )
                  viewModel.selectSection(CrmSection.DASHBOARD)
                }
              },
              onRegisterCompanyAndPay = { registration, planId ->
                val cleanReg = registration.copy(gstin = registration.gstin.trim())
                SubscriptionStore.saveCompanyRegistration(context, currentUserId, cleanReg)
                companyRegistration = cleanReg
                val nextGstin = cleanReg.gstin
                viewModel.updateSystemSettings(
                  agency = cleanReg.companyName,
                  gstin = nextGstin,
                  gstSlab = cleanReg.defaultGstPercent
                )
                com.example.auth.UserAccountsStore.saveAgencySettings(
                  context = context,
                  userId = currentUserId,
                  agencyName = cleanReg.companyName,
                  agencyGstin = nextGstin,
                  defaultGstPercent = cleanReg.defaultGstPercent
                )
                val newStatus = SubscriptionStore.activatePlan(context, currentUserId, planId)
                if (newStatus != null) {
                  subscriptionStatus = newStatus
                  subscriptionGateError = null
                  viewModel.syncWorkspaceProfileToCloud(
                    agencyName = cleanReg.companyName,
                    agencyGstin = nextGstin,
                    defaultGstPercent = cleanReg.defaultGstPercent,
                    companyReg = cleanReg,
                    subscription = newStatus
                  )
                  viewModel.selectSection(CrmSection.DASHBOARD)
                }
              },
              reminderRefreshTick = reminderRefreshTick,
              onTurnOffBookingReminder = { bookingId ->
                BookingReminderManager.turnOffReminderManually(context, bookingId)
                reminderRefreshTick++
              },
              onEnableBookingReminder = { bookingId ->
                BookingReminderManager.enableReminderAgain(context, bookingId)
                reminderRefreshTick++
              },
              onCancelLeadAlarms = { leadId ->
                LeadAlarmManager.cancelAllAlarmsForLead(context, leadId, reason = "Cancelled by user")
                ringingLeadAlarms = LeadAlarmManager.checkDueAlarmsInForeground(context)
                reminderRefreshTick++
              },
              teamUsers = teamUsers,
              onSaveTeamUser = { savedUser, defaultPassword ->
                val isActive = savedUser.status.equals("Active", ignoreCase = true)
                if (defaultPassword.isNotBlank()) {
                  EmailAuthStore.provisionTeamUserAccount(
                    context = context,
                    rawEmail = savedUser.email,
                    defaultPassword = defaultPassword,
                    ownerUserId = currentUserId,
                    role = savedUser.role,
                    isActive = isActive
                  )
                } else {
                  EmailAuthStore.updateTeamUserAccountMetadata(
                    context = context,
                    rawEmail = savedUser.email,
                    role = savedUser.role,
                    isActive = isActive
                  )
                }
                val updated = if (teamUsers.any { it.id == savedUser.id }) {
                  teamUsers.map { if (it.id == savedUser.id) savedUser else it }
                } else {
                  listOf(savedUser) + teamUsers
                }
                teamUsers = updated
                com.example.auth.UserAccountsStore.saveTeamUsers(context, currentUserId, updated)
              },
              onToggleTeamUserStatus = { targetUser ->
                val nextStatus = if (targetUser.status.equals("Active", ignoreCase = true)) "Inactive" else "Active"
                EmailAuthStore.updateTeamUserAccountMetadata(
                  context = context,
                  rawEmail = targetUser.email,
                  isActive = nextStatus.equals("Active", ignoreCase = true)
                )
                val updated = teamUsers.map {
                  if (it.id == targetUser.id) it.copy(status = nextStatus) else it
                }
                teamUsers = updated
                com.example.auth.UserAccountsStore.saveTeamUsers(context, currentUserId, updated)
              },
              onDeleteTeamUser = { targetId ->
                val removed = teamUsers.firstOrNull { it.id == targetId }
                if (removed != null) {
                  EmailAuthStore.removeTeamUserAccount(context, removed.email)
                }
                val updated = teamUsers.filterNot { it.id == targetId }
                teamUsers = updated
                com.example.auth.UserAccountsStore.saveTeamUsers(context, currentUserId, updated)
              }
            )
          }

            Spacer(modifier = Modifier.height(24.dp))
          }
        }

      // Scrim overlay: only composed when the user explicitly opens the sidebar
      AnimatedVisibility(
        visible = isSidebarOpen,
        enter = fadeIn(animationSpec = tween(durationMillis = 200)),
        exit = fadeOut(animationSpec = tween(durationMillis = 180))
      ) {
        Box(
          modifier = Modifier
            .fillMaxSize()
            .background(Color.Black.copy(alpha = 0.45f))
            .semantics { contentDescription = "Close navigation menu" }
            .testTag("sidebar_scrim")
            .clickable(
              interactionSource = remember { MutableInteractionSource() },
              indication = null,
              onClick = { isSidebarOpen = false }
            )
        )
      }

      // Sidebar drawer sheet: never composed or drawn on startup, only slides in when selected
      AnimatedVisibility(
        visible = isSidebarOpen,
        enter = slideInHorizontally(
          initialOffsetX = { -it },
          animationSpec = tween(durationMillis = 240)
        ),
        exit = slideOutHorizontally(
          targetOffsetX = { -it },
          animationSpec = tween(durationMillis = 200)
        ),
        modifier = Modifier.align(Alignment.CenterStart)
      ) {
        Surface(
          color = SidebarNavy,
          shape = RoundedCornerShape(topEnd = 16.dp, bottomEnd = 16.dp),
          shadowElevation = 12.dp,
          modifier = Modifier
            .width(260.dp)
            .fillMaxHeight()
            .testTag("crm_sidebar_drawer")
        ) {
          CrmDarkSidebar(
            selectedSection = effectiveSection,
            driverCount = drivers.size,
            onSelectSection = { section ->
              isSidebarOpen = false
              handleSelectSection(section)
            },
            isAccessLocked = !hasSubscriptionAccess,
            companyName = resolvedCompanyName,
            modifier = Modifier.fillMaxWidth()
          )
        }
      }
    }
  }

  if (showNewBookingDialog) {
    val existingPickupTime = remember(editingBooking) {
      editingBooking?.id?.takeIf { it.isNotBlank() }?.let {
        BookingReminderManager.getReminderForBooking(context, it)?.pickupTime
      }.orEmpty()
    }
    NewBookingDialog(
      defaultDate = viewModel.todayDateString(),
      initialBooking = editingBooking,
      initialPickupTime = existingPickupTime,
      isInvoiceForm = isInvoiceFormMode,
      availableDrivers = drivers,
      availableVehicles = vehicles,
      availableCustomers = customers,
      defaultGstPercent = defaultGstPercent,
      onSelectSection = { viewModel.selectSection(it) },
      onDismiss = {
        showNewBookingDialog = false
        editingBooking = null
        isInvoiceFormMode = false
      },
      onConfirm = { name, compName, custAddr, phone, pickup, drop, tripPkg, cat, vehModel, vehNo, driver, drvPhone, tStat, pStat, chan, base, toll, parking, gst, exp, fuelExp, bataExp, tollExp, parkingExp, otherExp, dist, date, pickupTime ->
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
          val granted = ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.POST_NOTIFICATIONS
          ) == PackageManager.PERMISSION_GRANTED
          if (!granted) {
            runCatching {
              notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
            }
          }
        }
        viewModel.saveBookingDetails(
          existingBooking = editingBooking,
          customerName = name,
          companyName = compName,
          customerAddress = custAddr,
          customerPhone = phone,
          pickupLocation = pickup,
          dropLocation = drop,
          tripPackage = tripPkg,
          vehicleCategory = cat,
          vehicleModel = vehModel,
          vehicleNumber = vehNo,
          driverName = driver,
          driverPhone = drvPhone,
          tripStatus = tStat,
          paymentStatus = pStat,
          paymentChannel = chan,
          baseAmount = base,
          tollCharges = toll,
          parkingCharges = parking,
          gstAmount = gst,
          expenseAmount = exp,
          distanceKm = dist,
          tripDate = date,
          fuelExpense = fuelExp,
          driverBata = bataExp,
          tollExpense = tollExp,
          parkingExpense = parkingExp,
          otherExpense = otherExp,
          pickupTime = pickupTime,
          onSaved = { _ ->
            // Automatic alarms are strictly restricted to leads created via the New Lead Entry Form
            reminderRefreshTick++
          }
        )
        editingBooking = null
        isInvoiceFormMode = false
      }
    )
  }

  if (showAddDriverDialog) {
    AddDriverDialog(
      initialDriver = editingDriver,
      availableVehicles = vehicles,
      onSelectSection = { viewModel.selectSection(it) },
      onDismiss = {
        showAddDriverDialog = false
        editingDriver = null
      },
      onConfirm = { name, phone, address, lic, aadhar, selfieUri, docsUploaded, veh, cat, st, trips, earnings ->
        viewModel.saveDriverDetails(
          existingDriver = editingDriver,
          name = name,
          phone = phone,
          address = address,
          licenseNumber = lic,
          aadharNumber = aadhar,
          selfiePhotoUri = selfieUri,
          documentsUploaded = docsUploaded,
          assignedVehicle = veh,
          vehicleCategory = cat,
          status = st,
          tripsCompleted = trips,
          earningsTotal = earnings
        )
        editingDriver = null
      }
    )
  }

  if (showAddVehicleDetailsDialog) {
    AddVehicleDetailsDialog(
      initialVehicle = editingVehicleDetails,
      onSelectSection = { viewModel.selectSection(it) },
      onDismiss = {
        showAddVehicleDetailsDialog = false
        editingVehicleDetails = null
      },
      onConfirm = { reg, mod, mfgYear, cat, st, cost, srvDate, nextDate, srvKm, runKm, nextKm, partsChanged, ins, insExp, fit, fitExp, pol, polExp, notes ->
        viewModel.saveVehicleDetails(
          existingVehicle = editingVehicleDetails,
          registrationNumber = reg,
          modelName = mod,
          manufacturingYear = mfgYear,
          category = cat,
          status = st,
          maintenanceCost = cost,
          serviceDate = srvDate,
          nextServiceDate = nextDate,
          serviceKilometers = srvKm,
          presentRunningKilometers = runKm,
          nextServiceKilometers = nextKm,
          partsChanged = partsChanged,
          insuranceDetails = ins,
          insuranceExpiryDate = insExp,
          fitnessDetails = fit,
          fitnessExpiryDate = fitExp,
          pollutionDetails = pol,
          pollutionExpiryDate = polExp,
          serviceNotes = notes
        )
        editingVehicleDetails = null
      }
    )
  }

  if (showAddVehicleMaintenanceDialog) {
    AddVehicleMaintenanceDialog(
      initialVehicle = editingVehicleMaintenance,
      availableVehicles = vehicles,
      onSelectSection = { viewModel.selectSection(it) },
      onDismiss = {
        showAddVehicleMaintenanceDialog = false
        editingVehicleMaintenance = null
      },
      onConfirm = { targetVeh, reg, mod, mfgYear, cat, st, cost, srvDate, nextDate, srvKm, runKm, nextKm, partsChanged, ins, insExp, fit, fitExp, pol, polExp, notes ->
        viewModel.saveVehicleDetails(
          existingVehicle = targetVeh,
          registrationNumber = reg,
          modelName = mod,
          manufacturingYear = mfgYear,
          category = cat,
          status = st,
          maintenanceCost = cost,
          serviceDate = srvDate,
          nextServiceDate = nextDate,
          serviceKilometers = srvKm,
          presentRunningKilometers = runKm,
          nextServiceKilometers = nextKm,
          partsChanged = partsChanged,
          insuranceDetails = ins,
          insuranceExpiryDate = insExp,
          fitnessDetails = fit,
          fitnessExpiryDate = fitExp,
          pollutionDetails = pol,
          pollutionExpiryDate = polExp,
          serviceNotes = notes
        )
        editingVehicleMaintenance = null
      }
    )
  }

  if (showGstDownloadDialog) {
    GstTaxPdfDownloadDialog(
      bookings = bookings,
      agencyName = agencyName,
      agencyGstin = agencyGstin,
      defaultGstPercent = defaultGstPercent,
      onDismiss = { showGstDownloadDialog = false },
      onStatusMessage = { msg -> viewModel.showStatusMessage(msg) }
    )
  }

  if (showAddLeadDialog) {
    AddLeadDialog(
      initialLead = editingLead,
      onSelectSection = { viewModel.selectSection(it) },
      onDismiss = {
        showAddLeadDialog = false
        editingLead = null
      },
      onConfirm = { name, phone, custAddr, email, pickup, drop, route, travelDt, tripType, cat, quote, src, status, priority, pax, notes, refName, refPhone, refOrg, comm, commStatus, refNotes ->
        val isCreatingNewLead = editingLead == null
        if (isCreatingNewLead && travelDt.isNotBlank() && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
          val granted = ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.POST_NOTIFICATIONS
          ) == PackageManager.PERMISSION_GRANTED
          if (!granted) {
            runCatching {
              notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
            }
          }
        }
        viewModel.saveLeadDetails(
          existingLead = editingLead,
          clientName = name,
          clientPhone = phone,
          customerAddress = custAddr,
          clientEmail = email,
          pickupLocation = pickup,
          dropLocation = drop,
          routeSummary = route,
          travelDateTime = travelDt,
          tripType = tripType,
          preferredCategory = cat,
          quotedAmount = quote,
          source = src,
          status = status,
          priority = priority,
          passengersCount = pax,
          tripNotes = notes,
          referrerName = refName,
          referrerPhone = refPhone,
          referrerOrganization = refOrg,
          referralCommission = comm,
          commissionStatus = commStatus,
          referenceNotes = refNotes,
          onSaved = { savedLead, isNewLead, dateTimeChanged ->
            if (isNewLead && savedLead.travelDateTime.isNotBlank()) {
              LeadAlarmManager.scheduleAlarmsForNewLead(
                context = context,
                leadId = savedLead.id,
                clientName = savedLead.clientName,
                clientPhone = savedLead.clientPhone,
                pickupLocation = savedLead.pickupLocation,
                dropLocation = savedLead.dropLocation,
                tripType = savedLead.tripType,
                travelDateTime = savedLead.travelDateTime,
                createdViaNewLeadForm = true
              )
              ringingLeadAlarms = LeadAlarmManager.checkDueAlarmsInForeground(context)
              reminderRefreshTick++
            } else if (!isNewLead && dateTimeChanged) {
              LeadAlarmManager.cancelAllAlarmsForLead(
                context = context,
                leadId = savedLead.id,
                reason = "Booking date/time changed",
                removeRecord = false
              )
              ringingLeadAlarms = LeadAlarmManager.checkDueAlarmsInForeground(context)
              reminderRefreshTick++
            }
          }
        )
        editingLead = null
      }
    )
  }

  if (showAddCustomerDialog) {
    AddCustomerDialog(
      initialCustomer = editingCustomer,
      onSelectSection = { viewModel.selectSection(it) },
      onDismiss = {
        showAddCustomerDialog = false
        editingCustomer = null
      },
      onConfirm = { name, address, phone, email, comp, gst, totalBookings, billed, pending ->
        val persistedCustomer = editingCustomer?.takeUnless { it.id.startsWith("booking_cust_") }
        viewModel.saveCustomerDetails(
          existingCustomer = persistedCustomer,
          name = name,
          address = address,
          phone = phone,
          email = email,
          companyName = comp,
          gstin = gst,
          totalBookings = totalBookings,
          totalBilled = billed,
          pendingBalance = pending
        )
        editingCustomer = null
      }
    )
  }

  editingExpenseBooking?.let { targetBooking ->
    TripExpenseEntryDialog(
      booking = targetBooking,
      onSelectSection = { viewModel.selectSection(it) },
      onDismiss = { editingExpenseBooking = null },
      onConfirm = { newExpense, newDistanceKm, fuelExp, bataExp, tollExp, parkingExp, otherExp, notes ->
        viewModel.updateBookingExpenses(
          booking = targetBooking,
          newExpense = newExpense,
          newDistanceKm = newDistanceKm,
          fuelExpense = fuelExp,
          driverBata = bataExp,
          tollExpense = tollExp,
          parkingExpense = parkingExp,
          otherExpense = otherExp,
          expenseNotes = notes
        )
        editingExpenseBooking = null
      }
    )
  }

  if (showAddPaymentDialog) {
    AddPaymentDialog(
      initialPayment = editingPaymentRecord,
      bookings = bookings,
      defaultDate = viewModel.todayDateString(),
      onSelectSection = { viewModel.selectSection(it) },
      onDismiss = {
        showAddPaymentDialog = false
        editingPaymentRecord = null
      },
      onConfirm = { category, notes, amount, paidTo, recipientPhone, channel, status, payDate, refNo, bookingId ->
        viewModel.savePaymentRecord(
          existingPayment = editingPaymentRecord,
          paymentCategory = category,
          paymentNotes = notes,
          amount = amount,
          paidTo = paidTo,
          recipientPhone = recipientPhone,
          paymentChannel = channel,
          paymentStatus = status,
          paymentDate = payDate,
          referenceNumber = refNo,
          bookingId = bookingId
        )
        editingPaymentRecord = null
      }
    )
  }

  inspectedKpiSpec?.let { spec ->
    KpiDetailsDialog(
      spec = spec,
      onDismiss = { inspectedKpiSpec = null },
      onOpenSection = { viewModel.selectSection(it) }
    )
  }

  latestInvoiceBooking?.let { invoiceBooking ->
    InvoicePdfGeneratedDialog(
      booking = invoiceBooking,
      agencyName = agencyName,
      agencyGstin = agencyGstin,
      gstPercent = defaultGstPercent,
      invoicePrefix = companyRegistration?.invoicePrefix?.ifBlank { "INV" } ?: "INV",
      companyLogoPath = companyRegistration?.companyLogoPath.orEmpty(),
      onEditInvoice = {
        editingBooking = invoiceBooking
        isInvoiceFormMode = true
        showNewBookingDialog = true
      },
      onDismiss = { viewModel.dismissInvoicePdfDialog() },
      onStatusMessage = { msg -> viewModel.showStatusMessage(msg) }
    )
  }
}
