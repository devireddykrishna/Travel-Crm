package com.example.ui.components

import android.annotation.SuppressLint
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.print.PrintAttributes
import android.print.PrintManager
import android.provider.MediaStore
import android.util.Base64
import android.view.View
import android.webkit.CookieManager
import android.webkit.DownloadListener
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.OpenInNew
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Download
import androidx.compose.material.icons.filled.FolderZip
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.Language
import androidx.compose.material.icons.filled.Share
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.core.content.FileProvider
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.R
import com.example.ui.theme.CardBorder
import com.example.ui.theme.KpiAmberBg
import com.example.ui.theme.KpiAmberIcon
import com.example.ui.theme.KpiBlueBg
import com.example.ui.theme.KpiBlueIcon
import com.example.ui.theme.KpiGreenBg
import com.example.ui.theme.KpiGreenIcon
import com.example.ui.theme.NewBookingGreen
import com.example.ui.theme.SidebarActiveBlue
import com.example.ui.theme.SidebarNavy
import com.example.ui.theme.TextPrimaryDark
import com.example.ui.theme.TextSecondarySlate
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLDecoder
import java.util.Locale
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

/**
 * Startup authentication gate state for the embedded Travel CRM WebView.
 * Always starts as INITIALIZING so neither Login Screen nor Dashboard flashes
 * before the persisted localStorage / Firebase Auth session finishes restoring.
 */
sealed class StartupAuthState {
  data object INITIALIZING : StartupAuthState()
  data object AUTHENTICATED : StartupAuthState()
  data object UNAUTHENTICATED : StartupAuthState()
  data class ERROR(val message: String) : StartupAuthState()
}

class StartupAuthViewModel : ViewModel() {
  private val _authState = MutableStateFlow<StartupAuthState>(StartupAuthState.INITIALIZING)
  val authState: StateFlow<StartupAuthState> = _authState.asStateFlow()

  private var startupResolved = false

  fun markAuthenticated() {
    if (startupResolved) return
    startupResolved = true
    _authState.value = StartupAuthState.AUTHENTICATED
  }

  fun markUnauthenticated() {
    if (startupResolved) return
    startupResolved = true
    _authState.value = StartupAuthState.UNAUTHENTICATED
  }

  fun markError(message: String) {
    if (startupResolved) return
    _authState.value = StartupAuthState.ERROR(message)
  }

  fun retryInitialization() {
    startupResolved = false
    _authState.value = StartupAuthState.INITIALIZING
  }
}

@Composable
private fun TravelCrmStartupSplashScreen(
  authState: StartupAuthState,
  onRetry: () -> Unit,
) {
  Box(
    modifier = Modifier
      .fillMaxSize()
      .background(
        brush = Brush.verticalGradient(
          colors = listOf(SidebarNavy, Color(0xFF0A3FA6), Color(0xFF4A1382))
        )
      ),
    contentAlignment = Alignment.Center
  ) {
    Column(
      horizontalAlignment = Alignment.CenterHorizontally,
      verticalArrangement = Arrangement.spacedBy(16.dp),
      modifier = Modifier.padding(horizontal = 32.dp)
    ) {
      Surface(
        shape = RoundedCornerShape(24.dp),
        color = Color.White,
        shadowElevation = 10.dp,
        modifier = Modifier.size(92.dp)
      ) {
        Image(
          painter = painterResource(id = R.drawable.taxi_invoice_logo),
          contentDescription = "Travel CRM Logo",
          contentScale = ContentScale.Fit,
          modifier = Modifier
            .fillMaxSize()
            .padding(12.dp)
        )
      }

      Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(4.dp)
      ) {
        Text(
          text = "Travel CRM",
          color = Color.White,
          fontSize = 26.sp,
          fontWeight = FontWeight.ExtraBold
        )
        Text(
          text = "Fleet Command Center",
          color = Color(0xFFBAE6FD),
          fontSize = 13.sp,
          fontWeight = FontWeight.SemiBold
        )
      }

      Spacer(modifier = Modifier.height(6.dp))

      if (authState is StartupAuthState.ERROR) {
        Text(
          text = authState.message,
          color = Color(0xFFFECACA),
          fontSize = 13.sp,
          fontWeight = FontWeight.Medium,
          textAlign = TextAlign.Center
        )
        Spacer(modifier = Modifier.height(4.dp))
        Button(
          onClick = onRetry,
          colors = ButtonDefaults.buttonColors(containerColor = Color.White),
          shape = RoundedCornerShape(10.dp)
        ) {
          Text(
            text = "Retry",
            color = SidebarNavy,
            fontWeight = FontWeight.Bold
          )
        }
      } else {
        CircularProgressIndicator(
          color = Color.White,
          trackColor = Color.White.copy(alpha = 0.25f),
          strokeWidth = 3.dp,
          modifier = Modifier.size(30.dp)
        )
      }
    }
  }
}

const val GITHUB_REPO_SLUG = "devireddykrishna/Travel-Crm"
const val GITHUB_DIRECT_APK_URL = "https://github.com/devireddykrishna/Travel-Crm/releases/latest/download/FleetCRM-debug.apk"
const val GITHUB_RELEASES_PAGE_URL = "https://github.com/devireddykrishna/Travel-Crm/releases"
const val GITHUB_ACTIONS_PAGE_URL = "https://github.com/devireddykrishna/Travel-Crm/actions"

val WEBSITE_ASSET_FILES = listOf(
  "index.html" to "text/html",
  "styles.css" to "text/css",
  "app.js" to "application/javascript",
  "sync-core.js" to "application/javascript",
  "firebase-sync.js" to "application/javascript",
  "sw.js" to "application/javascript",
  "assets/login-fleet-hero.jpg" to "image/jpeg",
  "README.md" to "text/markdown"
)

private fun buildWebsiteZipBytes(context: Context): ByteArray {
  val baos = ByteArrayOutputStream()
  ZipOutputStream(baos).use { zipOut ->
    for ((fileName, _) in WEBSITE_ASSET_FILES) {
      val stream = LocalCrmWebServer.openWebsiteAsset(context, fileName) ?: continue
      stream.use { inStream ->
        val entry = ZipEntry("travel-crm-website/$fileName")
        zipOut.putNextEntry(entry)
        inStream.copyTo(zipOut)
        zipOut.closeEntry()
      }
    }
  }
  return baos.toByteArray()
}

private fun saveBytesToDownloads(
  context: Context,
  rawFileName: String,
  mimeType: String,
  bytes: ByteArray
): String {
  val safeName = rawFileName
    .substringAfterLast('/')
    .substringAfterLast('\\')
    .replace(Regex("[^a-zA-Z0-9._-]"), "_")
    .ifBlank { "fleetcrm-download.bin" }
  val resolvedMime = mimeType.ifBlank { "application/octet-stream" }

  if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
    val resolver = context.contentResolver
    val values = ContentValues().apply {
      put(MediaStore.Downloads.DISPLAY_NAME, safeName)
      put(MediaStore.Downloads.MIME_TYPE, resolvedMime)
      put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
      put(MediaStore.Downloads.IS_PENDING, 1)
    }
    val uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
      ?: error("Unable to create $safeName in Downloads")
    resolver.openOutputStream(uri)?.use { out ->
      out.write(bytes)
    }
    values.clear()
    values.put(MediaStore.Downloads.IS_PENDING, 0)
    resolver.update(uri, values, null, null)
  } else {
    val downloadsDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
    downloadsDir.mkdirs()
    val outFile = File(downloadsDir, safeName)
    outFile.writeBytes(bytes)
  }
  return safeName
}

private fun saveDataUrlToDownloads(
  context: Context,
  dataUrl: String,
  suggestedName: String,
  fallbackMime: String
): Result<String> = runCatching {
  val commaIndex = dataUrl.indexOf(',')
  require(commaIndex > 0) { "Invalid data URL" }
  val header = dataUrl.substring(5, commaIndex)
  val payload = dataUrl.substring(commaIndex + 1)
  val isBase64 = header.contains(";base64", ignoreCase = true)
  val parsedMime = header.substringBefore(';').ifBlank { fallbackMime }
  val bytes = if (isBase64) {
    Base64.decode(payload, Base64.DEFAULT)
  } else {
    URLDecoder.decode(payload, "UTF-8").toByteArray(Charsets.UTF_8)
  }
  saveBytesToDownloads(context, suggestedName, parsedMime, bytes)
}

/**
 * Directly saves both `Downloads/travel-crm-website.zip` AND the unzipped folder
 * `Downloads/travel-crm-website/` (including JS modules and assets/) into the
 * device's public Downloads folder on Android 10+ (API 29+) and legacy devices.
 */
suspend fun directDownloadWebsiteFolderToDownloads(context: Context): Result<String> = withContext(Dispatchers.IO) {
  runCatching {
    val zipBytes = buildWebsiteZipBytes(context)

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      val resolver = context.contentResolver

      // 1. Save travel-crm-website.zip into Downloads/
      val zipValues = ContentValues().apply {
        put(MediaStore.Downloads.DISPLAY_NAME, "travel-crm-website.zip")
        put(MediaStore.Downloads.MIME_TYPE, "application/zip")
        put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
        put(MediaStore.Downloads.IS_PENDING, 1)
      }
      val zipUri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, zipValues)
        ?: error("Unable to create travel-crm-website.zip in Downloads")
      resolver.openOutputStream(zipUri)?.use { out ->
        out.write(zipBytes)
      }
      zipValues.clear()
      zipValues.put(MediaStore.Downloads.IS_PENDING, 0)
      resolver.update(zipUri, zipValues, null, null)

      // 2. Also save individual files directly inside Downloads/travel-crm-website/ (including subdirectories)
      for ((fileName, mimeType) in WEBSITE_ASSET_FILES) {
        val inputStream = LocalCrmWebServer.openWebsiteAsset(context, fileName) ?: continue
        val subDir = if (fileName.contains('/')) fileName.substringBeforeLast('/') else ""
        val displayName = fileName.substringAfterLast('/')
        val relativePath = if (subDir.isNotEmpty()) {
          "${Environment.DIRECTORY_DOWNLOADS}/travel-crm-website/$subDir"
        } else {
          "${Environment.DIRECTORY_DOWNLOADS}/travel-crm-website"
        }
        val fileValues = ContentValues().apply {
          put(MediaStore.Downloads.DISPLAY_NAME, displayName)
          put(MediaStore.Downloads.MIME_TYPE, mimeType)
          put(MediaStore.Downloads.RELATIVE_PATH, relativePath)
          put(MediaStore.Downloads.IS_PENDING, 1)
        }
        val fileUri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, fileValues)
        if (fileUri != null) {
          resolver.openOutputStream(fileUri)?.use { out ->
            inputStream.use { input -> input.copyTo(out) }
          }
          fileValues.clear()
          fileValues.put(MediaStore.Downloads.IS_PENDING, 0)
          resolver.update(fileUri, fileValues, null, null)
        } else {
          inputStream.close()
        }
      }
      "Saved directly to Downloads/travel-crm-website/ and Downloads/travel-crm-website.zip!"
    } else {
      val downloadsDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
      val targetFolder = File(downloadsDir, "travel-crm-website").apply { mkdirs() }
      val zipFile = File(downloadsDir, "travel-crm-website.zip")
      zipFile.writeBytes(zipBytes)
      for ((fileName, _) in WEBSITE_ASSET_FILES) {
        val inputStream = LocalCrmWebServer.openWebsiteAsset(context, fileName) ?: continue
        val outFile = File(targetFolder, fileName)
        outFile.parentFile?.mkdirs()
        inputStream.use { input ->
          outFile.outputStream().use { output -> input.copyTo(output) }
        }
      }
      "Saved directly to Downloads/travel-crm-website/ and Downloads/travel-crm-website.zip!"
    }
  }
}

suspend fun exportWebsiteZipToUri(context: Context, destUri: Uri): Result<Long> = withContext(Dispatchers.IO) {
  runCatching {
    val zipBytes = buildWebsiteZipBytes(context)
    context.contentResolver.openOutputStream(destUri)?.use { rawOut ->
      rawOut.write(zipBytes)
    } ?: error("Unable to open destination stream")
    zipBytes.size.toLong()
  }
}

suspend fun shareWebsiteZipFile(context: Context): Result<Unit> = withContext(Dispatchers.IO) {
  runCatching {
    val cacheDir = File(context.cacheDir, "apks").apply { mkdirs() }
    val zipFile = File(cacheDir, "travel-crm-website.zip")
    FileOutputStream(zipFile).use { out ->
      out.write(buildWebsiteZipBytes(context))
    }
    val uri = FileProvider.getUriForFile(
      context,
      "${context.packageName}.fileprovider",
      zipFile
    )
    withContext(Dispatchers.Main) {
      val shareIntent = Intent(Intent.ACTION_SEND).apply {
        type = "application/zip"
        putExtra(Intent.EXTRA_STREAM, uri)
        putExtra(Intent.EXTRA_SUBJECT, "travel-crm-website.zip")
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
      }
      context.startActivity(Intent.createChooser(shareIntent, "Save or Share travel-crm-website.zip"))
    }
  }
}

suspend fun copyInstalledApkToUri(context: Context, destUri: Uri): Result<Long> = withContext(Dispatchers.IO) {
  runCatching {
    val sourceApk = File(context.applicationInfo.sourceDir)
    var bytesCopied = 0L
    context.contentResolver.openOutputStream(destUri)?.use { outStream ->
      sourceApk.inputStream().use { inStream ->
        bytesCopied = inStream.copyTo(outStream)
      }
    } ?: error("Unable to open destination file stream")
    bytesCopied
  }
}

suspend fun shareInstalledApkFile(context: Context): Result<Unit> = withContext(Dispatchers.IO) {
  runCatching {
    val sourceApk = File(context.applicationInfo.sourceDir)
    val cacheApkDir = File(context.cacheDir, "apks").apply { mkdirs() }
    val exportedApk = File(cacheApkDir, "FleetCRM-debug.apk")
    sourceApk.copyTo(exportedApk, overwrite = true)

    val uri = FileProvider.getUriForFile(
      context,
      "${context.packageName}.fileprovider",
      exportedApk
    )
    withContext(Dispatchers.Main) {
      val shareIntent = Intent(Intent.ACTION_SEND).apply {
        type = "application/vnd.android.package-archive"
        putExtra(Intent.EXTRA_STREAM, uri)
        putExtra(Intent.EXTRA_SUBJECT, "FleetCRM-debug.apk")
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
      }
      context.startActivity(Intent.createChooser(shareIntent, "Save or Share FleetCRM-debug.apk"))
    }
  }
}

private suspend fun checkGitHubReleaseAvailable(): Boolean = withContext(Dispatchers.IO) {
  try {
    val url = URL("https://api.github.com/repos/$GITHUB_REPO_SLUG/releases/latest")
    val conn = (url.openConnection() as HttpURLConnection).apply {
      requestMethod = "GET"
      connectTimeout = 4000
      readTimeout = 4000
      setRequestProperty("Accept", "application/vnd.github+json")
    }
    val code = conn.responseCode
    val body = if (code == 200) conn.inputStream.bufferedReader().use { it.readText() } else ""
    conn.disconnect()
    code == 200 && body.contains("FleetCRM-debug.apk")
  } catch (e: Exception) {
    false
  }
}

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun EmbeddedWebPagePreviewScreen(
  activeMobile: String,
  onSwitchToAndroidApp: () -> Unit,
  onOpenDownloadDialog: () -> Unit,
  fullScreenMode: Boolean = false,
  autoLogin: Boolean = false,
) {
  val context = LocalContext.current
  val scope = rememberCoroutineScope()
  val startupAuthViewModel: StartupAuthViewModel = viewModel()
  val startupAuthState by startupAuthViewModel.authState.collectAsState()
  val isAuthSettled = startupAuthState is StartupAuthState.AUTHENTICATED || startupAuthState is StartupAuthState.UNAUTHENTICATED
  var statusToast by remember { mutableStateOf<String?>(null) }
  var webViewRef by remember { mutableStateOf<WebView?>(null) }
  var activeQuickTab by remember { mutableStateOf("BOOKING_HISTORY") }
  var isDesktopChromeMode by remember { mutableStateOf(false) }
  var hasRunInitialAuth by remember { mutableStateOf(false) }
  var pendingFileCallback by remember { mutableStateOf<ValueCallback<Array<Uri>>?>(null) }

  val fileChooserLauncher = rememberLauncherForActivityResult(
    contract = ActivityResultContracts.StartActivityForResult()
  ) { result ->
    val callback = pendingFileCallback
    pendingFileCallback = null
    if (callback != null) {
      val uris = WebChromeClient.FileChooserParams.parseResult(result.resultCode, result.data)
      callback.onReceiveValue(uris)
    }
  }

  DisposableEffect(Unit) {
    onDispose {
      runCatching { CookieManager.getInstance().flush() }
      pendingFileCallback?.onReceiveValue(null)
      pendingFileCallback = null
      webViewRef?.apply {
        stopLoading()
        removeJavascriptInterface("FleetCrmAndroid")
        destroy()
      }
      webViewRef = null
    }
  }

  // Safety fallback only for pending expired/unreachable Firebase sessions so the Splash Screen
  // never spins indefinitely. Automatically cancelled as soon as auth resolves.
  LaunchedEffect(startupAuthState) {
    if (startupAuthState is StartupAuthState.INITIALIZING) {
      delay(8000L)
      val wv = webViewRef
      if (wv != null && startupAuthViewModel.authState.value is StartupAuthState.INITIALIZING) {
        wv.evaluateJavascript(
          "(function(){var a=document.getElementById('app-view');return (a&&window.getComputedStyle(a).display!=='none')?'AUTHENTICATED':'UNAUTHENTICATED';})();"
        ) { result ->
          val cleaned = result?.trim('"')
          if (cleaned == "AUTHENTICATED") {
            startupAuthViewModel.markAuthenticated()
          } else {
            startupAuthViewModel.markUnauthenticated()
          }
        }
      }
    }
  }

  BackHandler(enabled = fullScreenMode && isAuthSettled && webViewRef?.canGoBack() == true) {
    webViewRef?.goBack()
  }

  LaunchedEffect(Unit) {
    if (!fullScreenMode) {
      LocalCrmWebServer.ensureStarted(context)
    }
  }

  val quickSections = listOf(
    "BOOKING_HISTORY" to "Booking Form",
    "DASHBOARD" to "Dashboard",
    "INVOICES_BILLING" to "Invoice Form",
    "GST_TAX" to "GST Select Tab",
    "VEHICLES_MAINTENANCE" to "Vehicles Form",
    "DRIVER_ROSTER" to "Driver Form",
    "TRIP_EXPENSES" to "Trips & Expenses",
    "PAYMENTS" to "Payments",
    "LEADS" to "Leads Form",
    "CUSTOMERS_ACCOUNTS" to "Customer Form",
    "REPORTS_EXPORT" to "Reports",
    "ACCOUNTS" to "Accounts",
    "SYSTEM_SETTINGS" to "Settings & GST",
    "LOGIN" to "Login Page"
  )

  val chromeAddressUrl = remember(activeQuickTab) {
    val slug = activeQuickTab.lowercase(Locale.US).replace('_', '-')
    "https://fleetcrm.travel/$slug"
  }

  fun jsEscapeSingleQuoted(value: String): String {
    return value
      .replace("\\", "\\\\")
      .replace("'", "\\'")
      .replace("\n", "")
      .replace("\r", "")
  }

  // Android-app-only form layout override (leaves public/ website source and assets 100% untouched).
  val androidSingleColFormsCss = listOf(
    "body:not(.desktop-webpage-mode) .cbf-grid-2,",
    "body:not(.desktop-webpage-mode) .cbf-grid-3,",
    "body:not(.desktop-webpage-mode) .cbf-grid-4,",
    "body:not(.desktop-webpage-mode) .cbf-grid-5,",
    "body:not(.desktop-webpage-mode) .step-card-body,",
    "body:not(.desktop-webpage-mode) .steps-side-by-side-grid,",
    "body:not(.desktop-webpage-mode) .vm-doc-form-grid,",
    "body:not(.desktop-webpage-mode) .ati-driver-docs-grid,",
    "body:not(.desktop-webpage-mode) .acct-modal-grid,",
    "body:not(.desktop-webpage-mode) .bh-date-custom-grid,",
    "body:not(.desktop-webpage-mode) .te-date-custom-grid,",
    "body:not(.desktop-webpage-mode) .ati-info-grid,",
    "body:not(.desktop-webpage-mode) .ati-summary-grid,",
    "body:not(.desktop-webpage-mode) form [style*=\"grid-template-columns\"],",
    "body:not(.desktop-webpage-mode) .crm-form-modal [style*=\"grid-template-columns\"],",
    "body:not(.desktop-webpage-mode) .modal-body-scroll [style*=\"grid-template-columns\"],",
    "body:not(.desktop-webpage-mode) .cbf-lead-section-block [style*=\"grid-template-columns\"],",
    "body:not(.desktop-webpage-mode) .step-card [style*=\"grid-template-columns\"],",
    "body:not(.desktop-webpage-mode) .acct-modal [style*=\"grid-template-columns\"] {",
    "  display: grid !important;",
    "  grid-template-columns: 1fr !important;",
    "  row-gap: 14px !important;",
    "  column-gap: 0 !important;",
    "  width: 100% !important;",
    "  max-width: 100% !important;",
    "  align-items: stretch !important;",
    "}",
    "body:not(.desktop-webpage-mode) .cbf-grid-2 > *,",
    "body:not(.desktop-webpage-mode) .cbf-grid-3 > *,",
    "body:not(.desktop-webpage-mode) .cbf-grid-4 > *,",
    "body:not(.desktop-webpage-mode) .cbf-grid-5 > *,",
    "body:not(.desktop-webpage-mode) .step-card-body > *,",
    "body:not(.desktop-webpage-mode) .steps-side-by-side-grid > *,",
    "body:not(.desktop-webpage-mode) .vm-doc-form-grid > *,",
    "body:not(.desktop-webpage-mode) .ati-driver-docs-grid > *,",
    "body:not(.desktop-webpage-mode) .acct-modal-grid > *,",
    "body:not(.desktop-webpage-mode) .bh-date-custom-grid > *,",
    "body:not(.desktop-webpage-mode) .te-date-custom-grid > *,",
    "body:not(.desktop-webpage-mode) .ati-info-grid > *,",
    "body:not(.desktop-webpage-mode) .ati-summary-grid > *,",
    "body:not(.desktop-webpage-mode) form [style*=\"grid-template-columns\"] > *,",
    "body:not(.desktop-webpage-mode) .crm-form-modal [style*=\"grid-template-columns\"] > *,",
    "body:not(.desktop-webpage-mode) .modal-body-scroll [style*=\"grid-template-columns\"] > *,",
    "body:not(.desktop-webpage-mode) .step-card [style*=\"grid-template-columns\"] > *,",
    "body:not(.desktop-webpage-mode) .acct-modal [style*=\"grid-template-columns\"] > * {",
    "  grid-column: 1 / -1 !important;",
    "  width: 100% !important;",
    "  max-width: 100% !important;",
    "  min-width: 0 !important;",
    "  box-sizing: border-box !important;",
    "}",
    "body:not(.desktop-webpage-mode) .field-group {",
    "  display: flex !important;",
    "  flex-direction: column !important;",
    "  width: 100% !important;",
    "  min-width: 0 !important;",
    "}",
    "body:not(.desktop-webpage-mode) .cbf-label,",
    "body:not(.desktop-webpage-mode) .field-label,",
    "body:not(.desktop-webpage-mode) .vm-field-lbl {",
    "  display: flex !important;",
    "  width: 100% !important;",
    "  margin-bottom: 6px !important;",
    "}",
    "body:not(.desktop-webpage-mode) .cbf-input-wrap,",
    "body:not(.desktop-webpage-mode) .cbf-textarea-wrap {",
    "  width: 100% !important;",
    "  max-width: 100% !important;",
    "  min-width: 0 !important;",
    "  box-sizing: border-box !important;",
    "}",
    "body:not(.desktop-webpage-mode) .cbf-input-wrap input:not([type=\"checkbox\"]):not([type=\"radio\"]),",
    "body:not(.desktop-webpage-mode) .cbf-input-wrap select,",
    "body:not(.desktop-webpage-mode) .cbf-textarea-wrap textarea {",
    "  flex: 1 1 auto !important;",
    "  width: 100% !important;",
    "  min-width: 0 !important;",
    "  box-sizing: border-box !important;",
    "}",
    "body:not(.desktop-webpage-mode) .field-group input:not([type=\"checkbox\"]):not([type=\"radio\"]):not([type=\"hidden\"]),",
    "body:not(.desktop-webpage-mode) .field-group select,",
    "body:not(.desktop-webpage-mode) .field-group textarea,",
    "body:not(.desktop-webpage-mode) .acct-modal-grid input:not([type=\"checkbox\"]):not([type=\"radio\"]):not([type=\"hidden\"]),",
    "body:not(.desktop-webpage-mode) .acct-modal-grid select,",
    "body:not(.desktop-webpage-mode) .acct-modal-grid textarea,",
    "body:not(.desktop-webpage-mode) .vm-doc-form-grid input:not([type=\"checkbox\"]):not([type=\"radio\"]):not([type=\"hidden\"]),",
    "body:not(.desktop-webpage-mode) .vm-doc-form-grid select,",
    "body:not(.desktop-webpage-mode) .vm-doc-form-grid textarea,",
    "body:not(.desktop-webpage-mode) .crm-form-modal .input-box,",
    "body:not(.desktop-webpage-mode) .crm-form-modal .select-box,",
    "body:not(.desktop-webpage-mode) .crm-form-modal .textarea-box {",
    "  width: 100% !important;",
    "  max-width: 100% !important;",
    "  min-width: 0 !important;",
    "  box-sizing: border-box !important;",
    "}",
    "body:not(.desktop-webpage-mode) #revenue-performance-report {",
    "  display: none !important;",
    "}"
  ).joinToString(" ")

  fun applyViewportMode(wv: WebView?, desktop: Boolean) {
    wv ?: return
    wv.settings.loadWithOverviewMode = desktop
    wv.settings.builtInZoomControls = desktop
    wv.settings.displayZoomControls = false
    wv.isHorizontalScrollBarEnabled = desktop
    val escapedFormCss = jsEscapeSingleQuoted(androidSingleColFormsCss)
    val js = if (desktop) {
      """
        (function(){
          var m = document.getElementById('crm-viewport-meta');
          if(m){ m.setAttribute('content', 'width=1080, initial-scale=0.35, minimum-scale=0.25, maximum-scale=2.0, user-scalable=yes'); }
          document.body.classList.add('desktop-webpage-mode');
          var s = document.getElementById('android-single-col-forms');
          if(s && s.parentNode){ s.parentNode.removeChild(s); }
          if(typeof closeMobileSidebar==='function'){ closeMobileSidebar(); }
        })();
      """.trimIndent()
    } else {
      """
        (function(){
          var m = document.getElementById('crm-viewport-meta');
          if(m){ m.setAttribute('content', 'width=device-width, initial-scale=1.0'); }
          document.body.classList.remove('desktop-webpage-mode');
          var s = document.getElementById('android-single-col-forms');
          if(!s){
            s = document.createElement('style');
            s.id = 'android-single-col-forms';
            (document.head || document.documentElement).appendChild(s);
          }
          s.textContent = '$escapedFormCss';
          window.scrollTo(0, 0);
        })();
      """.trimIndent()
    }
    wv.evaluateJavascript(js, null)
  }

  fun jumpToWebsiteSection(sectionId: String) {
    activeQuickTab = sectionId
    val escapedUser = jsEscapeSingleQuoted(activeMobile.ifBlank { "9999999999" })
    val escapedSection = jsEscapeSingleQuoted(sectionId)
    val wv = webViewRef ?: return
    if (sectionId == "LOGIN") {
      wv.evaluateJavascript(
        "if(typeof signOutAccount==='function'){signOutAccount();}else if(typeof signOutMobile==='function'){signOutMobile();}",
        null
      )
    } else {
      val js = if (autoLogin) {
        """
          (function(){
            if(typeof getAccounts==='function'){
              var acc = getAccounts();
              if(!acc['$escapedUser']){ acc['$escapedUser'] = {password:'1234'}; saveAccounts(acc); }
              var loggedIn = (typeof state!=='undefined' && (state.activeEmail || state.activeMobile));
              if(!loggedIn){
                if(typeof completeAccountLogin==='function'){ completeAccountLogin('$escapedUser', 'email'); }
                else if(typeof completeMobileLogin==='function'){ completeMobileLogin('$escapedUser'); }
              }
              if(typeof selectSection==='function'){ selectSection('$escapedSection'); }
              window.scrollTo(0, 0);
            }
          })();
        """.trimIndent()
      } else {
        """
          (function(){
            var loggedIn = (typeof state!=='undefined' && (state.activeEmail || state.activeMobile));
            if(loggedIn && typeof selectSection==='function'){
              selectSection('$escapedSection');
              window.scrollTo(0, 0);
            }
          })();
        """.trimIndent()
      }
      wv.evaluateJavascript(js, null)
    }
  }

  Column(modifier = Modifier.fillMaxSize().background(if (fullScreenMode) SidebarNavy else Color(0xFFDEE1E6))) {
    if (!fullScreenMode) {
    // 1. GOOGLE CHROME TAB STRIP BAR
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .background(Color(0xFFDEE1E6))
        .padding(start = 8.dp, end = 8.dp, top = 6.dp),
      verticalAlignment = Alignment.Bottom,
      horizontalArrangement = Arrangement.SpaceBetween
    ) {
      // Active Chrome Tab
      Surface(
        color = Color.White,
        shape = RoundedCornerShape(topStart = 12.dp, topEnd = 12.dp),
        modifier = Modifier.weight(1f)
      ) {
        Row(
          modifier = Modifier.padding(horizontal = 10.dp, vertical = 7.dp),
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.SpaceBetween
        ) {
          Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.weight(1f)
          ) {
            Icon(
              imageVector = Icons.Default.Language,
              contentDescription = null,
              tint = SidebarActiveBlue,
              modifier = Modifier.size(16.dp)
            )
            Spacer(modifier = Modifier.width(6.dp))
            Text(
              text = "Chrome — FleetCRM Travel Website",
              color = TextPrimaryDark,
              fontSize = 11.5.sp,
              fontWeight = FontWeight.ExtraBold,
              maxLines = 1
            )
          }
        }
      }

      Spacer(modifier = Modifier.width(6.dp))

      // Top-right Chrome Bar Actions: Open in External Chrome + Switch to Android App
      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(4.dp),
        modifier = Modifier.padding(bottom = 4.dp)
      ) {
        Button(
          onClick = { LocalCrmWebServer.openInChrome(context) },
          colors = ButtonDefaults.buttonColors(
            containerColor = SidebarActiveBlue,
            contentColor = Color.White
          ),
          contentPadding = PaddingValues(horizontal = 8.dp, vertical = 4.dp),
          shape = RoundedCornerShape(8.dp),
          modifier = Modifier
            .height(28.dp)
            .testTag("open_in_chrome_button")
        ) {
          Icon(Icons.AutoMirrored.Filled.OpenInNew, contentDescription = null, modifier = Modifier.size(12.dp))
          Spacer(modifier = Modifier.width(3.dp))
          Text("Chrome", fontSize = 10.5.sp, fontWeight = FontWeight.ExtraBold)
        }

        Button(
          onClick = onSwitchToAndroidApp,
          colors = ButtonDefaults.buttonColors(
            containerColor = SidebarNavy,
            contentColor = Color.White
          ),
          contentPadding = PaddingValues(horizontal = 8.dp, vertical = 4.dp),
          shape = RoundedCornerShape(8.dp),
          modifier = Modifier
            .height(28.dp)
            .testTag("switch_to_android_app_button")
        ) {
          Text("App View", fontSize = 10.5.sp, fontWeight = FontWeight.ExtraBold)
        }
      }
    }

    // 2. GOOGLE CHROME OMNIBOX / ADDRESS BAR
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .background(Color.White)
        .padding(horizontal = 8.dp, vertical = 6.dp),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.spacedBy(6.dp)
    ) {
      // Chrome Omnibox URL Pill
      Surface(
        color = Color(0xFFF1F3F4),
        shape = RoundedCornerShape(20.dp),
        border = BorderStroke(1.dp, Color(0xFFDADCE0)),
        modifier = Modifier.weight(1f)
      ) {
        Row(
          modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
          verticalAlignment = Alignment.CenterVertically
        ) {
          Text(
            text = "🔒",
            fontSize = 11.sp
          )
          Spacer(modifier = Modifier.width(5.dp))
          Text(
            text = statusToast ?: chromeAddressUrl,
            color = if (statusToast != null) KpiGreenIcon else TextPrimaryDark,
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold,
            maxLines = 1
          )
        }
      }

      // Desktop Webpage / Mobile Fit Toggle inside Chrome Toolbar
      OutlinedButton(
        onClick = {
          isDesktopChromeMode = !isDesktopChromeMode
          applyViewportMode(webViewRef, isDesktopChromeMode)
        },
        contentPadding = PaddingValues(horizontal = 8.dp, vertical = 4.dp),
        shape = RoundedCornerShape(8.dp),
        border = BorderStroke(1.dp, if (isDesktopChromeMode) SidebarActiveBlue else Color(0xFFCBD5E1)),
        modifier = Modifier.height(30.dp)
      ) {
        Text(
          text = if (isDesktopChromeMode) "🖥 Desktop" else "📱 Full Width",
          color = SidebarActiveBlue,
          fontSize = 10.5.sp,
          fontWeight = FontWeight.ExtraBold
        )
      }

      // Direct ZIP Download Button inside Chrome Toolbar
      Button(
        onClick = {
          scope.launch {
            directDownloadWebsiteFolderToDownloads(context).fold(
              onSuccess = { msg -> statusToast = msg },
              onFailure = { onOpenDownloadDialog() }
            )
          }
        },
        colors = ButtonDefaults.buttonColors(
          containerColor = NewBookingGreen,
          contentColor = Color.White
        ),
        contentPadding = PaddingValues(horizontal = 8.dp, vertical = 4.dp),
        shape = RoundedCornerShape(8.dp),
        modifier = Modifier
          .height(30.dp)
          .testTag("top_bar_direct_download_zip_button")
      ) {
        Icon(Icons.Default.Download, contentDescription = null, modifier = Modifier.size(13.dp))
        Spacer(modifier = Modifier.width(3.dp))
        Text("ZIP", fontSize = 10.5.sp, fontWeight = FontWeight.ExtraBold)
      }
    }

    // 3. CHROME BOOKMARKS BAR (1-Tap Jump to Any Website Section & Expanded Form)
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .background(Color(0xFFF8FAFC))
        .border(BorderStroke(0.5.dp, Color(0xFFE2E8F0)))
        .padding(horizontal = 8.dp, vertical = 5.dp),
      verticalAlignment = Alignment.CenterVertically
    ) {
      androidx.compose.foundation.lazy.LazyRow(
        horizontalArrangement = Arrangement.spacedBy(6.dp),
        modifier = Modifier.fillMaxWidth()
      ) {
        items(quickSections.size) { index ->
          val (secId, label) = quickSections[index]
          val isSelected = activeQuickTab == secId
          Surface(
            color = if (isSelected) SidebarActiveBlue else Color(0xFFECF3FF),
            shape = RoundedCornerShape(8.dp),
            border = BorderStroke(1.dp, if (isSelected) SidebarActiveBlue else Color(0xFFBFD6F6)),
            modifier = Modifier.clip(RoundedCornerShape(8.dp))
          ) {
            TextButton(
              onClick = { jumpToWebsiteSection(secId) },
              contentPadding = PaddingValues(horizontal = 10.dp, vertical = 2.dp),
              modifier = Modifier.height(28.dp)
            ) {
              Text(
                text = label,
                color = if (isSelected) Color.White else SidebarActiveBlue,
                fontSize = 11.sp,
                fontWeight = FontWeight.ExtraBold
              )
            }
          }
        }
      }
    }
    }

    // 4. CHROME WEB PAGE VIEWPORT (Hidden behind branded Splash Screen until startup auth resolves)
    Box(modifier = Modifier.weight(1f).fillMaxWidth().background(SidebarNavy)) {
      AndroidView(
        modifier = Modifier.fillMaxSize(),
        update = { wv ->
          wv.visibility = if (isAuthSettled) View.VISIBLE else View.INVISIBLE
        },
        factory = { ctx ->
          WebView(ctx).apply {
            visibility = if (isAuthSettled) View.VISIBLE else View.INVISIBLE
            setBackgroundColor(android.graphics.Color.parseColor("#091B5E"))
            clearCache(true)
            runCatching {
              val cm = CookieManager.getInstance()
              cm.setAcceptCookie(true)
              cm.setAcceptThirdPartyCookies(this, true)
            }
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            @Suppress("DEPRECATION")
            settings.databaseEnabled = true
            settings.allowFileAccess = true
            settings.allowContentAccess = true
            settings.useWideViewPort = true
            settings.loadWithOverviewMode = isDesktopChromeMode
            settings.setSupportZoom(true)
            settings.builtInZoomControls = isDesktopChromeMode
            settings.displayZoomControls = false
            settings.javaScriptCanOpenWindowsAutomatically = true
            settings.cacheMode = WebSettings.LOAD_NO_CACHE
            settings.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            isHorizontalScrollBarEnabled = isDesktopChromeMode
            overScrollMode = WebView.OVER_SCROLL_NEVER

            addJavascriptInterface(
              object {
                @JavascriptInterface
                fun printPage() {
                  post {
                    runCatching {
                      val printManager = ctx.getSystemService(Context.PRINT_SERVICE) as? PrintManager
                      if (printManager != null) {
                        val adapter = createPrintDocumentAdapter("FleetCRM-Document")
                        printManager.print("FleetCRM-Document", adapter, PrintAttributes.Builder().build())
                      }
                    }.onFailure { err ->
                      statusToast = "Print error: ${err.localizedMessage ?: "unavailable"}"
                    }
                  }
                }

                @JavascriptInterface
                fun saveDataUrl(dataUrl: String, fileName: String, mimeType: String) {
                  scope.launch(Dispatchers.IO) {
                    val res = saveDataUrlToDownloads(ctx, dataUrl, fileName, mimeType)
                    withContext(Dispatchers.Main) {
                      res.fold(
                        onSuccess = { saved ->
                          val msg = "Saved $saved to Downloads"
                          statusToast = msg
                          Toast.makeText(ctx, msg, Toast.LENGTH_SHORT).show()
                        },
                        onFailure = { err ->
                          statusToast = "Download failed: ${err.localizedMessage ?: "error"}"
                        }
                      )
                    }
                  }
                }

                @JavascriptInterface
                fun onStartupAuthResolved(stateName: String) {
                  post {
                    when (stateName) {
                      "AUTHENTICATED" -> startupAuthViewModel.markAuthenticated()
                      "UNAUTHENTICATED" -> startupAuthViewModel.markUnauthenticated()
                      else -> Unit
                    }
                  }
                }
              },
              "FleetCrmAndroid"
            )

            setDownloadListener(
              DownloadListener { url, _, contentDisposition, mimeType, _ ->
                if (url.isNullOrBlank()) return@DownloadListener
                val guessedName = contentDisposition
                  ?.substringAfter("filename=", "")
                  ?.trim('"', '\'', ' ', ';')
                  ?.ifBlank { null }
                  ?: "fleetcrm-export.${if (mimeType?.contains("csv") == true) "csv" else if (mimeType?.contains("pdf") == true) "pdf" else "bin"}"
                when {
                  url.startsWith("data:", ignoreCase = true) -> {
                    scope.launch(Dispatchers.IO) {
                      val res = saveDataUrlToDownloads(ctx, url, guessedName, mimeType ?: "application/octet-stream")
                      withContext(Dispatchers.Main) {
                        res.fold(
                          onSuccess = { saved ->
                            val msg = "Saved $saved to Downloads"
                            statusToast = msg
                            Toast.makeText(ctx, msg, Toast.LENGTH_SHORT).show()
                          },
                          onFailure = {
                            statusToast = "Unable to save download"
                          }
                        )
                      }
                    }
                  }
                  url.startsWith("blob:", ignoreCase = true) -> {
                    val escUrl = jsEscapeSingleQuoted(url)
                    val escName = jsEscapeSingleQuoted(guessedName)
                    val escMime = jsEscapeSingleQuoted(mimeType ?: "application/octet-stream")
                    evaluateJavascript(
                      """
                        (function(){
                          fetch('$escUrl')
                            .then(function(r){ return r.blob(); })
                            .then(function(b){
                              var fr = new FileReader();
                              fr.onloadend = function(){
                                if(window.FleetCrmAndroid && typeof fr.result === 'string'){
                                  window.FleetCrmAndroid.saveDataUrl(fr.result, '$escName', b.type || '$escMime');
                                }
                              };
                              fr.readAsDataURL(b);
                            })
                            .catch(function(){});
                        })();
                      """.trimIndent(),
                      null
                    )
                  }
                  else -> {
                    runCatching {
                      ctx.startActivity(
                        Intent(Intent.ACTION_VIEW, Uri.parse(url)).apply {
                          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                        }
                      )
                    }
                  }
                }
              }
            )

            webViewClient = object : WebViewClient() {
              override fun shouldInterceptRequest(
                view: WebView?,
                request: WebResourceRequest?
              ): WebResourceResponse? {
                val uri = request?.url ?: return null
                val host = uri.host?.lowercase(Locale.US) ?: return null
                if (host != "fleetcrm.travel") return null

                val rawPath = uri.path ?: "/"
                val noCacheHeaders = mapOf(
                  "Cache-Control" to "no-store, no-cache, must-revalidate, max-age=0",
                  "Pragma" to "no-cache",
                  "Expires" to "0",
                  "Access-Control-Allow-Origin" to "*"
                )

                // Fail fast for server-only API routes when running offline/embedded inside Android
                if (rawPath.startsWith("/api/")) {
                  return WebResourceResponse(
                    "application/json",
                    "UTF-8",
                    404,
                    "Not Found",
                    noCacheHeaders,
                    ByteArrayInputStream("{\"error\":\"offline_embedded\"}".toByteArray(Charsets.UTF_8))
                  )
                }

                val assetPath = LocalCrmWebServer.sanitizeAssetPath(rawPath)
                  ?: return WebResourceResponse(
                    "text/plain",
                    "UTF-8",
                    400,
                    "Bad Request",
                    noCacheHeaders,
                    ByteArrayInputStream("Bad Request".toByteArray(Charsets.UTF_8))
                  )

                val stream = LocalCrmWebServer.openWebsiteAsset(ctx, assetPath)
                  ?: return WebResourceResponse(
                    "text/plain",
                    "UTF-8",
                    404,
                    "Not Found",
                    noCacheHeaders,
                    ByteArrayInputStream("Not Found".toByteArray(Charsets.UTF_8))
                  )

                val (mime, encoding) = LocalCrmWebServer.mimeTypeForAsset(assetPath)
                return WebResourceResponse(
                  mime,
                  encoding,
                  200,
                  "OK",
                  noCacheHeaders,
                  stream
                )
              }

              override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
              ): Boolean {
                val uri = request?.url ?: return false
                val scheme = uri.scheme?.lowercase(Locale.US) ?: ""
                val host = uri.host?.lowercase(Locale.US) ?: ""

                // Keep local app host & Firebase/Google Auth flows inside WebView
                if (host == "fleetcrm.travel" ||
                  host == "127.0.0.1" ||
                  host.endsWith("firebaseapp.com") ||
                  host.endsWith("google.com") ||
                  host.endsWith("googleapis.com") ||
                  host.endsWith("gstatic.com")
                ) {
                  return false
                }

                if (scheme == "tel" || scheme == "mailto" || scheme == "sms" || scheme == "whatsapp" || scheme == "http" || scheme == "https") {
                  return runCatching {
                    ctx.startActivity(Intent(Intent.ACTION_VIEW, uri).apply { addFlags(Intent.FLAG_ACTIVITY_NEW_TASK) })
                    true
                  }.getOrDefault(false)
                }
                return false
              }

              override fun onReceivedError(
                view: WebView?,
                request: WebResourceRequest?,
                error: WebResourceError?
              ) {
                super.onReceivedError(view, request, error)
                if (request?.isForMainFrame == true && startupAuthViewModel.authState.value is StartupAuthState.INITIALIZING) {
                  startupAuthViewModel.markError("Unable to load Travel CRM. Please check your connection and retry.")
                }
              }

              override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                if (url == null || !url.startsWith("https://fleetcrm.travel/")) return
                runCatching { CookieManager.getInstance().flush() }

                // Hook window.print() to Android PrintManager so Print/Save PDF buttons work inside WebView
                view?.evaluateJavascript(
                  """
                    (function(){
                      if(!window.__fleetCrmPrintHooked && window.FleetCrmAndroid){
                        window.__fleetCrmPrintHooked = true;
                        window.print = function(){ window.FleetCrmAndroid.printPage(); };
                      }
                    })();
                  """.trimIndent(),
                  null
                )

                if (autoLogin && !hasRunInitialAuth) {
                  hasRunInitialAuth = true
                  val escapedUser = jsEscapeSingleQuoted(activeMobile.ifBlank { "9999999999" })
                  val escapedSection = jsEscapeSingleQuoted(activeQuickTab)
                  val initJs = """
                    (function(){
                      if(typeof getAccounts==='function'){
                        var acc = getAccounts();
                        if(!acc['$escapedUser']){ acc['$escapedUser'] = {password:'1234'}; saveAccounts(acc); }
                        if(typeof completeAccountLogin==='function'){ completeAccountLogin('$escapedUser', 'email'); }
                        else if(typeof completeMobileLogin==='function'){ completeMobileLogin('$escapedUser'); }
                        if(typeof selectSection==='function'){ selectSection('$escapedSection'); }
                      }
                    })();
                  """.trimIndent()
                  view?.evaluateJavascript(initJs, null)
                }
                applyViewportMode(view, isDesktopChromeMode)

                // Resolve startup authentication state without any artificial delay.
                // Keeps the branded Splash Screen up while an existing localStorage / Firebase
                // session restores so #auth-view (Login Screen) never flashes on reopen.
                val resolveAuthJs = """
                  (function(){
                    if(!window.FleetCrmAndroid || typeof window.FleetCrmAndroid.onStartupAuthResolved !== 'function'){ return; }
                    if(window.__fleetCrmStartupAuthDone){ return; }
                    function finish(st){
                      if(window.__fleetCrmStartupAuthDone){ return; }
                      window.__fleetCrmStartupAuthDone = true;
                      if(window.__fleetCrmAuthObserver){ window.__fleetCrmAuthObserver.disconnect(); window.__fleetCrmAuthObserver = null; }
                      window.FleetCrmAndroid.onStartupAuthResolved(st);
                    }
                    function isVisible(el){
                      return !!(el && window.getComputedStyle(el).display !== 'none');
                    }
                    function checkNow(){
                      var appEl = document.getElementById('app-view');
                      var forceEl = document.getElementById('force-password-view');
                      if(isVisible(appEl)){ finish('AUTHENTICATED'); return true; }
                      if(isVisible(forceEl)){ finish('UNAUTHENTICATED'); return true; }
                      return false;
                    }
                    if(checkNow()){ return; }
                    var hasSavedSession = false;
                    var isGoogleSession = false;
                    try {
                      var raw = localStorage.getItem('fleetcrm_active_account_session');
                      if(raw){
                        var parsed = JSON.parse(raw);
                        if(parsed && parsed.email){
                          hasSavedSession = true;
                          isGoogleSession = (parsed.provider === 'google');
                        }
                      }
                    } catch(_){}
                    var hasLiveFirebaseUser = false;
                    try {
                      hasLiveFirebaseUser = !!(window.FleetCrmCloudSync && typeof window.FleetCrmCloudSync.getCurrentUser === 'function' && window.FleetCrmCloudSync.getCurrentUser());
                    } catch(_){}
                    if(!hasSavedSession && !hasLiveFirebaseUser){
                      finish('UNAUTHENTICATED');
                      return;
                    }
                    // Active localStorage / Google Firebase session exists: wait for #app-view to appear.
                    var appEl = document.getElementById('app-view');
                    if(appEl && typeof MutationObserver !== 'undefined'){
                      window.__fleetCrmAuthObserver = new MutationObserver(function(){ checkNow(); });
                      window.__fleetCrmAuthObserver.observe(appEl, { attributes: true, attributeFilter: ['style', 'class'] });
                    }
                    if(!isGoogleSession && !hasLiveFirebaseUser){
                      // Non-Google session was not restored by DOMContentLoaded (invalid/expired account entry).
                      finish('UNAUTHENTICATED');
                    }
                  })();
                """.trimIndent()
                view?.evaluateJavascript(resolveAuthJs, null)
              }
            }

            webChromeClient = object : WebChromeClient() {
              override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
              ): Boolean {
                pendingFileCallback?.onReceiveValue(null)
                pendingFileCallback = filePathCallback
                return runCatching {
                  val intent = fileChooserParams?.createIntent() ?: Intent(Intent.ACTION_GET_CONTENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = "*/*"
                  }
                  fileChooserLauncher.launch(intent)
                  true
                }.getOrElse {
                  pendingFileCallback = null
                  filePathCallback?.onReceiveValue(null)
                  false
                }
              }
            }

            loadUrl("https://fleetcrm.travel/index.html")
            webViewRef = this
          }
        }
      )

      // Branded Splash Screen stays strictly on top until startup authentication resolves.
      if (!isAuthSettled) {
        TravelCrmStartupSplashScreen(
          authState = startupAuthState,
          onRetry = {
            startupAuthViewModel.retryInitialization()
            webViewRef?.reload()
          }
        )
      }
    }
  }
}

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun WebsiteLivePreviewDialog(
  onDismiss: () -> Unit,
  onDirectDownloadSuccess: (String) -> Unit = {},
) {
  Dialog(
    onDismissRequest = onDismiss,
    properties = DialogProperties(usePlatformDefaultWidth = false)
  ) {
    Surface(
      modifier = Modifier.fillMaxSize(),
      color = SidebarNavy
    ) {
      EmbeddedWebPagePreviewScreen(
        activeMobile = "",
        onSwitchToAndroidApp = onDismiss,
        onOpenDownloadDialog = {},
        fullScreenMode = false,
        autoLogin = false
      )
    }
  }
}

@Composable
fun ApkDownloadCenterDialog(
  onDismiss: () -> Unit,
  onStatusMessage: (String) -> Unit,
) {
  val context = LocalContext.current
  val scope = rememberCoroutineScope()
  var isCheckingGitHub by remember { mutableStateOf(true) }
  var isGitHubReleaseLive by remember { mutableStateOf(false) }
  var isExportingLocal by remember { mutableStateOf(false) }
  var isExportingWebsiteZip by remember { mutableStateOf(false) }
  var directDownloadConfirmation by remember { mutableStateOf<String?>(null) }
  var showWebsitePreview by remember { mutableStateOf(false) }

  val saveWebsiteZipLauncher = rememberLauncherForActivityResult(
    contract = ActivityResultContracts.CreateDocument("application/zip")
  ) { uri: Uri? ->
    if (uri != null) {
      scope.launch {
        isExportingWebsiteZip = true
        val res = exportWebsiteZipToUri(context, uri)
        isExportingWebsiteZip = false
        res.fold(
          onSuccess = {
            val msg = "Saved travel-crm-website.zip (all latest Travel CRM website files) to device!"
            directDownloadConfirmation = msg
            onStatusMessage(msg)
          },
          onFailure = { e ->
            onStatusMessage("Failed to save website ZIP: ${e.localizedMessage}")
          }
        )
      }
    }
  }

  val saveApkLauncher = rememberLauncherForActivityResult(
    contract = ActivityResultContracts.CreateDocument("application/vnd.android.package-archive")
  ) { uri: Uri? ->
    if (uri != null) {
      scope.launch {
        isExportingLocal = true
        val res = copyInstalledApkToUri(context, uri)
        isExportingLocal = false
        res.fold(
          onSuccess = { bytes ->
            val sizeMb = String.format("%.1f", bytes / (1024.0 * 1024.0))
            onStatusMessage("Saved FleetCRM-debug.apk ($sizeMb MB) directly to your device!")
            onDismiss()
          },
          onFailure = { e ->
            onStatusMessage("Failed to save APK: ${e.localizedMessage}")
          }
        )
      }
    }
  }

  LaunchedEffect(Unit) {
    isCheckingGitHub = true
    isGitHubReleaseLive = checkGitHubReleaseAvailable()
    isCheckingGitHub = false
  }

  val apkFileSizeMb = remember {
    try {
      val size = File(context.applicationInfo.sourceDir).length()
      String.format("%.1f MB", size / (1024.0 * 1024.0))
    } catch (e: Exception) {
      "Debug APK"
    }
  }

  AlertDialog(
    onDismissRequest = onDismiss,
    title = {
      Column {
        Surface(color = KpiGreenBg, shape = RoundedCornerShape(6.dp)) {
          Text(
            text = "ANDROID APK DOWNLOAD CENTER",
            color = KpiGreenIcon,
            fontSize = 10.sp,
            fontWeight = FontWeight.ExtraBold,
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
          )
        }
        Spacer(modifier = Modifier.height(6.dp))
        Text("Save or Share Android APK", fontWeight = FontWeight.ExtraBold, fontSize = 18.sp)
      }
    },
    text = {
      Column(
        modifier = Modifier
          .fillMaxWidth()
          .verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(12.dp)
      ) {
        // 1. Instant Local APK Save (Never 404s!)
        Column(
          modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(14.dp))
            .background(KpiGreenBg)
            .border(1.dp, KpiGreenIcon.copy(alpha = 0.35f), RoundedCornerShape(14.dp))
            .padding(14.dp),
          verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
          Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.Default.CheckCircle, contentDescription = null, tint = KpiGreenIcon, modifier = Modifier.size(18.dp))
            Spacer(modifier = Modifier.width(6.dp))
            Text(
              text = "Android APK Direct Save ($apkFileSizeMb)",
              fontWeight = FontWeight.ExtraBold,
              fontSize = 14.sp,
              color = TextPrimaryDark
            )
          }
          Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Button(
              onClick = { saveApkLauncher.launch("FleetCRM-debug.apk") },
              enabled = !isExportingLocal,
              colors = ButtonDefaults.buttonColors(containerColor = NewBookingGreen),
              shape = RoundedCornerShape(10.dp),
              modifier = Modifier
                .weight(1f)
                .testTag("save_local_apk_button")
            ) {
              Icon(Icons.Default.Download, contentDescription = null, modifier = Modifier.size(16.dp))
              Spacer(modifier = Modifier.width(6.dp))
              Text(if (isExportingLocal) "Saving..." else "Save APK", fontSize = 12.sp, fontWeight = FontWeight.Bold)
            }

            OutlinedButton(
              onClick = {
                scope.launch {
                  shareInstalledApkFile(context)
                }
              },
              shape = RoundedCornerShape(10.dp),
              border = BorderStroke(1.dp, KpiGreenIcon)
            ) {
              Icon(Icons.Default.Share, contentDescription = null, tint = KpiGreenIcon, modifier = Modifier.size(15.dp))
              Spacer(modifier = Modifier.width(4.dp))
              Text("Share APK", fontSize = 12.sp, color = KpiGreenIcon, fontWeight = FontWeight.Bold)
            }
          }
        }
      }
    },
    confirmButton = {
      TextButton(onClick = onDismiss) {
        Text("Done", fontWeight = FontWeight.Bold)
      }
    }
  )
}
