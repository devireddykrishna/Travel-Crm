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
import com.example.data.NativeCloudBridge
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
  var nativeCloudBridgeRef by remember { mutableStateOf<NativeCloudBridge?>(null) }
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
      runCatching { nativeCloudBridgeRef?.dispose() }
      nativeCloudBridgeRef = null
      pendingFileCallback?.onReceiveValue(null)
      pendingFileCallback = null
      webViewRef?.apply {
        stopLoading()
        removeJavascriptInterface("FleetCrmAndroid")
        removeJavascriptInterface("FleetCrmNativeCloud")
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

  // Android-app-only Booking History screen design matching the user's reference mockup.
  // Scoped strictly to body.android-bh-screen:not(.desktop-webpage-mode); zero impact on public/ or other modules.
  val androidBookingHistoryCss = listOf(
    "body.android-bh-screen:not(.desktop-webpage-mode),",
    "body.android-bh-screen:not(.desktop-webpage-mode) .crm-main {",
    "  background: #F1F6FE !important;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode) .crm-main {",
    "  padding: 12px 14px 118px !important;",
    "  min-height: 100vh !important;",
    "  position: relative !important;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode) #module-wave-backdrop {",
    "  display: block !important;",
    "  position: absolute !important;",
    "  top: 0 !important;",
    "  left: 0 !important;",
    "  right: 0 !important;",
    "  height: 222px !important;",
    "  border-radius: 0 !important;",
    "  background: linear-gradient(155deg, #0047CC 0%, #0066E8 48%, #1584FF 100%) !important;",
    "  box-shadow: none !important;",
    "  overflow: hidden !important;",
    "  z-index: 0 !important;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode) #module-wave-backdrop .android-bh-hero-art {",
    "  position: absolute;",
    "  inset: 0;",
    "  width: 100%;",
    "  height: 100%;",
    "  display: block;",
    "  pointer-events: none;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode) .top-command-bar {",
    "  position: relative !important;",
    "  z-index: 5 !important;",
    "  margin-bottom: 18px !important;",
    "  min-height: 48px !important;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode) .blue-drawer-btn {",
    "  width: 46px !important;",
    "  height: 46px !important;",
    "  border-radius: 50% !important;",
    "  background: #FFFFFF !important;",
    "  color: #0055E0 !important;",
    "  border: none !important;",
    "  box-shadow: 0 6px 16px rgba(0, 32, 110, 0.24) !important;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode) #cloud-sync-connect-pill {",
    "  background: #FFFFFF !important;",
    "  border: 1.5px solid #F59E0B !important;",
    "  color: #D97706 !important;",
    "  padding: 7px 14px !important;",
    "  box-shadow: 0 4px 12px rgba(0, 32, 110, 0.16) !important;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode) #cloud-sync-connect-pill .sync-pill-dot {",
    "  display: none !important;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode) #cloud-sync-connect-pill .android-bh-cloud-icon {",
    "  display: inline-flex !important;",
    "  align-items: center;",
    "  color: #EA580C;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode) #module-top-car-icon {",
    "  display: inline-flex !important;",
    "  align-items: center !important;",
    "  justify-content: center !important;",
    "  width: 38px !important;",
    "  height: 30px !important;",
    "  font-size: 0 !important;",
    "  margin-left: 2px !important;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode) .bh-hero-bar {",
    "  position: relative !important;",
    "  z-index: 4 !important;",
    "  background: transparent !important;",
    "  border: none !important;",
    "  box-shadow: none !important;",
    "  padding: 0 2px !important;",
    "  margin: 0 0 28px 0 !important;",
    "  display: block !important;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode) .bh-hero-left {",
    "  display: flex !important;",
    "  align-items: center !important;",
    "  gap: 16px !important;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode) .bh-hero-bar .back-white-btn,",
    "body.android-bh-screen:not(.desktop-webpage-mode) .bh-hero-breadcrumb {",
    "  display: none !important;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode) .bh-hero-icon-tile {",
    "  width: 58px !important;",
    "  height: 58px !important;",
    "  min-width: 58px !important;",
    "  border-radius: 50% !important;",
    "  background: radial-gradient(circle at 35% 30%, #3BA8FF 0%, #0A66EE 70%, #0052D4 100%) !important;",
    "  border: 2px solid rgba(186, 230, 253, 0.55) !important;",
    "  box-shadow: 0 8px 20px rgba(0, 32, 110, 0.25) !important;",
    "  color: #FFFFFF !important;",
    "  display: flex !important;",
    "  align-items: center !important;",
    "  justify-content: center !important;",
    "  position: relative !important;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode) .bh-hero-icon-tile svg {",
    "  width: 28px !important;",
    "  height: 28px !important;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode) .bh-hero-left > div:last-child {",
    "  border-left: 1px solid rgba(255, 255, 255, 0.42) !important;",
    "  padding-left: 16px !important;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode) .bh-hero-title {",
    "  color: #FFFFFF !important;",
    "  font-size: 26px !important;",
    "  font-weight: 800 !important;",
    "  line-height: 1.15 !important;",
    "  margin: 0 !important;",
    "  letter-spacing: -0.02em !important;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode) .android-bh-subtitle {",
    "  color: rgba(255, 255, 255, 0.92);",
    "  font-size: 14.5px;",
    "  font-weight: 500;",
    "  margin-top: 3px;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode) .bh-hero-controls {",
    "  display: none !important;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode):not(.android-bh-empty) .bh-hero-controls {",
    "  display: flex !important;",
    "  gap: 8px !important;",
    "  margin-top: 14px !important;",
    "  width: 100% !important;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode):not(.android-bh-empty) .bh-hero-controls .bh-new-booking-btn {",
    "  display: none !important;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode):not(.android-bh-empty) .bh-search-wrap {",
    "  flex: 1 1 auto !important;",
    "  background: rgba(255, 255, 255, 0.96) !important;",
    "  border-radius: 12px !important;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode) .bh-filter-panel {",
    "  position: relative !important;",
    "  z-index: 4 !important;",
    "  background: #FFFFFF !important;",
    "  border-radius: 20px !important;",
    "  border: 1px solid #E2ECF9 !important;",
    "  box-shadow: 0 8px 24px rgba(15, 45, 110, 0.08) !important;",
    "  padding: 14px !important;",
    "  margin-bottom: 16px !important;",
    "  display: flex !important;",
    "  flex-direction: column !important;",
    "  gap: 12px !important;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode) .bh-filter-bar-row {",
    "  display: grid !important;",
    "  grid-template-columns: 1fr 1fr !important;",
    "  gap: 10px !important;",
    "  width: 100% !important;",
    "  align-items: center !important;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode) #booking-history-tabs-anchor .bh-tab-pill {",
    "  display: none !important;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode) .android-bh-status-wrap {",
    "  position: relative;",
    "  display: flex;",
    "  align-items: center;",
    "  width: 100%;",
    "  height: 44px;",
    "  border-radius: 13px;",
    "  background: linear-gradient(135deg, #0066F5 0%, #0052D4 100%);",
    "  box-shadow: 0 4px 12px rgba(0, 88, 223, 0.24);",
    "  color: #FFFFFF;",
    "  padding: 0 12px;",
    "  gap: 8px;",
    "  box-sizing: border-box;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode) .android-bh-status-select {",
    "  appearance: none;",
    "  -webkit-appearance: none;",
    "  background: transparent;",
    "  border: none;",
    "  color: #FFFFFF;",
    "  font-size: 13.5px;",
    "  font-weight: 700;",
    "  width: 100%;",
    "  height: 100%;",
    "  outline: none;",
    "  padding-right: 16px;",
    "  cursor: pointer;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode) .android-bh-status-select option {",
    "  color: #0F172A;",
    "  background: #FFFFFF;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode) .android-bh-status-chev {",
    "  position: absolute;",
    "  right: 10px;",
    "  pointer-events: none;",
    "  color: #FFFFFF;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode) .bh-date-dropdown-wrap {",
    "  width: 100% !important;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode) .bh-date-btn {",
    "  width: 100% !important;",
    "  height: 44px !important;",
    "  border-radius: 13px !important;",
    "  background: #FFFFFF !important;",
    "  border: 1.5px solid #E2E8F0 !important;",
    "  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.04) !important;",
    "  color: #0F172A !important;",
    "  font-size: 13.5px !important;",
    "  font-weight: 700 !important;",
    "  padding: 0 12px !important;",
    "  justify-content: space-between !important;",
    "  white-space: nowrap !important;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode) .bh-date-popover {",
    "  right: 0 !important;",
    "  left: auto !important;",
    "  z-index: 40 !important;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode) .android-bh-new-btn {",
    "  width: 100%;",
    "  height: 48px;",
    "  border: none;",
    "  border-radius: 14px;",
    "  background: linear-gradient(135deg, #0066F5 0%, #0052D4 100%);",
    "  color: #FFFFFF;",
    "  font-size: 16px;",
    "  font-weight: 800;",
    "  display: flex;",
    "  align-items: center;",
    "  justify-content: center;",
    "  gap: 10px;",
    "  box-shadow: 0 6px 16px rgba(0, 88, 223, 0.28);",
    "  cursor: pointer;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode) #booking-history-cards-anchor {",
    "  position: relative !important;",
    "  z-index: 3 !important;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode) .android-bh-empty-card {",
    "  background: #FFFFFF !important;",
    "  border-radius: 24px !important;",
    "  border: 1px solid #E5EEF9 !important;",
    "  box-shadow: 0 10px 28px rgba(15, 45, 110, 0.08) !important;",
    "  padding: 36px 22px 38px !important;",
    "  text-align: center !important;",
    "  display: flex;",
    "  flex-direction: column;",
    "  align-items: center;",
    "  justify-content: center;",
    "  gap: 12px;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode) .android-bh-empty-title {",
    "  font-size: 22px;",
    "  font-weight: 800;",
    "  color: #0F172A;",
    "  margin: 4px 0 0 0;",
    "  letter-spacing: -0.015em;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode) .android-bh-empty-sub {",
    "  font-size: 15.5px;",
    "  font-weight: 500;",
    "  color: #475569;",
    "  line-height: 1.45;",
    "  margin: 0;",
    "  max-width: 260px;",
    "}",
    "body.android-bh-screen:not(.desktop-webpage-mode) #android-bh-skyline-footer {",
    "  position: fixed;",
    "  left: 0;",
    "  right: 0;",
    "  bottom: 0;",
    "  width: 100%;",
    "  height: 112px;",
    "  pointer-events: none;",
    "  z-index: 1;",
    "  display: block;",
    "}",
    "body.android-bh-screen.android-bh-form-open:not(.desktop-webpage-mode) #android-bh-skyline-footer {",
    "  display: none !important;",
    "}",
    "body.android-bh-screen.android-bh-form-open.android-bh-empty:not(.desktop-webpage-mode) #booking-history-cards-anchor {",
    "  display: none !important;",
    "}",
    "#cloud-sync-connect-pill .android-bh-cloud-icon {",
    "  display: none;",
    "}"
  ).joinToString(" ")

  val androidBookingHistoryEnhancerJs = """
    (function(){
      if(window.__androidBhInstalled){
        if(typeof window.__androidBhSync === 'function'){ window.__androidBhSync(); }
        return;
      }
      window.__androidBhInstalled = true;
      var HERO_ART_SVG = '<svg class="android-bh-hero-art" viewBox="0 0 400 222" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">' +
        '<g opacity="0.16" fill="#93C5FD">' +
          '<path d="M98 68c16-14 42-22 68-18 18 2 30 14 48 16 14 2 22-8 38-6 18 2 34 12 46 26 8 9 10 22 4 30-8 10-22 6-30 14-6 6-4 18-14 22-12 5-28-4-40-10-16-8-34-4-48 8-10 8-26 14-38 8-12-6-10-24-22-34-12-10-32-12-34-26-2-12 10-20 22-30Z"/>' +
          '<path d="M276 112c10-6 26-8 38-2 10 6 18 18 14 28-4 10-18 14-28 10-12-4-20-16-24-26Z"/>' +
          '<path d="M36 92c12-8 26-6 36 2 8 8 10 22 4 32-8 12-24 14-34 6-10-8-14-30-6-40Z"/>' +
        '</g>' +
        '<path d="M312 64 Q358 76 404 98" fill="none" stroke="rgba(255,255,255,0.72)" stroke-width="2.2" stroke-linecap="round"/>' +
        '<g transform="translate(308,54) rotate(14)" fill="#FFFFFF">' +
          '<path d="M0 9 L14 6 L22 0 L25 1 L20 7 L29 7 L32 3 L34 4 L32 9 L34 14 L32 15 L29 11 L20 11 L25 17 L22 18 L14 12 L0 9 Z" transform="scale(0.85)"/>' +
        '</g>' +
        '<path d="M0 190 Q105 224 215 196 Q320 170 400 188 L400 222 L0 222 Z" fill="#DCEEFF"/>' +
        '<path d="M0 202 Q110 232 220 206 Q325 182 400 198 L400 222 L0 222 Z" fill="#F1F6FE"/>' +
      '</svg>';

      var RED_CAR_SVG = '<svg viewBox="0 0 40 28" width="36" height="26" xmlns="http://www.w3.org/2000/svg">' +
        '<path d="M8 14 L12 6 C13 4.5 14.5 4 16 4 H24 C25.5 4 27 4.5 28 6 L32 14 Z" fill="#DC2626"/>' +
        '<path d="M12.5 13 L14.8 7.5 C15.2 6.6 16 6.2 17 6.2 H23 C24 6.2 24.8 6.6 25.2 7.5 L27.5 13 Z" fill="#E0F2FE"/>' +
        '<rect x="3" y="13" width="34" height="9" rx="4" fill="#EF4444"/>' +
        '<rect x="6" y="15.5" width="5" height="3" rx="1.2" fill="#FEF08A"/>' +
        '<rect x="29" y="15.5" width="5" height="3" rx="1.2" fill="#FEF08A"/>' +
        '<circle cx="11" cy="22" r="4.2" fill="#1E293B"/>' +
        '<circle cx="11" cy="22" r="2" fill="#CBD5E1"/>' +
        '<circle cx="29" cy="22" r="4.2" fill="#1E293B"/>' +
        '<circle cx="29" cy="22" r="2" fill="#CBD5E1"/>' +
      '</svg>';

      var CLOUD_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" xmlns="http://www.w3.org/2000/svg">' +
        '<path d="M19.35 10.04A7.49 7.49 0 0 0 12 4C9.11 4 6.6 5.64 5.35 8.04A5.994 5.994 0 0 0 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96ZM12 10l4 4h-2.5v3h-3v-3H8l4-4Z"/>' +
      '</svg>';

      var CAL_WHITE_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>';
      var CHEV_WHITE_SVG = '<svg class="android-bh-status-chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="m6 9 6 6 6-6"/></svg>';
      var CAR_WHITE_SVG = '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M5 11l1.5-4.5A2 2 0 0 1 8.4 5h7.2a2 2 0 0 1 1.9 1.5L19 11h1a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-1a1.5 1.5 0 0 1-3 0H8a1.5 1.5 0 0 1-3 0H4a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1h1Zm2.3 0h9.4l-1.1-3.4a.5.5 0 0 0-.5-.4H8.9a.5.5 0 0 0-.5.4L7.3 11ZM7 15.2a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6Zm10 0a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6Z"/></svg>';

      var EMPTY_ILLUST_SVG = '<svg viewBox="0 0 240 170" width="220" height="156" xmlns="http://www.w3.org/2000/svg">' +
        '<path d="M40 128 C22 100 32 50 74 34 C112 20 164 26 196 58 C226 88 214 134 176 146 C132 160 62 160 40 128 Z" fill="#DDEEFF"/>' +
        '<g stroke="#2B8CFF" stroke-width="4.5" stroke-linecap="round">' +
          '<line x1="176" y1="36" x2="188" y2="20"/>' +
          '<line x1="189" y1="48" x2="210" y2="40"/>' +
          '<line x1="194" y1="62" x2="214" y2="62"/>' +
        '</g>' +
        '<g transform="rotate(-7 108 92)">' +
          '<rect x="54" y="42" width="108" height="98" rx="18" fill="#FFFFFF" stroke="#0066FF" stroke-width="8"/>' +
          '<path d="M54 62 Q54 42 74 42 H142 Q162 42 162 62 V72 H54 Z" fill="#0066FF"/>' +
          '<rect x="74" y="28" width="11" height="24" rx="5.5" fill="#004FC7"/>' +
          '<rect x="103" y="28" width="11" height="24" rx="5.5" fill="#004FC7"/>' +
          '<rect x="132" y="28" width="11" height="24" rx="5.5" fill="#004FC7"/>' +
          '<g fill="#B6C6DC">' +
            '<rect x="70" y="84" width="13" height="12" rx="3"/><rect x="90" y="84" width="13" height="12" rx="3"/><rect x="110" y="84" width="13" height="12" rx="3"/><rect x="130" y="84" width="13" height="12" rx="3"/>' +
            '<rect x="70" y="103" width="13" height="12" rx="3"/><rect x="90" y="103" width="13" height="12" rx="3"/><rect x="110" y="103" width="13" height="12" rx="3"/><rect x="130" y="103" width="13" height="12" rx="3"/>' +
            '<rect x="70" y="122" width="13" height="10" rx="3"/><rect x="90" y="122" width="13" height="10" rx="3"/>' +
          '</g>' +
        '</g>' +
        '<g>' +
          '<line x1="164" y1="126" x2="184" y2="148" stroke="#0048B8" stroke-width="11" stroke-linecap="round"/>' +
          '<circle cx="148" cy="108" r="28" fill="#FFFFFF" stroke="#005CE6" stroke-width="7"/>' +
          '<circle cx="148" cy="108" r="21" fill="#F2F8FF"/>' +
          '<path d="M135 98 A16 16 0 0 1 154 91" fill="none" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round"/>' +
        '</g>' +
      '</svg>';

      var SKYLINE_SVG = '<svg viewBox="0 0 400 112" preserveAspectRatio="none" width="100%" height="112" xmlns="http://www.w3.org/2000/svg">' +
        '<g fill="#9AC7FF" opacity="0.68">' +
          '<path d="M0 90 L0 64 L16 64 L16 54 L24 44 L32 54 L32 64 L44 64 L44 50 C44 36 62 28 62 28 C62 28 80 36 80 50 L80 64 L92 64 L92 48 L100 42 L108 48 L108 64 L124 64 L124 58 L138 58 L138 42 C138 28 158 18 158 18 C158 18 178 28 178 42 L178 58 L194 58 L194 46 L212 46 L212 58 L224 58 L224 26 L244 26 L244 58 L254 58 L254 44 L268 44 L268 58 L286 58 L286 30 L294 24 L302 30 L302 58 L318 58 L318 46 C318 32 338 20 338 20 C338 20 358 32 358 46 L358 58 L374 58 L374 44 L388 44 L388 58 L400 58 L400 90 Z"/>' +
        '</g>' +
        '<path d="M0 78 Q95 66 205 82 Q310 96 400 72 L400 112 L0 112 Z" fill="#0055E0"/>' +
        '<path d="M0 87 Q105 74 215 90 Q320 105 400 82 L400 112 L0 112 Z" fill="#FFFFFF" opacity="0.9"/>' +
        '<path d="M0 91 Q105 78 215 94 Q320 109 400 86 L400 112 L0 112 Z" fill="#004FC7"/>' +
      '</svg>';

      var syncing = false;
      function syncBh(){
        if(syncing) return;
        if(document.body.classList.contains('desktop-webpage-mode')){
          document.body.classList.remove('android-bh-screen', 'android-bh-empty', 'android-bh-form-open');
          var sf = document.getElementById('android-bh-skyline-footer');
          if(sf && sf.parentNode) sf.parentNode.removeChild(sf);
          var ciDesk = document.querySelector('#cloud-sync-connect-pill .android-bh-cloud-icon');
          if(ciDesk && ciDesk.parentNode) ciDesk.parentNode.removeChild(ciDesk);
          var carDesk = document.getElementById('module-top-car-icon');
          if(carDesk && carDesk.dataset && typeof carDesk.dataset.androidBhOrig !== 'undefined'){
            carDesk.innerHTML = carDesk.dataset.androidBhOrig;
            delete carDesk.dataset.androidBhOrig;
          }
          return;
        }
        var section = document.getElementById('section-content');
        var isBh = !!(section && section.querySelector('.bh-hero-bar') && document.getElementById('booking-history-cards-anchor'));
        var isIhActive = !!(section && section.querySelector('.ih-hero-bar') && document.getElementById('invoice-history-table-anchor'));
        var isGtActive = !!(section && section.querySelector('.gt-hero-bar') && section.querySelector('.gt-sheet-card'));
        var isTeActive = !!(section && section.querySelector('.te-hero-bar'));
        if(!isBh){
          document.body.classList.remove('android-bh-screen', 'android-bh-empty', 'android-bh-form-open');
          if(!isIhActive && !isGtActive && !isTeActive && !document.body.classList.contains('android-ih-screen') && !document.body.classList.contains('android-gt-screen') && !document.body.classList.contains('android-te-screen')){
            var oldFooter = document.getElementById('android-bh-skyline-footer');
            if(oldFooter && oldFooter.parentNode) oldFooter.parentNode.removeChild(oldFooter);
            var oldCi = document.querySelector('#cloud-sync-connect-pill .android-bh-cloud-icon');
            if(oldCi && oldCi.parentNode) oldCi.parentNode.removeChild(oldCi);
            var oldCar = document.getElementById('module-top-car-icon');
            if(oldCar && oldCar.dataset && typeof oldCar.dataset.androidBhOrig !== 'undefined'){
              oldCar.innerHTML = oldCar.dataset.androidBhOrig;
              delete oldCar.dataset.androidBhOrig;
            }
          }
          return;
        }
        syncing = true;
        try {
          document.body.classList.add('android-bh-screen');
          var hasForm = !!section.querySelector('.cbf-card, .cbf-section, form');
          document.body.classList.toggle('android-bh-form-open', hasForm);
          var isEmpty = (typeof state !== 'undefined' && Array.isArray(state.bookings) && state.bookings.length === 0);
          document.body.classList.toggle('android-bh-empty', isEmpty);

          var wave = document.getElementById('module-wave-backdrop');
          if(wave && !wave.querySelector('.android-bh-hero-art')){
            wave.insertAdjacentHTML('beforeend', HERO_ART_SVG);
          }

          var car = document.getElementById('module-top-car-icon');
          if(car && !car.querySelector('svg')){
            if(typeof car.dataset.androidBhOrig === 'undefined'){ car.dataset.androidBhOrig = car.innerHTML; }
            car.innerHTML = RED_CAR_SVG;
          }

          var syncBtn = document.getElementById('cloud-sync-connect-pill');
          if(syncBtn && !syncBtn.querySelector('.android-bh-cloud-icon')){
            var ci = document.createElement('span');
            ci.className = 'android-bh-cloud-icon';
            ci.innerHTML = CLOUD_SVG;
            syncBtn.insertBefore(ci, syncBtn.firstChild);
          }

          var titleWrap = section.querySelector('.bh-hero-left > div:last-child');
          if(titleWrap && !titleWrap.querySelector('.android-bh-subtitle')){
            var sub = document.createElement('div');
            sub.className = 'android-bh-subtitle';
            sub.textContent = 'Manage your bookings';
            titleWrap.appendChild(sub);
          }

          var tabsAnchor = document.getElementById('booking-history-tabs-anchor');
          if(tabsAnchor && !tabsAnchor.querySelector('.android-bh-status-wrap')){
            var curStatus = (typeof state !== 'undefined' && state.bookingHistoryStatus) ? state.bookingHistoryStatus : 'ALL';
            var wrap = document.createElement('div');
            wrap.className = 'android-bh-status-wrap';
            wrap.innerHTML = CAL_WHITE_SVG +
              '<select id="android-bh-status-select" class="android-bh-status-select" aria-label="Filter bookings by status">' +
                '<option value="ALL">All Bookings</option>' +
                '<option value="Completed">Completed</option>' +
                '<option value="Ongoing">Ongoing</option>' +
                '<option value="Upcoming">Upcoming</option>' +
                '<option value="Cancelled">Cancelled</option>' +
              '</select>' +
              CHEV_WHITE_SVG;
            tabsAnchor.appendChild(wrap);
            var sel = wrap.querySelector('select');
            if(sel){
              sel.value = curStatus;
              sel.onchange = function(){
                if(typeof setBookingHistoryStatus === 'function'){ setBookingHistoryStatus(this.value); }
              };
            }
          } else {
            var existingSel = document.getElementById('android-bh-status-select');
            if(existingSel && typeof state !== 'undefined'){
              var wanted = state.bookingHistoryStatus || 'ALL';
              if(existingSel.value !== wanted) existingSel.value = wanted;
            }
          }

          var panel = section.querySelector('.bh-filter-panel');
          if(panel && !panel.querySelector('.android-bh-new-btn')){
            var nb = document.createElement('button');
            nb.type = 'button';
            nb.className = 'android-bh-new-btn';
            nb.innerHTML = CAR_WHITE_SVG + '<span>+ New Booking</span>';
            nb.onclick = function(){
              if(typeof openBookingModal === 'function'){ openBookingModal(null, false); }
            };
            panel.appendChild(nb);
          }

          var cardsAnchor = document.getElementById('booking-history-cards-anchor');
          if(isEmpty && cardsAnchor && !cardsAnchor.querySelector('.android-bh-empty-card')){
            cardsAnchor.innerHTML =
              '<div class="android-bh-empty-card">' +
                EMPTY_ILLUST_SVG +
                '<h3 class="android-bh-empty-title">No saved bookings yet.</h3>' +
                '<p class="android-bh-empty-sub">Click + New Booking to open<br/>the Cab Booking Form.</p>' +
              '</div>';
          }

          var footer = document.getElementById('android-bh-skyline-footer');
          if(!footer){
            footer = document.createElement('div');
            footer.id = 'android-bh-skyline-footer';
            footer.innerHTML = SKYLINE_SVG;
            document.body.appendChild(footer);
          }
        } finally {
          syncing = false;
        }
      }
      window.__androidBhSync = syncBh;
      syncBh();
      var target = document.getElementById('section-content') || document.body;
      if(typeof MutationObserver !== 'undefined'){
        window.__androidBhObserver = new MutationObserver(function(){ syncBh(); });
        window.__androidBhObserver.observe(target, { childList: true, subtree: false });
      }
    })();
  """.trimIndent()

  // Android-app-only Invoices History screen design matching the user's approved reference screenshot.
  // Scoped strictly to body.android-ih-screen:not(.desktop-webpage-mode); zero impact on public/, desktop, or tablet UI.
  val androidInvoiceHistoryCss = listOf(
    "body.android-ih-screen:not(.desktop-webpage-mode),",
    "body.android-ih-screen:not(.desktop-webpage-mode) .crm-main {",
    "  background: #F1F6FE !important;",
    "  overflow-x: hidden !important;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .crm-main {",
    "  padding: 12px 12px 118px !important;",
    "  min-height: 100vh !important;",
    "  position: relative !important;",
    "  box-sizing: border-box !important;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) #module-wave-backdrop {",
    "  display: block !important;",
    "  position: absolute !important;",
    "  top: 0 !important;",
    "  left: 0 !important;",
    "  right: 0 !important;",
    "  height: 222px !important;",
    "  border-radius: 0 !important;",
    "  background: linear-gradient(155deg, #0047CC 0%, #0066E8 48%, #1584FF 100%) !important;",
    "  box-shadow: none !important;",
    "  overflow: hidden !important;",
    "  z-index: 0 !important;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) #module-wave-backdrop .android-bh-hero-art {",
    "  position: absolute;",
    "  inset: 0;",
    "  width: 100%;",
    "  height: 100%;",
    "  display: block;",
    "  pointer-events: none;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .top-command-bar {",
    "  position: relative !important;",
    "  z-index: 5 !important;",
    "  margin-bottom: 16px !important;",
    "  min-height: 48px !important;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .blue-drawer-btn {",
    "  width: 46px !important;",
    "  height: 46px !important;",
    "  border-radius: 50% !important;",
    "  background: #FFFFFF !important;",
    "  color: #0055E0 !important;",
    "  border: none !important;",
    "  box-shadow: 0 6px 16px rgba(0, 32, 110, 0.24) !important;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) #cloud-sync-connect-pill {",
    "  background: #FFFFFF !important;",
    "  border: 1.5px solid #F59E0B !important;",
    "  color: #D97706 !important;",
    "  padding: 7px 14px !important;",
    "  box-shadow: 0 4px 12px rgba(0, 32, 110, 0.16) !important;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) #cloud-sync-connect-pill .sync-pill-dot {",
    "  display: none !important;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) #cloud-sync-connect-pill .android-bh-cloud-icon {",
    "  display: inline-flex !important;",
    "  align-items: center;",
    "  color: #EA580C;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) #module-top-car-icon {",
    "  display: inline-flex !important;",
    "  align-items: center !important;",
    "  justify-content: center !important;",
    "  width: 38px !important;",
    "  height: 30px !important;",
    "  font-size: 0 !important;",
    "  margin-left: 2px !important;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .ih-hero-bar {",
    "  position: relative !important;",
    "  z-index: 4 !important;",
    "  background: transparent !important;",
    "  border: none !important;",
    "  box-shadow: none !important;",
    "  padding: 0 2px !important;",
    "  margin: 0 0 26px 0 !important;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .ih-hero-left {",
    "  display: flex !important;",
    "  align-items: center !important;",
    "  gap: 14px !important;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .ih-hero-bar .back-white-btn,",
    "body.android-ih-screen:not(.desktop-webpage-mode) .ih-hero-breadcrumb {",
    "  display: none !important;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .ih-hero-icon-tile {",
    "  width: 56px !important;",
    "  height: 56px !important;",
    "  min-width: 56px !important;",
    "  border-radius: 50% !important;",
    "  background: radial-gradient(circle at 35% 30%, #3BA8FF 0%, #0A66EE 70%, #0052D4 100%) !important;",
    "  border: 2px solid rgba(186, 230, 253, 0.55) !important;",
    "  box-shadow: 0 8px 20px rgba(0, 32, 110, 0.25) !important;",
    "  color: #FFFFFF !important;",
    "  display: flex !important;",
    "  align-items: center !important;",
    "  justify-content: center !important;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .ih-hero-icon-tile svg {",
    "  width: 26px !important;",
    "  height: 26px !important;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .ih-hero-left > div:last-child {",
    "  border-left: 1.5px solid rgba(255, 255, 255, 0.48) !important;",
    "  padding-left: 14px !important;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .ih-hero-title {",
    "  color: #FFFFFF !important;",
    "  font-size: 25px !important;",
    "  font-weight: 800 !important;",
    "  line-height: 1.15 !important;",
    "  margin: 0 !important;",
    "  letter-spacing: -0.02em !important;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .android-ih-subtitle {",
    "  color: rgba(255, 255, 255, 0.92);",
    "  font-size: 14px;",
    "  font-weight: 500;",
    "  margin-top: 3px;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .ih-toolbar-card {",
    "  position: relative !important;",
    "  z-index: 6 !important;",
    "  background: #FFFFFF !important;",
    "  border: 1px solid #E2ECF9 !important;",
    "  border-radius: 18px !important;",
    "  box-shadow: 0 8px 22px rgba(15, 45, 110, 0.08) !important;",
    "  padding: 10px !important;",
    "  margin: 0 0 10px 0 !important;",
    "  display: flex !important;",
    "  flex-direction: column !important;",
    "  align-items: stretch !important;",
    "  gap: 8px !important;",
    "  width: 100% !important;",
    "  height: auto !important;",
    "  min-height: 0 !important;",
    "  box-sizing: border-box !important;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .ih-search-wrap {",
    "  position: relative !important;",
    "  flex: 0 0 48px !important;",
    "  width: 100% !important;",
    "  min-width: 0 !important;",
    "  max-width: 100% !important;",
    "  height: 48px !important;",
    "  min-height: 48px !important;",
    "  max-height: 48px !important;",
    "  border-radius: 12px !important;",
    "  border: 1px solid #DCE5F2 !important;",
    "  background: #FFFFFF !important;",
    "  box-sizing: border-box !important;",
    "  display: flex !important;",
    "  align-items: center !important;",
    "  gap: 8px !important;",
    "  padding: 0 12px !important;",
    "  margin: 0 !important;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .ih-search-icon {",
    "  position: static !important;",
    "  left: auto !important;",
    "  top: auto !important;",
    "  transform: none !important;",
    "  flex: 0 0 auto !important;",
    "  display: inline-flex !important;",
    "  align-items: center !important;",
    "  justify-content: center !important;",
    "  margin: 0 !important;",
    "  padding: 0 !important;",
    "  color: #334155 !important;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .ih-search-input {",
    "  flex: 1 1 auto !important;",
    "  width: 100% !important;",
    "  min-width: 0 !important;",
    "  height: 100% !important;",
    "  min-height: 0 !important;",
    "  padding: 0 !important;",
    "  margin: 0 !important;",
    "  font-size: 13.5px !important;",
    "  line-height: 1.2 !important;",
    "  background: transparent !important;",
    "  border: none !important;",
    "  box-shadow: none !important;",
    "  outline: none !important;",
    "  color: #0F172A !important;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .ih-filter-controls {",
    "  flex: 0 0 auto !important;",
    "  display: grid !important;",
    "  grid-template-columns: repeat(3, minmax(0, 1fr)) !important;",
    "  gap: 7px !important;",
    "  width: 100% !important;",
    "  margin: 0 !important;",
    "  padding: 0 !important;",
    "  align-items: center !important;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .ih-date-dropdown-wrap {",
    "  position: relative !important;",
    "  width: 100% !important;",
    "  min-width: 0 !important;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .ih-filter-pill-btn,",
    "body.android-ih-screen:not(.desktop-webpage-mode) .ih-select-pill-wrap {",
    "  width: 100% !important;",
    "  min-width: 0 !important;",
    "  height: 38px !important;",
    "  min-height: 38px !important;",
    "  border-radius: 11px !important;",
    "  border: 1px solid #D8E3F2 !important;",
    "  background: #FFFFFF !important;",
    "  padding: 0 7px !important;",
    "  gap: 4px !important;",
    "  display: flex !important;",
    "  align-items: center !important;",
    "  justify-content: space-between !important;",
    "  box-sizing: border-box !important;",
    "  color: #0F172A !important;",
    "  font-size: 11.5px !important;",
    "  font-weight: 700 !important;",
    "  overflow: hidden !important;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .ih-filter-pill-btn span {",
    "  overflow: hidden !important;",
    "  text-overflow: ellipsis !important;",
    "  white-space: nowrap !important;",
    "  min-width: 0 !important;",
    "  flex: 1 1 auto !important;",
    "  text-align: left !important;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .ih-filter-pill-btn svg,",
    "body.android-ih-screen:not(.desktop-webpage-mode) .ih-select-pill-wrap svg {",
    "  width: 14px !important;",
    "  height: 14px !important;",
    "  flex-shrink: 0 !important;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .ih-select-pill {",
    "  width: 100% !important;",
    "  min-width: 0 !important;",
    "  border: none !important;",
    "  background: transparent !important;",
    "  color: #0F172A !important;",
    "  font-size: 11.5px !important;",
    "  font-weight: 700 !important;",
    "  outline: none !important;",
    "  padding: 0 !important;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .ih-toolbar-card .ih-new-btn {",
    "  display: none !important;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .bh-date-popover {",
    "  left: 0 !important;",
    "  right: auto !important;",
    "  min-width: 210px !important;",
    "  z-index: 40 !important;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) #invoice-history-table-anchor {",
    "  position: relative !important;",
    "  z-index: 3 !important;",
    "  width: 100% !important;",
    "  max-width: 100% !important;",
    "  overflow-x: hidden !important;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .ih-table-card {",
    "  background: transparent !important;",
    "  border: none !important;",
    "  box-shadow: none !important;",
    "  padding: 0 !important;",
    "  overflow: visible !important;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .ih-table-wrap {",
    "  display: none !important;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .ih-empty-box {",
    "  background: #FFFFFF !important;",
    "  border: 1px solid #DCE7F6 !important;",
    "  border-radius: 20px !important;",
    "  box-shadow: 0 8px 24px rgba(15, 45, 110, 0.08) !important;",
    "  padding: 28px 18px !important;",
    "  text-align: center !important;",
    "  color: #334155 !important;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-cards-list {",
    "  display: flex;",
    "  flex-direction: column;",
    "  gap: 14px;",
    "  width: 100%;",
    "  box-sizing: border-box;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-card {",
    "  background: #FFFFFF;",
    "  border: 1px solid #DCE7F6;",
    "  border-radius: 20px;",
    "  box-shadow: 0 8px 24px rgba(15, 45, 110, 0.08);",
    "  padding: 13px;",
    "  width: 100%;",
    "  box-sizing: border-box;",
    "  overflow: hidden;",
    "  display: flex;",
    "  flex-direction: column;",
    "  gap: 11px;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-head {",
    "  display: flex;",
    "  align-items: flex-start;",
    "  gap: 10px;",
    "  width: 100%;",
    "  min-width: 0;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-doc-tile {",
    "  width: 48px;",
    "  height: 48px;",
    "  min-width: 48px;",
    "  border-radius: 14px;",
    "  background: #EAF2FF;",
    "  border: 1px solid #D8E7FE;",
    "  color: #0066F5;",
    "  display: flex;",
    "  align-items: center;",
    "  justify-content: center;",
    "  flex-shrink: 0;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-head-body {",
    "  flex: 1 1 auto;",
    "  min-width: 0;",
    "  display: flex;",
    "  flex-direction: column;",
    "  gap: 5px;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-top-row {",
    "  display: flex;",
    "  align-items: center;",
    "  justify-content: space-between;",
    "  gap: 6px;",
    "  flex-wrap: wrap;",
    "  width: 100%;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-inv-no {",
    "  font-size: 16px;",
    "  font-weight: 800;",
    "  color: #0B1B4D;",
    "  letter-spacing: -0.02em;",
    "  line-height: 1.2;",
    "  min-width: 0;",
    "  word-break: break-word;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-badges-row {",
    "  display: inline-flex;",
    "  align-items: center;",
    "  gap: 5px;",
    "  flex-wrap: nowrap;",
    "  max-width: 100%;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-badge-trip,",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-badge-pay {",
    "  display: inline-flex;",
    "  align-items: center;",
    "  gap: 4px;",
    "  padding: 4px 8px;",
    "  border-radius: 8px;",
    "  font-size: 11px;",
    "  font-weight: 800;",
    "  line-height: 1.1;",
    "  white-space: nowrap;",
    "  border: 1px solid transparent;",
    "  box-sizing: border-box;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-badge-trip.completed {",
    "  background: #DCFCE7;",
    "  color: #15803D;",
    "  border-color: #BBF7D0;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-badge-trip.ongoing {",
    "  background: #DBEAFE;",
    "  color: #1D4ED8;",
    "  border-color: #BFDBFE;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-badge-trip.upcoming {",
    "  background: #FEF3C7;",
    "  color: #B45309;",
    "  border-color: #FDE68A;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-badge-trip.cancelled {",
    "  background: #FEE2E2;",
    "  color: #B91C1C;",
    "  border-color: #FECACA;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-badge-pay {",
    "  cursor: pointer;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-badge-pay.paid {",
    "  background: #DCFCE7;",
    "  color: #15803D;",
    "  border-color: #BBF7D0;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-badge-pay.unpaid {",
    "  background: #FEF3C7;",
    "  color: #B45309;",
    "  border-color: #FDE68A;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-date-line {",
    "  display: inline-flex;",
    "  align-items: center;",
    "  gap: 5px;",
    "  font-size: 12.5px;",
    "  font-weight: 700;",
    "  color: #1E293B;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-info-grid {",
    "  display: grid;",
    "  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);",
    "  gap: 10px;",
    "  padding-top: 2px;",
    "  width: 100%;",
    "  box-sizing: border-box;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-info-col {",
    "  display: flex;",
    "  flex-direction: column;",
    "  gap: 6px;",
    "  min-width: 0;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-info-col.right {",
    "  border-left: 1px solid #E2EBF6;",
    "  padding-left: 10px;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-info-item {",
    "  display: flex;",
    "  align-items: flex-start;",
    "  gap: 6px;",
    "  min-width: 0;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-info-item svg {",
    "  margin-top: 2px;",
    "  flex-shrink: 0;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-info-copy {",
    "  min-width: 0;",
    "  font-size: 12.5px;",
    "  line-height: 1.3;",
    "  color: #0F172A;",
    "  font-weight: 700;",
    "  word-break: break-word;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-info-lbl {",
    "  display: block;",
    "  font-size: 11px;",
    "  font-weight: 700;",
    "  color: #0066F5;",
    "  margin-bottom: 1px;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-amt-box {",
    "  background: #EAF3FF;",
    "  border: 1px solid #D7E7FD;",
    "  border-radius: 14px;",
    "  padding: 10px 10px 11px;",
    "  width: 100%;",
    "  box-sizing: border-box;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-amt-head {",
    "  display: flex;",
    "  align-items: center;",
    "  gap: 7px;",
    "  font-size: 13px;",
    "  font-weight: 800;",
    "  color: #0B1B4D;",
    "  margin-bottom: 8px;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-rs-chip {",
    "  width: 22px;",
    "  height: 22px;",
    "  border-radius: 7px;",
    "  background: #0066F5;",
    "  color: #FFFFFF;",
    "  display: inline-flex;",
    "  align-items: center;",
    "  justify-content: center;",
    "  font-size: 12px;",
    "  font-weight: 800;",
    "  flex-shrink: 0;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-amt-grid {",
    "  display: grid;",
    "  grid-template-columns: repeat(4, minmax(0, 1fr));",
    "  gap: 4px;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-amt-cell {",
    "  padding: 2px 5px;",
    "  border-left: 1px solid #C6DAF5;",
    "  min-width: 0;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-amt-cell:first-child {",
    "  border-left: none;",
    "  padding-left: 0;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-amt-lbl {",
    "  display: flex;",
    "  align-items: center;",
    "  gap: 3px;",
    "  font-size: 10px;",
    "  font-weight: 700;",
    "  color: #1E293B;",
    "  line-height: 1.2;",
    "  white-space: nowrap;",
    "  overflow: hidden;",
    "  text-overflow: ellipsis;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-amt-lbl svg {",
    "  flex-shrink: 0;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-amt-val {",
    "  font-size: 13.5px;",
    "  font-weight: 800;",
    "  color: #0B1B4D;",
    "  margin-top: 3px;",
    "  line-height: 1.2;",
    "  word-break: break-word;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-extra-bar {",
    "  background: #FFF0EF;",
    "  border: 1px solid #FDD7D4;",
    "  border-radius: 14px;",
    "  padding: 9px 11px;",
    "  display: grid;",
    "  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);",
    "  align-items: center;",
    "  gap: 8px;",
    "  width: 100%;",
    "  box-sizing: border-box;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-extra-item {",
    "  display: flex;",
    "  align-items: center;",
    "  gap: 9px;",
    "  min-width: 0;",
    "  background: transparent;",
    "  border: none;",
    "  padding: 0;",
    "  text-align: left;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-extra-item.total {",
    "  border-left: 1px solid #F7C6C2;",
    "  padding-left: 10px;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-extra-item.exp {",
    "  cursor: pointer;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-extra-circle {",
    "  width: 34px;",
    "  height: 34px;",
    "  min-width: 34px;",
    "  border-radius: 50%;",
    "  background: #EF4444;",
    "  color: #FFFFFF;",
    "  font-size: 16px;",
    "  font-weight: 800;",
    "  display: inline-flex;",
    "  align-items: center;",
    "  justify-content: center;",
    "  flex-shrink: 0;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-extra-wallet {",
    "  width: 34px;",
    "  height: 34px;",
    "  min-width: 34px;",
    "  border-radius: 10px;",
    "  background: #E0ECFF;",
    "  color: #0066F5;",
    "  display: inline-flex;",
    "  align-items: center;",
    "  justify-content: center;",
    "  flex-shrink: 0;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-extra-lbl {",
    "  font-size: 11px;",
    "  font-weight: 700;",
    "  line-height: 1.2;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-extra-lbl.red { color: #DC2626; }",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-extra-lbl.navy { color: #0B1B4D; }",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-extra-val {",
    "  font-size: 16px;",
    "  font-weight: 800;",
    "  line-height: 1.2;",
    "  margin-top: 1px;",
    "  word-break: break-word;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-extra-val.red { color: #DC2626; }",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-extra-val.navy { color: #0B1B4D; }",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-actions {",
    "  display: flex;",
    "  flex-direction: column;",
    "  gap: 8px;",
    "  width: 100%;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-btn-pdf {",
    "  width: 100%;",
    "  min-height: 41px;",
    "  border: none;",
    "  border-radius: 12px;",
    "  background: linear-gradient(135deg, #0066F5 0%, #0052D4 100%);",
    "  color: #FFFFFF;",
    "  font-size: 13.5px;",
    "  font-weight: 800;",
    "  display: inline-flex;",
    "  align-items: center;",
    "  justify-content: center;",
    "  gap: 8px;",
    "  box-shadow: 0 5px 14px rgba(0, 88, 223, 0.25);",
    "  cursor: pointer;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-btn-grid {",
    "  display: grid;",
    "  grid-template-columns: repeat(2, minmax(0, 1fr));",
    "  gap: 8px;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-btn-outline,",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-btn-delete {",
    "  width: 100%;",
    "  min-height: 36px;",
    "  padding: 0 8px;",
    "  border-radius: 11px;",
    "  font-size: 12px;",
    "  font-weight: 800;",
    "  display: inline-flex;",
    "  align-items: center;",
    "  justify-content: center;",
    "  gap: 6px;",
    "  cursor: pointer;",
    "  box-sizing: border-box;",
    "  white-space: nowrap;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-btn-outline {",
    "  background: #FFFFFF;",
    "  border: 1.5px solid #D5E2F4;",
    "  color: #0B1B4D;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .aih-btn-delete {",
    "  background: #FFF1F0;",
    "  border: 1.5px solid #FBC4C0;",
    "  color: #DC2626;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) .ih-table-footer {",
    "  margin-top: 12px !important;",
    "  background: #FFFFFF !important;",
    "  border: 1px solid #DCE7F6 !important;",
    "  border-radius: 14px !important;",
    "  padding: 10px 12px !important;",
    "  flex-wrap: wrap !important;",
    "  gap: 8px !important;",
    "  justify-content: center !important;",
    "}",
    "body.android-ih-screen:not(.desktop-webpage-mode) #android-bh-skyline-footer {",
    "  position: fixed;",
    "  left: 0;",
    "  right: 0;",
    "  bottom: 0;",
    "  width: 100%;",
    "  height: 112px;",
    "  pointer-events: none;",
    "  z-index: 1;",
    "  display: block;",
    "}",
    "body.android-ih-screen.android-ih-form-open:not(.desktop-webpage-mode) #android-bh-skyline-footer {",
    "  display: none !important;",
    "}",
    "@media (max-width: 360px) {",
    "  body.android-ih-screen:not(.desktop-webpage-mode) .aih-amt-grid {",
    "    grid-template-columns: repeat(2, minmax(0, 1fr));",
    "    gap: 8px;",
    "  }",
    "  body.android-ih-screen:not(.desktop-webpage-mode) .aih-amt-cell:nth-child(3) {",
    "    border-left: none;",
    "    padding-left: 0;",
    "  }",
    "  body.android-ih-screen:not(.desktop-webpage-mode) .aih-btn-outline,",
    "  body.android-ih-screen:not(.desktop-webpage-mode) .aih-btn-delete {",
    "    font-size: 11px;",
    "    padding: 0 5px;",
    "    gap: 4px;",
    "  }",
    "}"
  ).joinToString(" ")

  val androidInvoiceHistoryEnhancerJs = """
    (function(){
      if(window.__androidIhInstalled){
        if(typeof window.__androidIhSync === 'function'){ window.__androidIhSync(); }
        return;
      }
      window.__androidIhInstalled = true;
      var HERO_ART_SVG = '<svg class="android-bh-hero-art" viewBox="0 0 400 222" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">' +
        '<g opacity="0.16" fill="#93C5FD">' +
          '<path d="M98 68c16-14 42-22 68-18 18 2 30 14 48 16 14 2 22-8 38-6 18 2 34 12 46 26 8 9 10 22 4 30-8 10-22 6-30 14-6 6-4 18-14 22-12 5-28-4-40-10-16-8-34-4-48 8-10 8-26 14-38 8-12-6-10-24-22-34-12-10-32-12-34-26-2-12 10-20 22-30Z"/>' +
          '<path d="M276 112c10-6 26-8 38-2 10 6 18 18 14 28-4 10-18 14-28 10-12-4-20-16-24-26Z"/>' +
          '<path d="M36 92c12-8 26-6 36 2 8 8 10 22 4 32-8 12-24 14-34 6-10-8-14-30-6-40Z"/>' +
        '</g>' +
        '<path d="M312 64 Q358 76 404 98" fill="none" stroke="rgba(255,255,255,0.72)" stroke-width="2.2" stroke-linecap="round"/>' +
        '<g transform="translate(308,54) rotate(14)" fill="#FFFFFF">' +
          '<path d="M0 9 L14 6 L22 0 L25 1 L20 7 L29 7 L32 3 L34 4 L32 9 L34 14 L32 15 L29 11 L20 11 L25 17 L22 18 L14 12 L0 9 Z" transform="scale(0.85)"/>' +
        '</g>' +
        '<path d="M0 190 Q105 224 215 196 Q320 170 400 188 L400 222 L0 222 Z" fill="#DCEEFF"/>' +
        '<path d="M0 202 Q110 232 220 206 Q325 182 400 198 L400 222 L0 222 Z" fill="#F1F6FE"/>' +
      '</svg>';
      var RED_CAR_SVG = '<svg viewBox="0 0 40 28" width="36" height="26" xmlns="http://www.w3.org/2000/svg">' +
        '<path d="M8 14 L12 6 C13 4.5 14.5 4 16 4 H24 C25.5 4 27 4.5 28 6 L32 14 Z" fill="#DC2626"/>' +
        '<path d="M12.5 13 L14.8 7.5 C15.2 6.6 16 6.2 17 6.2 H23 C24 6.2 24.8 6.6 25.2 7.5 L27.5 13 Z" fill="#E0F2FE"/>' +
        '<rect x="3" y="13" width="34" height="9" rx="4" fill="#EF4444"/>' +
        '<rect x="6" y="15.5" width="5" height="3" rx="1.2" fill="#FEF08A"/>' +
        '<rect x="29" y="15.5" width="5" height="3" rx="1.2" fill="#FEF08A"/>' +
        '<circle cx="11" cy="22" r="4.2" fill="#1E293B"/><circle cx="11" cy="22" r="2" fill="#CBD5E1"/>' +
        '<circle cx="29" cy="22" r="4.2" fill="#1E293B"/><circle cx="29" cy="22" r="2" fill="#CBD5E1"/>' +
      '</svg>';
      var CLOUD_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" xmlns="http://www.w3.org/2000/svg">' +
        '<path d="M19.35 10.04A7.49 7.49 0 0 0 12 4C9.11 4 6.6 5.64 5.35 8.04A5.994 5.994 0 0 0 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96ZM12 10l4 4h-2.5v3h-3v-3H8l4-4Z"/>' +
      '</svg>';
      var SKYLINE_SVG = '<svg viewBox="0 0 400 112" preserveAspectRatio="none" width="100%" height="112" xmlns="http://www.w3.org/2000/svg">' +
        '<g fill="#9AC7FF" opacity="0.68">' +
          '<path d="M0 90 L0 64 L16 64 L16 54 L24 44 L32 54 L32 64 L44 64 L44 50 C44 36 62 28 62 28 C62 28 80 36 80 50 L80 64 L92 64 L92 48 L100 42 L108 48 L108 64 L124 64 L124 58 L138 58 L138 42 C138 28 158 18 158 18 C158 18 178 28 178 42 L178 58 L194 58 L194 46 L212 46 L212 58 L224 58 L224 26 L244 26 L244 58 L254 58 L254 44 L268 44 L268 58 L286 58 L286 30 L294 24 L302 30 L302 58 L318 58 L318 46 C318 32 338 20 338 20 C338 20 358 32 358 46 L358 58 L374 58 L374 44 L388 44 L388 58 L400 58 L400 90 Z"/>' +
        '</g>' +
        '<path d="M0 78 Q95 66 205 82 Q310 96 400 72 L400 112 L0 112 Z" fill="#0055E0"/>' +
        '<path d="M0 87 Q105 74 215 90 Q320 105 400 82 L400 112 L0 112 Z" fill="#FFFFFF" opacity="0.9"/>' +
        '<path d="M0 91 Q105 78 215 94 Q320 109 400 86 L400 112 L0 112 Z" fill="#004FC7"/>' +
      '</svg>';

      function esc(v){
        if(typeof escapeHtml === 'function') return escapeHtml(v);
        return String(v == null ? '' : v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
      }
      function escJsAttr(v){
        if(typeof escapeJsSingleQuotedAttr === 'function') return escapeJsSingleQuotedAttr(v);
        return String(v == null ? '' : v)
          .replace(/\\/g, '\\\\')
          .replace(/'/g, "\\'")
          .replace(/\r/g, '\\r')
          .replace(/\n/g, '\\n')
          .replace(/&/g, '&amp;')
          .replace(/"/g, '&quot;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
      }
      function inr(n){
        if(typeof formatInr === 'function') return formatInr(n);
        return '₹' + (Number(n) || 0).toLocaleString('en-IN');
      }
      function buildCard(b){
        var invNo = (typeof buildInvoiceNumber === 'function') ? buildInvoiceNumber(b) : (b.id || 'INV');
        var displayDate = (typeof isoDateToDdMmYyyy === 'function' ? isoDateToDdMmYyyy(b.tripDate) : '') || b.tripDate || '—';
        var tripBucket = (typeof getBookingHistoryBucket === 'function') ? getBookingHistoryBucket(b) : (b.tripStatus || 'Ongoing');
        var tripCls = tripBucket === 'Completed' ? 'completed' : tripBucket === 'Cancelled' ? 'cancelled' : tripBucket === 'Upcoming' ? 'upcoming' : 'ongoing';
        var tripLabel = esc(b.tripStatus || tripBucket);
        var isPaid = String(b.paymentStatus || '').toLowerCase() === 'paid';
        var rawChannel = String(b.paymentChannel || '').trim();
        var payText = isPaid ? ('Paid' + (rawChannel ? (' • ' + esc(rawChannel)) : '')) : 'Unpaid';
        var tripIcon = tripBucket === 'Completed'
          ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm-1.1 14.3-4-4 1.4-1.4 2.6 2.6 5.6-5.6 1.4 1.4Z"/></svg>'
          : tripBucket === 'Cancelled'
            ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm3.5 12.1-1.4 1.4L12 13.4l-2.1 2.1-1.4-1.4 2.1-2.1-2.1-2.1 1.4-1.4 2.1 2.1 2.1-2.1 1.4 1.4-2.1 2.1Z"/></svg>'
            : '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
        var payIcon = isPaid
          ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><rect x="2" y="5" width="20" height="14" rx="3"/><rect x="2" y="9" width="20" height="2.4" fill="#DCFCE7"/><rect x="5" y="14" width="6" height="2" rx="1" fill="#DCFCE7"/></svg>'
          : '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
        var vehType = (typeof formatSingularVehicleCategory === 'function') ? formatSingularVehicleCategory(b.vehicleCategory) : (b.vehicleCategory || 'Sedan');
        var vehLine = esc(vehType) + (b.vehicleModel ? (' - ' + esc(b.vehicleModel)) : '');
        var vehReg = b.vehicleNumber ? ('(' + esc(b.vehicleNumber) + ')') : '(N/A)';
        var driverLine = esc(b.driverName || 'Auto Assigned') + (b.driverPhone ? (' (' + esc(b.driverPhone) + ')') : '');
        var gstPct = Number(b.gstPercent) || 0;
        var tripExp = (typeof getBookingTripExpensesTotal === 'function') ? getBookingTripExpensesTotal(b) : 0;
        var idEsc = escJsAttr(b.id);
        return '<div class="aih-card">' +
          '<div class="aih-head">' +
            '<div class="aih-doc-tile" aria-hidden="true">' +
              '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h6"/></svg>' +
            '</div>' +
            '<div class="aih-head-body">' +
              '<div class="aih-top-row">' +
                '<div class="aih-inv-no">' + esc(invNo) + '</div>' +
                '<div class="aih-badges-row">' +
                  '<span class="aih-badge-trip ' + tripCls + '">' + tripIcon + '<span>' + tripLabel + '</span></span>' +
                  '<button type="button" class="aih-badge-pay ' + (isPaid ? 'paid' : 'unpaid') + '" onclick="toggleBookingPayment(\'' + idEsc + '\')" title="Tap to toggle payment status">' + payIcon + '<span>' + payText + '</span></button>' +
                '</div>' +
              '</div>' +
              '<div class="aih-date-line">' +
                '<svg width="14" height="14" viewBox="0 0 24 24" fill="#1E293B" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="3" fill="none" stroke="#1E293B" stroke-width="2.1"/><path d="M16 2v4M8 2v4M3 10h18" stroke="#1E293B" stroke-width="2.1"/></svg>' +
                '<span>Date: ' + esc(displayDate) + '</span>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="aih-info-grid">' +
            '<div class="aih-info-col">' +
              '<div class="aih-info-item">' +
                '<svg width="16" height="16" viewBox="0 0 24 24" fill="#0066F5"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>' +
                '<div class="aih-info-copy"><span class="aih-info-lbl">Customer</span>' + esc(b.customerName || 'Customer') + '</div>' +
              '</div>' +
              '<div class="aih-info-item">' +
                '<svg width="15" height="15" viewBox="0 0 24 24" fill="#0B3B8C"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>' +
                '<div class="aih-info-copy">' + esc(b.customerPhone || 'N/A') + '</div>' +
              '</div>' +
              '<div class="aih-info-item">' +
                '<svg width="15" height="15" viewBox="0 0 24 24" fill="#EF4444"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"/></svg>' +
                '<div class="aih-info-copy"><div>' + esc(b.pickupLocation || 'Pickup') + '</div><div>' + esc(b.dropLocation || 'Drop') + '</div></div>' +
              '</div>' +
            '</div>' +
            '<div class="aih-info-col right">' +
              '<div class="aih-info-item">' +
                '<svg width="16" height="16" viewBox="0 0 24 24" fill="#0066F5"><path d="M5 11l1.5-4.5A2 2 0 0 1 8.4 5h7.2a2 2 0 0 1 1.9 1.5L19 11h1a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-1a1.5 1.5 0 0 1-3 0H8a1.5 1.5 0 0 1-3 0H4a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1h1Zm2.3 0h9.4l-1.1-3.4a.5.5 0 0 0-.5-.4H8.9a.5.5 0 0 0-.5.4L7.3 11Z"/></svg>' +
                '<div class="aih-info-copy"><span class="aih-info-lbl">Vehicle</span><div>' + vehLine + '</div><div>' + vehReg + '</div></div>' +
              '</div>' +
              '<div class="aih-info-item">' +
                '<svg width="16" height="16" viewBox="0 0 24 24" fill="#0066F5"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>' +
                '<div class="aih-info-copy"><span class="aih-info-lbl">Driver</span>' + driverLine + '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="aih-amt-box">' +
            '<div class="aih-amt-head"><span class="aih-rs-chip">₹</span><span>Invoice Amount Details</span></div>' +
            '<div class="aih-amt-grid">' +
              '<div class="aih-amt-cell"><div class="aih-amt-lbl"><svg width="12" height="12" viewBox="0 0 24 24" fill="#0066F5"><path d="M5 11l1.5-4.5A2 2 0 0 1 8.4 5h7.2a2 2 0 0 1 1.9 1.5L19 11h1v7h-3a1.5 1.5 0 0 1-3 0H10a1.5 1.5 0 0 1-3 0H4v-7h1Z"/></svg><span>Base Fare</span></div><div class="aih-amt-val">' + inr(b.baseAmount) + '</div></div>' +
              '<div class="aih-amt-cell"><div class="aih-amt-lbl"><svg width="12" height="12" viewBox="0 0 24 24" fill="#0066F5"><path d="M4 5h16v3H4V5Zm2 4h3v11H6V9Zm9 0h3v11h-3V9Zm-6 2h6v3H9v-3Z"/></svg><span>Toll</span></div><div class="aih-amt-val">' + inr(b.tollCharges) + '</div></div>' +
              '<div class="aih-amt-cell"><div class="aih-amt-lbl"><svg width="12" height="12" viewBox="0 0 24 24" fill="#0066F5"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M9 17V7h4.2a3.2 3.2 0 0 1 0 6.4H11V17H9Zm2-5.4h2a1.4 1.4 0 0 0 0-2.8h-2v2.8Z" fill="#FFFFFF"/></svg><span>Parking</span></div><div class="aih-amt-val">' + inr(b.parkingCharges || 0) + '</div></div>' +
              '<div class="aih-amt-cell"><div class="aih-amt-lbl"><svg width="12" height="12" viewBox="0 0 24 24" fill="#0066F5"><rect x="2" y="5" width="20" height="14" rx="4"/><text x="12" y="15" text-anchor="middle" font-size="8.5" font-weight="800" fill="#FFFFFF" font-family="sans-serif">GST</text></svg><span>GST (' + gstPct + '%)</span></div><div class="aih-amt-val">' + inr(b.gstAmount) + '</div></div>' +
            '</div>' +
          '</div>' +
          '<div class="aih-extra-bar">' +
            '<button type="button" class="aih-extra-item exp" onclick="openTripExpenseEditor(\'' + idEsc + '\')" title="Tap to edit trip expenses">' +
              '<span class="aih-extra-circle">₹</span>' +
              '<div><div class="aih-extra-lbl red">Trip Expenses</div><div class="aih-extra-val red">' + inr(tripExp) + '</div></div>' +
            '</button>' +
            '<div class="aih-extra-item total">' +
              '<span class="aih-extra-wallet"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M16 12h6"/><circle cx="17.5" cy="12" r="1" fill="currentColor"/></svg></span>' +
              '<div><div class="aih-extra-lbl navy">Total Amount</div><div class="aih-extra-val navy">' + inr(b.totalAmount) + '</div></div>' +
            '</div>' +
          '</div>' +
          '<div class="aih-actions">' +
            '<button type="button" class="aih-btn-pdf" onclick="downloadBookingInvoiceDoc(\'' + idEsc + '\')">' +
              '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg>' +
              '<span>Download Invoice PDF</span>' +
            '</button>' +
            '<div class="aih-btn-grid">' +
              '<button type="button" class="aih-btn-outline" onclick="openBookingModal(\'' + idEsc + '\', true)">' +
                '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>' +
                '<span>Edit Details</span>' +
              '</button>' +
              '<button type="button" class="aih-btn-outline" onclick="openBookingTripDetailsModal(\'' + idEsc + '\')">' +
                '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>' +
                '<span>View Trip Details</span>' +
              '</button>' +
              '<button type="button" class="aih-btn-outline" onclick="openTripExpenseEditor(\'' + idEsc + '\')">' +
                '<span style="font-weight:800;">₹</span>' +
                '<span>Edit Expenses</span>' +
              '</button>' +
              '<button type="button" class="aih-btn-delete" onclick="deleteBooking(\'' + idEsc + '\')">' +
                '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>' +
                '<span>Delete</span>' +
              '</button>' +
            '</div>' +
          '</div>' +
        '</div>';
      }

      var syncingIh = false;
      var tableObs = null;
      var observedAnchor = null;

      function renderCards(){
        if(syncingIh) return;
        var anchor = document.getElementById('invoice-history-table-anchor');
        if(!anchor) return;
        var tableWrap = anchor.querySelector('.ih-table-wrap');
        var existingList = anchor.querySelector('.aih-cards-list');
        if(!tableWrap){
          if(existingList && existingList.parentNode) existingList.parentNode.removeChild(existingList);
          return;
        }
        syncingIh = true;
        try {
          var filtered = (typeof getFilteredInvoicesList === 'function')
            ? getFilteredInvoicesList()
            : ((typeof state !== 'undefined' && Array.isArray(state.bookings)) ? state.bookings : []);
          var pageSize = 10;
          var totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
          var curPage = Math.min(Math.max(1, Number(typeof state !== 'undefined' ? state.invoiceHistoryPage : 1) || 1), totalPages);
          var startIdx = (curPage - 1) * pageSize;
          var pageRows = filtered.slice(startIdx, startIdx + pageSize);
          var html = pageRows.map(buildCard).join('');
          var cardHost = anchor.querySelector('.ih-table-card') || anchor;
          if(!existingList){
            existingList = document.createElement('div');
            existingList.className = 'aih-cards-list';
            cardHost.insertBefore(existingList, cardHost.firstChild);
          }
          existingList.innerHTML = html;
        } finally {
          syncingIh = false;
        }
      }

      function syncIh(){
        if(syncingIh) return;
        var isDesk = document.body.classList.contains('desktop-webpage-mode');
        var section = document.getElementById('section-content');
        var isIh = !isDesk && !!(section && section.querySelector('.ih-hero-bar') && document.getElementById('invoice-history-table-anchor'));
        if(!isIh){
          document.body.classList.remove('android-ih-screen', 'android-ih-form-open');
          if(tableObs){ tableObs.disconnect(); observedAnchor = null; }
          var isBhNow = !!(section && section.querySelector('.bh-hero-bar') && document.getElementById('booking-history-cards-anchor'));
          var isGtNow = !!(section && section.querySelector('.gt-hero-bar') && section.querySelector('.gt-sheet-card'));
          var isTeNow = !!(section && section.querySelector('.te-hero-bar'));
          if(!isBhNow && !isGtNow && !isTeNow && !document.body.classList.contains('android-bh-screen') && !document.body.classList.contains('android-gt-screen') && !document.body.classList.contains('android-te-screen')){
            var oldFooter = document.getElementById('android-bh-skyline-footer');
            if(oldFooter && oldFooter.parentNode) oldFooter.parentNode.removeChild(oldFooter);
            var oldCi = document.querySelector('#cloud-sync-connect-pill .android-bh-cloud-icon');
            if(oldCi && oldCi.parentNode) oldCi.parentNode.removeChild(oldCi);
            var oldCar = document.getElementById('module-top-car-icon');
            if(oldCar && oldCar.dataset && typeof oldCar.dataset.androidBhOrig !== 'undefined'){
              oldCar.innerHTML = oldCar.dataset.androidBhOrig;
              delete oldCar.dataset.androidBhOrig;
            }
          }
          return;
        }
        syncingIh = true;
        try {
          document.body.classList.add('android-ih-screen');
          var hasForm = !!section.querySelector('.cbf-card, .cbf-section, form');
          document.body.classList.toggle('android-ih-form-open', hasForm);

          var wave = document.getElementById('module-wave-backdrop');
          if(wave && !wave.querySelector('.android-bh-hero-art')){
            wave.insertAdjacentHTML('beforeend', HERO_ART_SVG);
          }
          var car = document.getElementById('module-top-car-icon');
          if(car && !car.querySelector('svg')){
            if(typeof car.dataset.androidBhOrig === 'undefined'){ car.dataset.androidBhOrig = car.innerHTML; }
            car.innerHTML = RED_CAR_SVG;
          }
          var syncBtn = document.getElementById('cloud-sync-connect-pill');
          if(syncBtn && !syncBtn.querySelector('.android-bh-cloud-icon')){
            var ci = document.createElement('span');
            ci.className = 'android-bh-cloud-icon';
            ci.innerHTML = CLOUD_SVG;
            syncBtn.insertBefore(ci, syncBtn.firstChild);
          }
          var titleWrap = section.querySelector('.ih-hero-left > div:last-child');
          if(titleWrap && !titleWrap.querySelector('.android-ih-subtitle')){
            var sub = document.createElement('div');
            sub.className = 'android-ih-subtitle';
            sub.textContent = 'View and manage your invoices';
            titleWrap.appendChild(sub);
          }
          var footer = document.getElementById('android-bh-skyline-footer');
          if(!footer){
            footer = document.createElement('div');
            footer.id = 'android-bh-skyline-footer';
            footer.innerHTML = SKYLINE_SVG;
            document.body.appendChild(footer);
          }
          var anchor = document.getElementById('invoice-history-table-anchor');
          if(anchor && observedAnchor !== anchor && typeof MutationObserver !== 'undefined'){
            if(tableObs){ tableObs.disconnect(); }
            tableObs = new MutationObserver(function(){ renderCards(); });
            tableObs.observe(anchor, { childList: true, subtree: false });
            observedAnchor = anchor;
          }
        } finally {
          syncingIh = false;
        }
        renderCards();
      }
      window.__androidIhSync = syncIh;
      syncIh();
      var target = document.getElementById('section-content') || document.body;
      if(typeof MutationObserver !== 'undefined'){
        window.__androidIhObserver = new MutationObserver(function(){ syncIh(); });
        window.__androidIhObserver.observe(target, { childList: true, subtree: false });
      }
    })();
  """.trimIndent()

  // Android-app-only GST Tax Details screen design matching the user's approved reference screenshot.
  // Scoped strictly to body.android-gt-screen:not(.desktop-webpage-mode); zero impact on public/, desktop, or tablet UI.
  val androidGstTaxCss = listOf(
    "body.android-gt-screen:not(.desktop-webpage-mode),",
    "body.android-gt-screen:not(.desktop-webpage-mode) .crm-main {",
    "  background: #F1F6FE !important;",
    "  overflow-x: hidden !important;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .crm-main {",
    "  padding: 12px 12px 118px !important;",
    "  min-height: 100vh !important;",
    "  position: relative !important;",
    "  box-sizing: border-box !important;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) #module-wave-backdrop {",
    "  display: block !important;",
    "  position: absolute !important;",
    "  top: 0 !important;",
    "  left: 0 !important;",
    "  right: 0 !important;",
    "  height: 162px !important;",
    "  border-radius: 0 !important;",
    "  background: linear-gradient(155deg, #0047CC 0%, #0066E8 48%, #1584FF 100%) !important;",
    "  box-shadow: none !important;",
    "  overflow: hidden !important;",
    "  z-index: 0 !important;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) #module-wave-backdrop .android-bh-hero-art {",
    "  position: absolute;",
    "  inset: 0;",
    "  width: 100%;",
    "  height: 100%;",
    "  display: block;",
    "  pointer-events: none;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .top-command-bar {",
    "  position: relative !important;",
    "  z-index: 5 !important;",
    "  margin-bottom: 10px !important;",
    "  min-height: 44px !important;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .blue-drawer-btn {",
    "  width: 44px !important;",
    "  height: 44px !important;",
    "  border-radius: 12px !important;",
    "  background: linear-gradient(180deg, #1E90FF 0%, #0062E3 100%) !important;",
    "  color: #FFFFFF !important;",
    "  border: 1px solid rgba(255, 255, 255, 0.25) !important;",
    "  box-shadow: 0 5px 14px rgba(0, 32, 110, 0.28) !important;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) #cloud-sync-connect-pill {",
    "  background: #FFFFFF !important;",
    "  border: 1.5px solid #F59E0B !important;",
    "  color: #D97706 !important;",
    "  padding: 7px 14px !important;",
    "  box-shadow: 0 4px 12px rgba(0, 32, 110, 0.16) !important;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) #cloud-sync-connect-pill .sync-pill-dot {",
    "  display: none !important;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) #cloud-sync-connect-pill .android-bh-cloud-icon {",
    "  display: inline-flex !important;",
    "  align-items: center;",
    "  color: #EA580C;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) #module-top-car-icon {",
    "  display: inline-flex !important;",
    "  align-items: center !important;",
    "  justify-content: center !important;",
    "  width: 38px !important;",
    "  height: 30px !important;",
    "  font-size: 0 !important;",
    "  margin-left: 2px !important;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .gt-hero-bar {",
    "  position: relative !important;",
    "  z-index: 4 !important;",
    "  background: transparent !important;",
    "  border: none !important;",
    "  box-shadow: none !important;",
    "  padding: 0 2px !important;",
    "  margin: 0 0 22px 0 !important;",
    "  display: flex !important;",
    "  align-items: center !important;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .gt-hero-primary-btn {",
    "  display: none !important;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .gt-hero-left {",
    "  display: flex !important;",
    "  align-items: center !important;",
    "  gap: 10px !important;",
    "  width: 100% !important;",
    "  min-width: 0 !important;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .gt-hero-bar .back-white-btn {",
    "  display: inline-flex !important;",
    "  align-items: center !important;",
    "  justify-content: center !important;",
    "  width: 42px !important;",
    "  height: 34px !important;",
    "  min-width: 42px !important;",
    "  border-radius: 10px !important;",
    "  background: #FFFFFF !important;",
    "  color: #0B1B4D !important;",
    "  border: none !important;",
    "  font-size: 18px !important;",
    "  font-weight: 800 !important;",
    "  box-shadow: 0 4px 12px rgba(0, 32, 110, 0.22) !important;",
    "  padding: 0 !important;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .gt-hero-icon-tile {",
    "  width: 44px !important;",
    "  height: 44px !important;",
    "  min-width: 44px !important;",
    "  border-radius: 12px !important;",
    "  background: linear-gradient(145deg, rgba(125, 195, 255, 0.55) 0%, rgba(15, 108, 240, 0.72) 100%) !important;",
    "  border: 1.5px solid rgba(255, 255, 255, 0.35) !important;",
    "  color: #FFFFFF !important;",
    "  font-size: 24px !important;",
    "  font-weight: 800 !important;",
    "  display: flex !important;",
    "  align-items: center !important;",
    "  justify-content: center !important;",
    "  box-shadow: 0 4px 12px rgba(0, 32, 110, 0.22) !important;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .gt-hero-left > div:last-child {",
    "  border-left: 1.5px solid rgba(255, 255, 255, 0.52) !important;",
    "  padding-left: 10px !important;",
    "  min-width: 0 !important;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .gt-hero-title {",
    "  color: #FFFFFF !important;",
    "  font-size: 22px !important;",
    "  font-weight: 800 !important;",
    "  line-height: 1.15 !important;",
    "  margin: 0 !important;",
    "  letter-spacing: -0.02em !important;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .gt-hero-breadcrumb {",
    "  display: block !important;",
    "  color: rgba(255, 255, 255, 0.92) !important;",
    "  font-size: 11px !important;",
    "  font-weight: 600 !important;",
    "  margin-top: 2px !important;",
    "  line-height: 1.2 !important;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .gt-summary-header-card {",
    "  position: relative !important;",
    "  z-index: 4 !important;",
    "  background: #FFFFFF !important;",
    "  border: 1px solid #DCE7F6 !important;",
    "  border-radius: 18px !important;",
    "  box-shadow: 0 8px 22px rgba(15, 45, 110, 0.08) !important;",
    "  padding: 13px !important;",
    "  margin-bottom: 13px !important;",
    "  width: 100% !important;",
    "  box-sizing: border-box !important;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .gt-sh-title-row {",
    "  display: flex !important;",
    "  align-items: center !important;",
    "  gap: 8px !important;",
    "  margin-bottom: 4px !important;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .gt-sh-percent {",
    "  color: #0066F5 !important;",
    "  font-size: 22px !important;",
    "  font-weight: 800 !important;",
    "  line-height: 1 !important;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .gt-sh-title {",
    "  color: #0B1B4D !important;",
    "  font-size: 19px !important;",
    "  font-weight: 800 !important;",
    "  margin: 0 !important;",
    "  line-height: 1.15 !important;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .gt-sh-sub {",
    "  color: #1E293B !important;",
    "  font-size: 12.5px !important;",
    "  font-weight: 600 !important;",
    "  line-height: 1.35 !important;",
    "  margin: 0 0 11px 0 !important;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .gt-sh-actions {",
    "  display: grid !important;",
    "  grid-template-columns: minmax(0, 1.08fr) minmax(0, 1fr) !important;",
    "  gap: 9px !important;",
    "  width: 100% !important;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .gt-btn-primary,",
    "body.android-gt-screen:not(.desktop-webpage-mode) .gt-btn-outline {",
    "  width: 100% !important;",
    "  min-height: 40px !important;",
    "  padding: 0 8px !important;",
    "  border-radius: 11px !important;",
    "  font-size: 12px !important;",
    "  font-weight: 800 !important;",
    "  display: inline-flex !important;",
    "  align-items: center !important;",
    "  justify-content: center !important;",
    "  gap: 6px !important;",
    "  box-sizing: border-box !important;",
    "  white-space: nowrap !important;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .gt-btn-primary {",
    "  background: linear-gradient(135deg, #0066F5 0%, #0052D4 100%) !important;",
    "  color: #FFFFFF !important;",
    "  border: none !important;",
    "  box-shadow: 0 5px 14px rgba(0, 88, 223, 0.25) !important;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .gt-btn-outline {",
    "  background: #FFFFFF !important;",
    "  color: #0B1B4D !important;",
    "  border: 1.5px solid #D5E2F4 !important;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .gt-sheet-card {",
    "  position: relative !important;",
    "  z-index: 3 !important;",
    "  background: transparent !important;",
    "  border: none !important;",
    "  box-shadow: none !important;",
    "  padding: 0 !important;",
    "  width: 100% !important;",
    "  overflow: visible !important;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .gt-table-wrap,",
    "body.android-gt-screen:not(.desktop-webpage-mode) .gt-footer-bar {",
    "  display: none !important;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .agt-cards-list {",
    "  display: flex;",
    "  flex-direction: column;",
    "  gap: 13px;",
    "  width: 100%;",
    "  box-sizing: border-box;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .agt-card {",
    "  background: #FFFFFF;",
    "  border: 1px solid #DCE7F6;",
    "  border-radius: 18px;",
    "  box-shadow: 0 8px 22px rgba(15, 45, 110, 0.08);",
    "  padding: 12px;",
    "  width: 100%;",
    "  box-sizing: border-box;",
    "  overflow: hidden;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .agt-head {",
    "  display: flex;",
    "  align-items: center;",
    "  gap: 9px;",
    "  padding-bottom: 9px;",
    "  border-bottom: 1px solid #E6EDF7;",
    "  min-width: 0;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .agt-head svg {",
    "  flex-shrink: 0;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .agt-title {",
    "  font-size: 15.5px;",
    "  font-weight: 800;",
    "  color: #0B1B4D;",
    "  line-height: 1.25;",
    "  word-break: break-word;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .agt-info-list {",
    "  display: flex;",
    "  flex-direction: column;",
    "  gap: 5px;",
    "  padding: 9px 2px;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .agt-info-row {",
    "  display: flex;",
    "  align-items: flex-start;",
    "  gap: 8px;",
    "  font-size: 13px;",
    "  font-weight: 700;",
    "  color: #0B1B4D;",
    "  line-height: 1.3;",
    "  min-width: 0;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .agt-info-row svg {",
    "  margin-top: 2px;",
    "  flex-shrink: 0;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .agt-info-row span {",
    "  word-break: break-word;",
    "  min-width: 0;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .agt-rev-box {",
    "  background: #EAF3FF;",
    "  border: 1px solid #D7E7FD;",
    "  border-radius: 13px;",
    "  padding: 9px 10px;",
    "  width: 100%;",
    "  box-sizing: border-box;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .agt-rev-grid {",
    "  display: grid;",
    "  grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1.05fr);",
    "  align-items: center;",
    "  gap: 4px;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .agt-rev-col {",
    "  padding: 2px 6px;",
    "  border-left: 1px solid #9EC3F0;",
    "  min-width: 0;",
    "  text-align: center;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .agt-rev-col.primary {",
    "  border-left: none;",
    "  padding-left: 0;",
    "  text-align: left;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .agt-rev-top {",
    "  display: flex;",
    "  align-items: center;",
    "  gap: 5px;",
    "  font-size: 11px;",
    "  font-weight: 800;",
    "  color: #0B1B4D;",
    "  line-height: 1.2;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .agt-rev-lbl {",
    "  font-size: 10px;",
    "  font-weight: 700;",
    "  color: #0B1B4D;",
    "  line-height: 1.2;",
    "  white-space: nowrap;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .agt-rev-val {",
    "  font-size: 15px;",
    "  font-weight: 800;",
    "  margin-top: 3px;",
    "  line-height: 1.15;",
    "  word-break: break-word;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .agt-rev-val.big {",
    "  font-size: 19px;",
    "  padding-left: 20px;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .agt-rev-val.green { color: #15803D; }",
    "body.android-gt-screen:not(.desktop-webpage-mode) .agt-rev-val.blue { color: #005CE6; }",
    "body.android-gt-screen:not(.desktop-webpage-mode) .agt-total-card {",
    "  margin-top: 13px;",
    "  background: #EAF3FF;",
    "  border: 1.5px solid #C8DCF6;",
    "  border-radius: 16px;",
    "  box-shadow: 0 8px 20px rgba(15, 45, 110, 0.08);",
    "  padding: 11px 12px;",
    "  width: 100%;",
    "  box-sizing: border-box;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .agt-total-head {",
    "  display: grid;",
    "  grid-template-columns: minmax(0, 1.32fr) minmax(0, 1.75fr);",
    "  align-items: center;",
    "  gap: 8px;",
    "  margin-bottom: 5px;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .agt-total-hl {",
    "  display: flex;",
    "  align-items: center;",
    "  gap: 6px;",
    "  font-size: 12px;",
    "  font-weight: 800;",
    "  color: #0B1B4D;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .agt-total-hr {",
    "  border-left: 1px solid #9EC3F0;",
    "  padding-left: 9px;",
    "  font-size: 12px;",
    "  font-weight: 800;",
    "  color: #0B1B4D;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .agt-total-grid {",
    "  display: grid;",
    "  grid-template-columns: minmax(0, 1.32fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr);",
    "  align-items: center;",
    "  gap: 4px;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .agt-total-rev {",
    "  font-size: 22px;",
    "  font-weight: 800;",
    "  color: #0052D4;",
    "  line-height: 1.15;",
    "  padding-left: 20px;",
    "  word-break: break-word;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) .agt-empty-card {",
    "  background: #FFFFFF;",
    "  border: 1px solid #DCE7F6;",
    "  border-radius: 18px;",
    "  padding: 28px 18px;",
    "  text-align: center;",
    "  color: #475569;",
    "  font-size: 13.5px;",
    "  font-weight: 600;",
    "  box-shadow: 0 8px 22px rgba(15, 45, 110, 0.08);",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) #android-bh-skyline-footer {",
    "  position: fixed;",
    "  left: 0;",
    "  right: 0;",
    "  bottom: 0;",
    "  width: 100%;",
    "  height: 112px;",
    "  pointer-events: none;",
    "  z-index: 1;",
    "  display: block;",
    "}",
    "@media (max-width: 360px) {",
    "  body.android-gt-screen:not(.desktop-webpage-mode) .gt-btn-primary,",
    "  body.android-gt-screen:not(.desktop-webpage-mode) .gt-btn-outline {",
    "    font-size: 10.5px !important;",
    "    padding: 0 5px !important;",
    "    gap: 4px !important;",
    "  }",
    "  body.android-gt-screen:not(.desktop-webpage-mode) .agt-rev-grid,",
    "  body.android-gt-screen:not(.desktop-webpage-mode) .agt-total-grid {",
    "    grid-template-columns: repeat(2, minmax(0, 1fr));",
    "    gap: 8px;",
    "  }",
    "  body.android-gt-screen:not(.desktop-webpage-mode) .agt-rev-col:nth-child(3) {",
    "    border-left: none;",
    "    padding-left: 0;",
    "  }",
    "  body.android-gt-screen:not(.desktop-webpage-mode) .agt-rev-val.big,",
    "  body.android-gt-screen:not(.desktop-webpage-mode) .agt-total-rev {",
    "    padding-left: 0;",
    "  }",
    "  body.android-gt-screen:not(.desktop-webpage-mode) .agt-rev-col {",
    "    text-align: left;",
    "  }",
    "  body.android-gt-screen:not(.desktop-webpage-mode) .agt-total-head {",
    "    grid-template-columns: 1fr;",
    "    gap: 2px;",
    "  }",
    "  body.android-gt-screen:not(.desktop-webpage-mode) .agt-total-hr {",
    "    border-left: none;",
    "    padding-left: 0;",
    "  }",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode).android-gt-pdf-downloading #modal-backdrop,",
    "body.android-gt-screen:not(.desktop-webpage-mode) #modal-backdrop.agt-no-overlay,",
    "body.android-gt-screen:not(.desktop-webpage-mode) .mobile-sidebar-backdrop:not(.open) {",
    "  display: none !important;",
    "  background: transparent !important;",
    "  opacity: 0 !important;",
    "  visibility: hidden !important;",
    "  pointer-events: none !important;",
    "}",
    "body.android-gt-screen:not(.desktop-webpage-mode) #android-gt-pdf-toast {",
    "  position: fixed !important;",
    "  left: 50% !important;",
    "  bottom: 18px !important;",
    "  transform: translateX(-50%) !important;",
    "  z-index: 30 !important;",
    "  background: #0F2B5B !important;",
    "  color: #FFFFFF !important;",
    "  border-radius: 999px !important;",
    "  padding: 7px 14px !important;",
    "  font-size: 12px !important;",
    "  font-weight: 800 !important;",
    "  white-space: nowrap !important;",
    "  pointer-events: none !important;",
    "  box-shadow: 0 4px 14px rgba(15, 43, 91, 0.24) !important;",
    "}",
    "@media print {",
    "  #android-bh-skyline-footer, .android-bh-hero-art, #android-gt-pdf-toast {",
    "    display: none !important;",
    "  }",
    "}"
  ).joinToString(" ")

  val androidGstTaxEnhancerJs = """
    (function(){
      if(window.__androidGtInstalled){
        if(typeof window.__androidGtSync === 'function'){ window.__androidGtSync(); }
        return;
      }
      window.__androidGtInstalled = true;
      var HERO_ART_SVG = '<svg class="android-bh-hero-art" viewBox="0 0 400 162" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">' +
        '<g opacity="0.16" fill="#93C5FD">' +
          '<path d="M98 40c16-14 42-22 68-18 18 2 30 14 48 16 14 2 22-8 38-6 18 2 34 12 46 26 8 9 10 22 4 30-8 10-22 6-30 14-6 6-4 18-14 22-12 5-28-4-40-10-16-8-34-4-48 8-10 8-26 14-38 8-12-6-10-24-22-34-12-10-32-12-34-26-2-12 10-20 22-30Z"/>' +
          '<path d="M276 74c10-6 26-8 38-2 10 6 18 18 14 28-4 10-18 14-28 10-12-4-20-16-24-26Z"/>' +
        '</g>' +
        '<path d="M312 78 Q358 92 404 114" fill="none" stroke="rgba(255,255,255,0.75)" stroke-width="2.2" stroke-linecap="round"/>' +
        '<g transform="translate(308,68) rotate(14)" fill="#FFFFFF">' +
          '<path d="M0 9 L14 6 L22 0 L25 1 L20 7 L29 7 L32 3 L34 4 L32 9 L34 14 L32 15 L29 11 L20 11 L25 17 L22 18 L14 12 L0 9 Z" transform="scale(0.85)"/>' +
        '</g>' +
        '<path d="M0 132 Q115 162 240 136 Q335 118 400 134 L400 162 L0 162 Z" fill="#DCEEFF"/>' +
        '<path d="M0 144 Q120 170 245 146 Q340 128 400 142 L400 162 L0 162 Z" fill="#F1F6FE"/>' +
      '</svg>';
      var RED_CAR_SVG = '<svg viewBox="0 0 40 28" width="36" height="26" xmlns="http://www.w3.org/2000/svg">' +
        '<path d="M8 14 L12 6 C13 4.5 14.5 4 16 4 H24 C25.5 4 27 4.5 28 6 L32 14 Z" fill="#DC2626"/>' +
        '<path d="M12.5 13 L14.8 7.5 C15.2 6.6 16 6.2 17 6.2 H23 C24 6.2 24.8 6.6 25.2 7.5 L27.5 13 Z" fill="#E0F2FE"/>' +
        '<rect x="3" y="13" width="34" height="9" rx="4" fill="#EF4444"/>' +
        '<rect x="6" y="15.5" width="5" height="3" rx="1.2" fill="#FEF08A"/>' +
        '<rect x="29" y="15.5" width="5" height="3" rx="1.2" fill="#FEF08A"/>' +
        '<circle cx="11" cy="22" r="4.2" fill="#1E293B"/><circle cx="11" cy="22" r="2" fill="#CBD5E1"/>' +
        '<circle cx="29" cy="22" r="4.2" fill="#1E293B"/><circle cx="29" cy="22" r="2" fill="#CBD5E1"/>' +
      '</svg>';
      var CLOUD_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" xmlns="http://www.w3.org/2000/svg">' +
        '<path d="M19.35 10.04A7.49 7.49 0 0 0 12 4C9.11 4 6.6 5.64 5.35 8.04A5.994 5.994 0 0 0 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96ZM12 10l4 4h-2.5v3h-3v-3H8l4-4Z"/>' +
      '</svg>';
      var SKYLINE_SVG = '<svg viewBox="0 0 400 112" preserveAspectRatio="none" width="100%" height="112" xmlns="http://www.w3.org/2000/svg">' +
        '<g fill="#9AC7FF" opacity="0.68">' +
          '<path d="M0 90 L0 64 L16 64 L16 54 L24 44 L32 54 L32 64 L44 64 L44 50 C44 36 62 28 62 28 C62 28 80 36 80 50 L80 64 L92 64 L92 48 L100 42 L108 48 L108 64 L124 64 L124 58 L138 58 L138 42 C138 28 158 18 158 18 C158 18 178 28 178 42 L178 58 L194 58 L194 46 L212 46 L212 58 L224 58 L224 26 L244 26 L244 58 L254 58 L254 44 L268 44 L268 58 L286 58 L286 30 L294 24 L302 30 L302 58 L318 58 L318 46 C318 32 338 20 338 20 C338 20 358 32 358 46 L358 58 L374 58 L374 44 L388 44 L388 58 L400 58 L400 90 Z"/>' +
        '</g>' +
        '<path d="M0 78 Q95 66 205 82 Q310 96 400 72 L400 112 L0 112 Z" fill="#0055E0"/>' +
        '<path d="M0 87 Q105 74 215 90 Q320 105 400 82 L400 112 L0 112 Z" fill="#FFFFFF" opacity="0.9"/>' +
        '<path d="M0 91 Q105 78 215 94 Q320 109 400 86 L400 112 L0 112 Z" fill="#004FC7"/>' +
      '</svg>';
      var LAYERS_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="#0066F5" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2"/><path d="M2 12l10 5 10-5" fill="none" stroke="#0066F5" stroke-width="2.2" stroke-linejoin="round"/><path d="M2 17l10 5 10-5" fill="none" stroke="#0066F5" stroke-width="2.2" stroke-linejoin="round"/></svg>';

      function esc(v){
        if(typeof escapeHtml === 'function') return escapeHtml(v);
        return String(v == null ? '' : v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
      }
      function inr(n){
        if(typeof formatInr === 'function') return formatInr(n);
        return '₹' + (Number(n) || 0).toLocaleString('en-IN');
      }

      function buildGstCard(b, defaultSlab){
        var bGst = Number(b.gstAmount) || 0;
        var bCgst = Math.round(bGst / 2);
        var bSgst = bGst - bCgst;
        var rowSlabRaw = Number(b.gstPercent);
        var rowSlab = (Number.isFinite(rowSlabRaw) && rowSlabRaw > 0) ? rowSlabRaw : defaultSlab;
        var rowHalf = Number((rowSlab / 2).toFixed(2));
        var displayDate = (typeof isoDateToDdMmYyyy === 'function' ? isoDateToDdMmYyyy(b.tripDate) : '') || b.tripDate || '';
        var custName = esc(b.customerName || 'Customer');
        var routeTxt = esc(b.pickupLocation || '') + ' &rarr; ' + esc(b.dropLocation || '');
        var addrTxt = esc(b.customerAddress || 'N/A');
        return '<div class="agt-card">' +
          '<div class="agt-head">' +
            '<svg width="22" height="18" viewBox="0 0 24 24" fill="#0066F5" aria-hidden="true"><path d="M5 11l1.5-4.5A2 2 0 0 1 8.4 5h7.2a2 2 0 0 1 1.9 1.5L19 11h1a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-1a1.5 1.5 0 0 1-3 0H8a1.5 1.5 0 0 1-3 0H4a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1h1Zm2.3 0h9.4l-1.1-3.4a.5.5 0 0 0-.5-.4H8.9a.5.5 0 0 0-.5.4L7.3 11Z"/></svg>' +
            '<div class="agt-title">' + custName + (displayDate ? (' (' + esc(displayDate) + ')') : '') + '</div>' +
          '</div>' +
          '<div class="agt-info-list">' +
            '<div class="agt-info-row">' +
              '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#1E293B" stroke-width="2.1" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>' +
              '<span>Booking Date: ' + esc(displayDate || '—') + '</span>' +
            '</div>' +
            '<div class="agt-info-row">' +
              '<svg width="14" height="14" viewBox="0 0 24 24" fill="#EF4444" aria-hidden="true"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"/></svg>' +
              '<span>' + routeTxt + '</span>' +
            '</div>' +
            '<div class="agt-info-row">' +
              '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#1E293B" stroke-width="2.1" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>' +
              '<span>Customer Address: ' + addrTxt + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="agt-rev-box">' +
            '<div class="agt-rev-grid">' +
              '<div class="agt-rev-col primary">' +
                '<div class="agt-rev-top">' + LAYERS_SVG + '<span>Collected Revenue</span></div>' +
                '<div class="agt-rev-val big green">' + inr(b.totalAmount) + '</div>' +
              '</div>' +
              '<div class="agt-rev-col">' +
                '<div class="agt-rev-lbl">CGST (' + rowHalf + '%)</div>' +
                '<div class="agt-rev-val blue">' + inr(bCgst) + '</div>' +
              '</div>' +
              '<div class="agt-rev-col">' +
                '<div class="agt-rev-lbl">SGST (' + rowHalf + '%)</div>' +
                '<div class="agt-rev-val blue">' + inr(bSgst) + '</div>' +
              '</div>' +
              '<div class="agt-rev-col">' +
                '<div class="agt-rev-lbl">Net GST (' + rowSlab + '%)</div>' +
                '<div class="agt-rev-val green">' + inr(bGst) + '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';
      }

      var syncingGt = false;
      function syncGt(){
        if(syncingGt) return;
        var isDesk = document.body.classList.contains('desktop-webpage-mode');
        var section = document.getElementById('section-content');
        var isGt = !isDesk && !!(section && section.querySelector('.gt-hero-bar') && section.querySelector('.gt-sheet-card'));
        if(!isGt){
          document.body.classList.remove('android-gt-screen');
          var isBhNow = !!(section && section.querySelector('.bh-hero-bar') && document.getElementById('booking-history-cards-anchor'));
          var isIhNow = !!(section && section.querySelector('.ih-hero-bar') && document.getElementById('invoice-history-table-anchor'));
          var isTeNow = !!(section && section.querySelector('.te-hero-bar'));
          if(!isBhNow && !isIhNow && !isTeNow && !document.body.classList.contains('android-bh-screen') && !document.body.classList.contains('android-ih-screen') && !document.body.classList.contains('android-te-screen')){
            var oldFooter = document.getElementById('android-bh-skyline-footer');
            if(oldFooter && oldFooter.parentNode) oldFooter.parentNode.removeChild(oldFooter);
            var oldCi = document.querySelector('#cloud-sync-connect-pill .android-bh-cloud-icon');
            if(oldCi && oldCi.parentNode) oldCi.parentNode.removeChild(oldCi);
            var oldCar = document.getElementById('module-top-car-icon');
            if(oldCar && oldCar.dataset && typeof oldCar.dataset.androidBhOrig !== 'undefined'){
              oldCar.innerHTML = oldCar.dataset.androidBhOrig;
              delete oldCar.dataset.androidBhOrig;
            }
          }
          return;
        }
        syncingGt = true;
        try {
          document.body.classList.add('android-gt-screen');
          var wave = document.getElementById('module-wave-backdrop');
          if(wave && !wave.querySelector('.android-bh-hero-art')){
            wave.insertAdjacentHTML('beforeend', HERO_ART_SVG);
          }
          var car = document.getElementById('module-top-car-icon');
          if(car && !car.querySelector('svg')){
            if(typeof car.dataset.androidBhOrig === 'undefined'){ car.dataset.androidBhOrig = car.innerHTML; }
            car.innerHTML = RED_CAR_SVG;
          }
          var syncBtn = document.getElementById('cloud-sync-connect-pill');
          if(syncBtn && !syncBtn.querySelector('.android-bh-cloud-icon')){
            var ci = document.createElement('span');
            ci.className = 'android-bh-cloud-icon';
            ci.innerHTML = CLOUD_SVG;
            syncBtn.insertBefore(ci, syncBtn.firstChild);
          }
          var footer = document.getElementById('android-bh-skyline-footer');
          if(!footer){
            footer = document.createElement('div');
            footer.id = 'android-bh-skyline-footer';
            footer.innerHTML = SKYLINE_SVG;
            document.body.appendChild(footer);
          }

          var sheet = section.querySelector('.gt-sheet-card');
          if(sheet){
            var allBookings = (typeof state !== 'undefined' && Array.isArray(state.bookings)) ? state.bookings : [];
            var taxable = allBookings.filter(function(b){ return b && b.tripStatus !== 'Cancelled'; });
            var totalRevenue = taxable.reduce(function(s, b){ return s + (Number(b.totalAmount) || 0); }, 0);
            var totalGst = taxable.reduce(function(s, b){ return s + (Number(b.gstAmount) || 0); }, 0);
            var totalCgst = Math.round(totalGst / 2);
            var totalSgst = totalGst - totalCgst;
            var slabPct = (typeof state !== 'undefined' && state.settings && Number(state.settings.defaultGstPercent)) || 5;
            var halfPct = Number((slabPct / 2).toFixed(2));

            var listEl = sheet.querySelector('#android-gt-cards-list');
            if(!listEl){
              listEl = document.createElement('div');
              listEl.id = 'android-gt-cards-list';
              listEl.className = 'agt-cards-list';
              sheet.insertBefore(listEl, sheet.firstChild);
            }
            if(taxable.length === 0){
              listEl.innerHTML = '<div class="agt-empty-card">No GST records found yet. Save a booking to view GST tax details.</div>';
            } else {
              listEl.innerHTML = taxable.map(function(b){ return buildGstCard(b, slabPct); }).join('');
            }

            var totEl = sheet.querySelector('#android-gt-total-card');
            if(!totEl){
              totEl = document.createElement('div');
              totEl.id = 'android-gt-total-card';
              totEl.className = 'agt-total-card';
              sheet.appendChild(totEl);
            }
            totEl.innerHTML =
              '<div class="agt-total-head">' +
                '<div class="agt-total-hl">' + LAYERS_SVG + '<span>Total Collected Revenue:</span></div>' +
                '<div class="agt-total-hr">GST Summary:</div>' +
              '</div>' +
              '<div class="agt-total-grid">' +
                '<div class="agt-total-rev">' + inr(totalRevenue) + '</div>' +
                '<div class="agt-rev-col">' +
                  '<div class="agt-rev-lbl">Net GST (' + slabPct + '%)</div>' +
                  '<div class="agt-rev-val blue">' + inr(totalGst) + '</div>' +
                '</div>' +
                '<div class="agt-rev-col">' +
                  '<div class="agt-rev-lbl">CGST (' + halfPct + '%)</div>' +
                  '<div class="agt-rev-val blue">' + inr(totalCgst) + '</div>' +
                '</div>' +
                '<div class="agt-rev-col">' +
                  '<div class="agt-rev-lbl">SGST (' + halfPct + '%)</div>' +
                  '<div class="agt-rev-val blue">' + inr(totalSgst) + '</div>' +
                '</div>' +
              '</div>';
          }
        } finally {
          syncingGt = false;
        }
      }
      function removeGstPdfToast(){
        if(window.__androidGtToastTimer){ clearTimeout(window.__androidGtToastTimer); window.__androidGtToastTimer = null; }
        var t = document.getElementById('android-gt-pdf-toast');
        if(t && t.parentNode) t.parentNode.removeChild(t);
      }
      function showGstPdfToast(msg, autoMs){
        removeGstPdfToast();
        var t = document.createElement('div');
        t.id = 'android-gt-pdf-toast';
        t.setAttribute('role', 'status');
        t.textContent = msg;
        document.body.appendChild(t);
        if(autoMs && autoMs > 0){
          window.__androidGtToastTimer = setTimeout(function(){ removeGstPdfToast(); }, autoMs);
        }
      }
      function clearGstOverlays(){
        var mb = document.getElementById('modal-backdrop');
        if(mb){
          mb.classList.remove('open');
          mb.classList.remove('agt-no-overlay');
          var mc = document.getElementById('modal-container');
          if(mc && /gst\s*tax\s*details\s*statement/i.test(String(mc.innerHTML || ''))){
            mc.innerHTML = '';
          }
        }
        var sbs = document.querySelectorAll('.mobile-sidebar-backdrop.open');
        for(var i = 0; i < sbs.length; i++){ sbs[i].classList.remove('open'); }
      }
      function finishGstDirectPdf(msg, autoMs){
        window.__androidGtSuppressPreview = false;
        if(window.__androidGtPdfSafetyTimer){ clearTimeout(window.__androidGtPdfSafetyTimer); window.__androidGtPdfSafetyTimer = null; }
        document.body.classList.remove('android-gt-pdf-downloading');
        clearGstOverlays();
        if(msg){ showGstPdfToast(msg, autoMs || 1800); } else { removeGstPdfToast(); }
      }
      function installGstPdfNoOverlayGuard(){
        if(typeof window.openPreviewSheetModal === 'function' && !window.__androidGtOrigOpenPreview){
          window.__androidGtOrigOpenPreview = window.openPreviewSheetModal;
          window.openPreviewSheetModal = function(title, sheetHtml, downloadFileName){
            var onGt = document.body.classList.contains('android-gt-screen') && !document.body.classList.contains('desktop-webpage-mode');
            var isGstPreview = /gst\s*tax\s*details/i.test(String(title || '')) || /gst_tax_details/i.test(String(downloadFileName || ''));
            if(window.__androidGtSuppressPreview || (onGt && isGstPreview)){
              clearGstOverlays();
              return;
            }
            return window.__androidGtOrigOpenPreview.apply(this, arguments);
          };
        }
        if(typeof window.downloadGstStatementDoc === 'function' && !window.__androidGtOrigDownloadGst){
          window.__androidGtOrigDownloadGst = window.downloadGstStatementDoc;
          window.downloadGstStatementDoc = function(){
            var onGt = document.body.classList.contains('android-gt-screen') && !document.body.classList.contains('desktop-webpage-mode');
            if(!onGt){
              return window.__androidGtOrigDownloadGst.apply(this, arguments);
            }
            clearGstOverlays();
            window.__androidGtSuppressPreview = true;
            document.body.classList.add('android-gt-pdf-downloading');
            var mb = document.getElementById('modal-backdrop');
            if(mb) mb.classList.add('agt-no-overlay');
            showGstPdfToast('Downloading GST PDF...', 0);
            if(window.__androidGtPdfSafetyTimer){ clearTimeout(window.__androidGtPdfSafetyTimer); }
            window.__androidGtPdfSafetyTimer = setTimeout(function(){ finishGstDirectPdf('', 0); }, 4000);

            var origTrigger = window.triggerStandaloneDocDownload;
            var capturedPromise = null;
            if(typeof origTrigger === 'function'){
              window.triggerStandaloneDocDownload = function(){
                window.triggerStandaloneDocDownload = origTrigger;
                try {
                  var res = origTrigger.apply(this, arguments);
                  if(res && typeof res.then === 'function'){ capturedPromise = res; }
                  return res;
                } catch(err){
                  finishGstDirectPdf('PDF download failed', 2000);
                  throw err;
                }
              };
            }
            try {
              var out = window.__androidGtOrigDownloadGst.apply(this, arguments);
              if(capturedPromise){
                capturedPromise.then(function(){
                  finishGstDirectPdf('GST PDF downloaded', 1800);
                }, function(){
                  finishGstDirectPdf('PDF download failed', 2000);
                });
              } else {
                setTimeout(function(){ finishGstDirectPdf('GST PDF downloaded', 1600); }, 350);
              }
              return out;
            } catch(e){
              finishGstDirectPdf('PDF download failed', 2000);
              return;
            } finally {
              if(typeof origTrigger === 'function' && window.triggerStandaloneDocDownload !== origTrigger){
                window.triggerStandaloneDocDownload = origTrigger;
              }
              window.__androidGtSuppressPreview = false;
              clearGstOverlays();
            }
          };
        }
      }

      window.__androidGtSync = syncGt;
      window.__androidGtInstallPdfGuard = installGstPdfNoOverlayGuard;
      installGstPdfNoOverlayGuard();
      syncGt();
      var target = document.getElementById('section-content') || document.body;
      if(typeof MutationObserver !== 'undefined'){
        window.__androidGtObserver = new MutationObserver(function(){
          installGstPdfNoOverlayGuard();
          syncGt();
        });
        window.__androidGtObserver.observe(target, { childList: true, subtree: false });
      }
    })();
  """.trimIndent()

  // Android-only Trips & Expenses dynamic UI (Image 1 = All Dates, Image 2 = Date Wise & Month Wise).
  // Scoped strictly to body.android-te-screen:not(.desktop-webpage-mode); zero impact on public/, desktop, or tablet UI.
  val androidTripsExpensesCss = listOf(
    "body.android-te-screen:not(.desktop-webpage-mode),",
    "body.android-te-screen:not(.desktop-webpage-mode) .crm-main {",
    "  background: #F1F6FE !important;",
    "  overflow-x: hidden !important;",
    "  max-width: 100vw !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .crm-main {",
    "  padding: 0 0 116px 0 !important;",
    "  margin: 0 !important;",
    "  width: 100% !important;",
    "  min-height: 100vh !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) #module-wave-backdrop {",
    "  height: 138px !important;",
    "  background: linear-gradient(125deg, #0047AB 0%, #0066F5 54%, #1A86FF 100%) !important;",
    "  border: none !important;",
    "  overflow: hidden !important;",
    "  display: block !important;",
    "  position: absolute !important;",
    "  top: 0 !important;",
    "  left: 0 !important;",
    "  right: 0 !important;",
    "  z-index: 0 !important;",
    "  pointer-events: none !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) #module-wave-backdrop .android-bh-hero-art {",
    "  position: absolute !important;",
    "  inset: 0 !important;",
    "  width: 100% !important;",
    "  height: 100% !important;",
    "  display: block !important;",
    "  pointer-events: none !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .top-command-bar {",
    "  position: relative !important;",
    "  z-index: 10 !important;",
    "  padding: 10px 12px 0 12px !important;",
    "  margin: 0 !important;",
    "  display: flex !important;",
    "  align-items: center !important;",
    "  justify-content: space-between !important;",
    "  background: transparent !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .blue-drawer-btn {",
    "  width: 38px !important;",
    "  height: 36px !important;",
    "  min-width: 38px !important;",
    "  border-radius: 10px !important;",
    "  background: #1A7BFF !important;",
    "  color: #FFFFFF !important;",
    "  border: 1.5px solid rgba(255,255,255,0.4) !important;",
    "  box-shadow: 0 3px 10px rgba(0,30,90,0.2) !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) #cloud-sync-connect-pill {",
    "  background: #FFFFFF !important;",
    "  border: 2px solid #F59E0B !important;",
    "  color: #D97706 !important;",
    "  border-radius: 999px !important;",
    "  padding: 4px 11px !important;",
    "  font-size: 12px !important;",
    "  font-weight: 800 !important;",
    "  display: inline-flex !important;",
    "  align-items: center !important;",
    "  gap: 5px !important;",
    "  box-shadow: 0 3px 10px rgba(0,30,90,0.18) !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) #cloud-sync-connect-pill .sync-pill-dot {",
    "  display: none !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) #cloud-sync-connect-pill .android-bh-cloud-icon {",
    "  display: inline-flex !important;",
    "  align-items: center !important;",
    "  color: #F59E0B !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) #module-top-car-icon {",
    "  display: inline-flex !important;",
    "  align-items: center !important;",
    "  justify-content: center !important;",
    "  margin-left: 6px !important;",
    "  filter: drop-shadow(0 2px 5px rgba(0,0,0,0.2)) !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) #section-content {",
    "  position: relative !important;",
    "  z-index: 4 !important;",
    "  padding: 0 10px 8px 10px !important;",
    "  margin: 0 !important;",
    "  width: 100% !important;",
    "  box-sizing: border-box !important;",
    "  overflow-x: hidden !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode):not(.android-te-form-open) #section-content > *:not(.te-hero-bar):not(.te-notice-banner):not(#android-te-root) {",
    "  display: none !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode).android-te-form-open #android-te-root,",
    "body.android-te-screen:not(.desktop-webpage-mode).android-te-form-open #android-te-pdf-dock {",
    "  display: none !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .te-hero-bar {",
    "  position: relative !important;",
    "  z-index: 5 !important;",
    "  background: transparent !important;",
    "  border: none !important;",
    "  box-shadow: none !important;",
    "  padding: 2px 2px 14px 2px !important;",
    "  margin: 0 0 8px 0 !important;",
    "  min-height: 76px !important;",
    "  display: flex !important;",
    "  flex-direction: row !important;",
    "  align-items: center !important;",
    "  gap: 8px !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .te-hero-crumb,",
    "body.android-te-screen:not(.desktop-webpage-mode) .te-hero-sub {",
    "  display: none !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-hero-back {",
    "  width: 38px !important;",
    "  height: 36px !important;",
    "  min-width: 38px !important;",
    "  border-radius: 10px !important;",
    "  background: #FFFFFF !important;",
    "  color: #0047AB !important;",
    "  border: none !important;",
    "  font-size: 20px !important;",
    "  font-weight: 900 !important;",
    "  display: inline-flex !important;",
    "  align-items: center !important;",
    "  justify-content: center !important;",
    "  box-shadow: 0 3px 10px rgba(0,30,90,0.22) !important;",
    "  cursor: pointer !important;",
    "  flex-shrink: 0 !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .te-hero-main {",
    "  display: flex !important;",
    "  align-items: center !important;",
    "  gap: 9px !important;",
    "  min-width: 0 !important;",
    "  flex: 1 !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .te-hero-icon-tile {",
    "  width: 40px !important;",
    "  height: 40px !important;",
    "  min-width: 40px !important;",
    "  border-radius: 12px !important;",
    "  background: rgba(255,255,255,0.2) !important;",
    "  border: 1.5px solid rgba(255,255,255,0.38) !important;",
    "  color: #FFFFFF !important;",
    "  font-size: 22px !important;",
    "  font-weight: 900 !important;",
    "  display: inline-flex !important;",
    "  align-items: center !important;",
    "  justify-content: center !important;",
    "  position: relative !important;",
    "  margin-right: 4px !important;",
    "  flex-shrink: 0 !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .te-hero-icon-tile::after {",
    "  content: '' !important;",
    "  position: absolute !important;",
    "  right: -7px !important;",
    "  top: 4px !important;",
    "  bottom: 4px !important;",
    "  width: 1.5px !important;",
    "  background: rgba(255,255,255,0.5) !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .te-hero-main > div:last-child {",
    "  min-width: 0 !important;",
    "  flex: 1 !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .te-hero-title {",
    "  color: #FFFFFF !important;",
    "  font-size: 16.5px !important;",
    "  font-weight: 900 !important;",
    "  line-height: 1.15 !important;",
    "  margin: 0 !important;",
    "  text-shadow: 0 1px 4px rgba(0,30,90,0.25) !important;",
    "  white-space: nowrap !important;",
    "  overflow: hidden !important;",
    "  text-overflow: ellipsis !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-hero-crumb-line {",
    "  color: rgba(255,255,255,0.92) !important;",
    "  font-size: 10.5px !important;",
    "  font-weight: 600 !important;",
    "  margin-top: 2px !important;",
    "  white-space: nowrap !important;",
    "  overflow: hidden !important;",
    "  text-overflow: ellipsis !important;",
    "}",
    "/* Root container */",
    "body.android-te-screen:not(.desktop-webpage-mode) #android-te-root {",
    "  width: 100% !important;",
    "  max-width: 100% !important;",
    "  box-sizing: border-box !important;",
    "  display: flex !important;",
    "  flex-direction: column !important;",
    "  gap: 9px !important;",
    "}",
    "/* Filter Pills Row */",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-filter-row {",
    "  display: grid !important;",
    "  grid-template-columns: repeat(3, minmax(0, 1fr)) !important;",
    "  gap: 7px !important;",
    "  width: 100% !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-filter-pill {",
    "  height: 38px !important;",
    "  border-radius: 12px !important;",
    "  border: 1.5px solid #CFE0FB !important;",
    "  background: #FFFFFF !important;",
    "  color: #0F2B5B !important;",
    "  font-size: 12px !important;",
    "  font-weight: 800 !important;",
    "  display: inline-flex !important;",
    "  align-items: center !important;",
    "  justify-content: center !important;",
    "  gap: 5px !important;",
    "  padding: 0 6px !important;",
    "  box-shadow: 0 2px 6px rgba(15,43,91,0.06) !important;",
    "  cursor: pointer !important;",
    "  white-space: nowrap !important;",
    "  min-width: 0 !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-filter-pill svg {",
    "  flex-shrink: 0 !important;",
    "  width: 15px !important;",
    "  height: 15px !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-filter-pill.active {",
    "  background: linear-gradient(180deg, #0A7BFF 0%, #0058E6 100%) !important;",
    "  border-color: #0052D6 !important;",
    "  color: #FFFFFF !important;",
    "  box-shadow: 0 4px 12px rgba(0,88,230,0.28) !important;",
    "}",
    "/* Selected Date / Month Bar (Image 2) */",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-picker-bar {",
    "  width: 100% !important;",
    "  min-height: 38px !important;",
    "  border-radius: 11px !important;",
    "  background: #EEF5FF !important;",
    "  border: 1.5px solid #C8DDFB !important;",
    "  padding: 6px 11px !important;",
    "  display: flex !important;",
    "  align-items: center !important;",
    "  justify-content: space-between !important;",
    "  gap: 8px !important;",
    "  color: #0F2B5B !important;",
    "  font-size: 12.5px !important;",
    "  font-weight: 800 !important;",
    "  box-sizing: border-box !important;",
    "  cursor: pointer !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-picker-bar-left {",
    "  display: inline-flex !important;",
    "  align-items: center !important;",
    "  gap: 7px !important;",
    "  min-width: 0 !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-picker-bar-left span {",
    "  overflow: hidden !important;",
    "  text-overflow: ellipsis !important;",
    "  white-space: nowrap !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-picker-val {",
    "  color: #0052D6 !important;",
    "  font-weight: 900 !important;",
    "}",
    "/* 4 Pastel KPI Summary Cards */",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-kpi-row {",
    "  display: grid !important;",
    "  grid-template-columns: repeat(4, minmax(0, 1fr)) !important;",
    "  gap: 6px !important;",
    "  width: 100% !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-kpi-card {",
    "  border-radius: 13px !important;",
    "  padding: 8px 4px 9px 4px !important;",
    "  display: flex !important;",
    "  flex-direction: column !important;",
    "  align-items: center !important;",
    "  justify-content: center !important;",
    "  text-align: center !important;",
    "  gap: 3px !important;",
    "  border: 1px solid rgba(15,43,91,0.06) !important;",
    "  box-shadow: 0 2px 7px rgba(15,43,91,0.06) !important;",
    "  min-width: 0 !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-kpi-card.trips { background: linear-gradient(180deg, #F0F7FF 0%, #E6F1FF 100%) !important; }",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-kpi-card.fare { background: linear-gradient(180deg, #E8F3FF 0%, #D9EBFF 100%) !important; }",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-kpi-card.profit { background: linear-gradient(180deg, #E9FBF1 0%, #D7F7E5 100%) !important; }",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-kpi-card.margin { background: linear-gradient(180deg, #F5EEFF 0%, #ECE0FF 100%) !important; }",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-kpi-lbl {",
    "  font-size: 9.8px !important;",
    "  font-weight: 800 !important;",
    "  color: #1E293B !important;",
    "  line-height: 1.15 !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-kpi-val {",
    "  font-size: 12px !important;",
    "  font-weight: 900 !important;",
    "  line-height: 1.1 !important;",
    "  font-variant-numeric: tabular-nums !important;",
    "  word-break: break-word !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-kpi-val.navy { color: #0F2B5B !important; font-size: 16px !important; }",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-kpi-val.blue { color: #0052D6 !important; }",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-kpi-val.green { color: #059669 !important; }",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-kpi-val.purple { color: #7C3AED !important; }",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-kpi-val.red { color: #DC2626 !important; }",
    "/* Total Expenses strip for Date Wise / Month Wise */",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-exp-strip {",
    "  display: flex !important;",
    "  align-items: center !important;",
    "  justify-content: space-between !important;",
    "  background: linear-gradient(90deg, #FFF5F5 0%, #EEF5FF 100%) !important;",
    "  border: 1px solid #FECDD3 !important;",
    "  border-radius: 11px !important;",
    "  padding: 7px 12px !important;",
    "  font-size: 12px !important;",
    "  font-weight: 800 !important;",
    "  color: #1E293B !important;",
    "  box-shadow: 0 2px 6px rgba(15,43,91,0.04) !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-exp-strip strong {",
    "  color: #DC2626 !important;",
    "  font-size: 13.5px !important;",
    "  font-weight: 900 !important;",
    "  font-variant-numeric: tabular-nums !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-exp-strip-left {",
    "  display: inline-flex !important;",
    "  align-items: center !important;",
    "  gap: 6px !important;",
    "}",
    "/* Image 1 Main 2-column layout (Trip Details Left + Expenses Overview Right) */",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-split-grid {",
    "  display: grid !important;",
    "  grid-template-columns: minmax(0, 1.62fr) minmax(0, 1fr) !important;",
    "  gap: 7px !important;",
    "  width: 100% !important;",
    "  align-items: start !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-panel-col {",
    "  display: flex !important;",
    "  flex-direction: column !important;",
    "  gap: 7px !important;",
    "  min-width: 0 !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-blue-bar {",
    "  background: linear-gradient(90deg, #0058E6 0%, #1577FF 100%) !important;",
    "  color: #FFFFFF !important;",
    "  border-radius: 10px !important;",
    "  padding: 7px 10px !important;",
    "  font-size: 12.5px !important;",
    "  font-weight: 900 !important;",
    "  display: flex !important;",
    "  align-items: center !important;",
    "  gap: 6px !important;",
    "  box-shadow: 0 3px 8px rgba(0,88,230,0.22) !important;",
    "  white-space: nowrap !important;",
    "  overflow: hidden !important;",
    "  text-overflow: ellipsis !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-blue-bar svg { flex-shrink: 0 !important; }",
    "/* Category cards (Local / Outstation / Rentals) */",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-cat-card {",
    "  background: #FFFFFF !important;",
    "  border-radius: 12px !important;",
    "  overflow: hidden !important;",
    "  border: 1px solid #DDE8F8 !important;",
    "  box-shadow: 0 2px 7px rgba(15,43,91,0.05) !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-cat-head {",
    "  padding: 5px 8px !important;",
    "  font-size: 11.5px !important;",
    "  font-weight: 900 !important;",
    "  display: flex !important;",
    "  align-items: center !important;",
    "  gap: 5px !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-cat-card.local .ate-cat-head { background: #E3F0FF !important; color: #0047AB !important; }",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-cat-card.outstation .ate-cat-head { background: #F1E8FF !important; color: #6D28D9 !important; }",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-cat-card.rentals .ate-cat-head { background: #E2F8EC !important; color: #047857 !important; }",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-cat-metrics {",
    "  display: grid !important;",
    "  grid-template-columns: repeat(3, minmax(0, 1fr)) !important;",
    "  gap: 0 !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-cat-cell {",
    "  padding: 6px 3px !important;",
    "  display: flex !important;",
    "  flex-direction: column !important;",
    "  align-items: center !important;",
    "  text-align: center !important;",
    "  gap: 2px !important;",
    "  border-right: 1px solid #EDF2FA !important;",
    "  border-bottom: 1px solid #EDF2FA !important;",
    "  min-width: 0 !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-cat-cell:nth-child(3n) { border-right: none !important; }",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-cat-cell:nth-child(n+4) { border-bottom: none !important; }",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-cat-mlbl {",
    "  font-size: 8.5px !important;",
    "  font-weight: 700 !important;",
    "  color: #334155 !important;",
    "  line-height: 1.1 !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-cat-mval {",
    "  font-size: 9.8px !important;",
    "  font-weight: 900 !important;",
    "  color: #0F2B5B !important;",
    "  font-variant-numeric: tabular-nums !important;",
    "  line-height: 1.15 !important;",
    "  word-break: break-word !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-cat-mval.green { color: #059669 !important; }",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-cat-mval.purple { color: #7C3AED !important; }",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-cat-mval.red { color: #DC2626 !important; }",
    "/* Expenses Overview Right Card (NO percentages) */",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-exp-card {",
    "  background: #FFFFFF !important;",
    "  border-radius: 12px !important;",
    "  overflow: hidden !important;",
    "  border: 1px solid #DDE8F8 !important;",
    "  box-shadow: 0 2px 7px rgba(15,43,91,0.05) !important;",
    "  display: flex !important;",
    "  flex-direction: column !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-exp-list {",
    "  padding: 4px 8px 6px 8px !important;",
    "  display: flex !important;",
    "  flex-direction: column !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-exp-row {",
    "  display: flex !important;",
    "  align-items: center !important;",
    "  justify-content: space-between !important;",
    "  gap: 4px !important;",
    "  padding: 7px 0 !important;",
    "  border-bottom: 1px solid #EDF2FA !important;",
    "  min-width: 0 !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-exp-row:last-child { border-bottom: none !important; }",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-exp-name {",
    "  display: inline-flex !important;",
    "  align-items: center !important;",
    "  gap: 5px !important;",
    "  font-size: 10.2px !important;",
    "  font-weight: 800 !important;",
    "  color: #1E293B !important;",
    "  min-width: 0 !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-exp-name svg { flex-shrink: 0 !important; }",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-exp-amt {",
    "  font-size: 10.2px !important;",
    "  font-weight: 900 !important;",
    "  color: #0F2B5B !important;",
    "  font-variant-numeric: tabular-nums !important;",
    "  white-space: nowrap !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-exp-total-box {",
    "  margin: 4px 7px 8px 7px !important;",
    "  background: linear-gradient(180deg, #E6F0FF 0%, #D9E9FF 100%) !important;",
    "  border: 1px solid #C2DCFF !important;",
    "  border-radius: 10px !important;",
    "  padding: 9px 6px !important;",
    "  text-align: center !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-exp-total-lbl {",
    "  font-size: 10.5px !important;",
    "  font-weight: 800 !important;",
    "  color: #0F2B5B !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-exp-total-val {",
    "  font-size: 14px !important;",
    "  font-weight: 900 !important;",
    "  color: #0052D6 !important;",
    "  margin-top: 2px !important;",
    "  font-variant-numeric: tabular-nums !important;",
    "}",
    "/* Bottom Financial Summary Card (Image 1) */",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-fin-card {",
    "  background: #FFFFFF !important;",
    "  border-radius: 12px !important;",
    "  overflow: hidden !important;",
    "  border: 1px solid #DDE8F8 !important;",
    "  box-shadow: 0 2px 8px rgba(15,43,91,0.06) !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-fin-head {",
    "  background: linear-gradient(90deg, #E4F0FF 0%, #EEF6FF 100%) !important;",
    "  padding: 7px 11px !important;",
    "  font-size: 12.5px !important;",
    "  font-weight: 900 !important;",
    "  color: #0F2B5B !important;",
    "  display: flex !important;",
    "  align-items: center !important;",
    "  gap: 7px !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-fin-grid {",
    "  display: grid !important;",
    "  grid-template-columns: repeat(4, minmax(0, 1fr)) !important;",
    "  padding: 9px 4px !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-fin-col {",
    "  display: flex !important;",
    "  flex-direction: column !important;",
    "  align-items: center !important;",
    "  text-align: center !important;",
    "  gap: 2px !important;",
    "  padding: 0 3px !important;",
    "  border-right: 1px solid #E2ECF8 !important;",
    "  min-width: 0 !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-fin-col:last-child { border-right: none !important; }",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-fin-lbl {",
    "  font-size: 9.2px !important;",
    "  font-weight: 700 !important;",
    "  color: #334155 !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-fin-val {",
    "  font-size: 11px !important;",
    "  font-weight: 900 !important;",
    "  font-variant-numeric: tabular-nums !important;",
    "  word-break: break-word !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-fin-val.navy { color: #0F2B5B !important; font-size: 14px !important; }",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-fin-val.blue { color: #0052D6 !important; }",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-fin-val.green { color: #059669 !important; }",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-fin-val.purple { color: #7C3AED !important; }",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-fin-val.red { color: #DC2626 !important; }",
    "/* Individual Trip Cards (Image 2 - Date Wise & Month Wise) */",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-trips-list {",
    "  display: flex !important;",
    "  flex-direction: column !important;",
    "  gap: 9px !important;",
    "  width: 100% !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-trip-card {",
    "  background: #FFFFFF !important;",
    "  border-radius: 14px !important;",
    "  border: 1px solid #D8E6FA !important;",
    "  box-shadow: 0 3px 10px rgba(15,43,91,0.07) !important;",
    "  overflow: hidden !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-trip-top {",
    "  display: flex !important;",
    "  align-items: center !important;",
    "  justify-content: space-between !important;",
    "  gap: 8px !important;",
    "  padding: 7px 10px !important;",
    "  background: linear-gradient(90deg, #F0F6FF 0%, #F8FBFF 100%) !important;",
    "  border-bottom: 1px solid #E2ECF8 !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-trip-ref-pill {",
    "  background: linear-gradient(90deg, #0058E6 0%, #1478FF 100%) !important;",
    "  color: #FFFFFF !important;",
    "  font-size: 11px !important;",
    "  font-weight: 900 !important;",
    "  padding: 3px 10px !important;",
    "  border-radius: 999px !important;",
    "  letter-spacing: 0.02em !important;",
    "  white-space: nowrap !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-trip-date {",
    "  display: inline-flex !important;",
    "  align-items: center !important;",
    "  gap: 5px !important;",
    "  font-size: 11.5px !important;",
    "  font-weight: 800 !important;",
    "  color: #0F2B5B !important;",
    "  white-space: nowrap !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-trip-body {",
    "  display: grid !important;",
    "  grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr) !important;",
    "  gap: 0 !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-trip-sec {",
    "  padding: 8px 9px !important;",
    "  display: flex !important;",
    "  flex-direction: column !important;",
    "  gap: 4px !important;",
    "  min-width: 0 !important;",
    "  border-right: 1px solid #E8F0FA !important;",
    "  border-bottom: 1px solid #E8F0FA !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-trip-sec:nth-child(2n) { border-right: none !important; }",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-trip-sec:nth-child(n+3) { border-bottom: none !important; }",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-trow {",
    "  display: flex !important;",
    "  align-items: flex-start !important;",
    "  gap: 5px !important;",
    "  font-size: 10.6px !important;",
    "  line-height: 1.25 !important;",
    "  color: #1E293B !important;",
    "  min-width: 0 !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-trow svg { flex-shrink: 0 !important; margin-top: 1px !important; }",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-trow span { min-width: 0 !important; word-break: break-word !important; }",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-trow.bold { font-weight: 900 !important; color: #0F2B5B !important; font-size: 11.4px !important; }",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-veh-center {",
    "  align-items: center !important;",
    "  justify-content: center !important;",
    "  text-align: center !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-veh-name {",
    "  font-size: 10.8px !important;",
    "  font-weight: 900 !important;",
    "  color: #0F2B5B !important;",
    "  line-height: 1.2 !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-driver-lbl {",
    "  font-size: 9.8px !important;",
    "  font-weight: 700 !important;",
    "  color: #475569 !important;",
    "  line-height: 1.2 !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-cat-pill {",
    "  display: inline-block !important;",
    "  margin-top: 2px !important;",
    "  padding: 2px 10px !important;",
    "  border-radius: 999px !important;",
    "  font-size: 10px !important;",
    "  font-weight: 800 !important;",
    "  color: #FFFFFF !important;",
    "  background: #0066F5 !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-cat-pill.outstation { background: #7C3AED !important; }",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-cat-pill.rentals { background: #059669 !important; }",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-exp-line {",
    "  display: flex !important;",
    "  align-items: center !important;",
    "  justify-content: space-between !important;",
    "  gap: 4px !important;",
    "  font-size: 10.2px !important;",
    "  font-weight: 700 !important;",
    "  color: #1E293B !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-exp-line-l {",
    "  display: inline-flex !important;",
    "  align-items: center !important;",
    "  gap: 4px !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-exp-line-v {",
    "  font-weight: 800 !important;",
    "  color: #0F2B5B !important;",
    "  font-variant-numeric: tabular-nums !important;",
    "  white-space: nowrap !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-trip-exp-tot {",
    "  margin-top: 3px !important;",
    "  padding-top: 4px !important;",
    "  border-top: 1px solid #C8DDFB !important;",
    "  display: flex !important;",
    "  justify-content: space-between !important;",
    "  font-size: 10.5px !important;",
    "  font-weight: 900 !important;",
    "  color: #0052D6 !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-fin-right {",
    "  align-items: center !important;",
    "  justify-content: center !important;",
    "  text-align: center !important;",
    "  gap: 6px !important;",
    "  background: #F9FCFF !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-metric-blk-lbl {",
    "  font-size: 9.5px !important;",
    "  font-weight: 800 !important;",
    "  color: #334155 !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-metric-blk-val {",
    "  font-size: 12.5px !important;",
    "  font-weight: 900 !important;",
    "  font-variant-numeric: tabular-nums !important;",
    "  line-height: 1.15 !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-metric-blk-val.navy { color: #0F2B5B !important; }",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-metric-blk-val.green { color: #059669 !important; }",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-metric-blk-val.purple { color: #7C3AED !important; }",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-metric-blk-val.red { color: #DC2626 !important; }",
    "/* Info Banner & Empty Card */",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-info-banner {",
    "  background: #E7F0FD !important;",
    "  border: 1px solid #C8DDFB !important;",
    "  border-radius: 11px !important;",
    "  padding: 8px 12px !important;",
    "  display: flex !important;",
    "  align-items: center !important;",
    "  justify-content: center !important;",
    "  gap: 7px !important;",
    "  font-size: 11.5px !important;",
    "  font-weight: 800 !important;",
    "  color: #1E3A5F !important;",
    "  text-align: center !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-empty-card {",
    "  background: #FFFFFF !important;",
    "  border-radius: 14px !important;",
    "  border: 1px dashed #B9D1F5 !important;",
    "  padding: 20px 14px !important;",
    "  text-align: center !important;",
    "  font-size: 12.5px !important;",
    "  font-weight: 700 !important;",
    "  color: #475569 !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-empty-btn {",
    "  margin-top: 10px !important;",
    "  background: #0066F5 !important;",
    "  color: #FFFFFF !important;",
    "  border: none !important;",
    "  border-radius: 999px !important;",
    "  padding: 8px 16px !important;",
    "  font-size: 12px !important;",
    "  font-weight: 800 !important;",
    "  cursor: pointer !important;",
    "}",
    "/* Skyline Footer + Single Floating Download PDF Button */",
    "body.android-te-screen:not(.desktop-webpage-mode) #android-bh-skyline-footer {",
    "  position: fixed !important;",
    "  left: 0 !important;",
    "  right: 0 !important;",
    "  bottom: 0 !important;",
    "  height: 112px !important;",
    "  z-index: 3 !important;",
    "  pointer-events: none !important;",
    "  overflow: hidden !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) #android-te-pdf-dock {",
    "  position: fixed !important;",
    "  left: 0 !important;",
    "  right: 0 !important;",
    "  bottom: 12px !important;",
    "  z-index: 25 !important;",
    "  display: flex !important;",
    "  justify-content: center !important;",
    "  pointer-events: none !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-pdf-btn {",
    "  pointer-events: auto !important;",
    "  background: linear-gradient(180deg, #0B78FF 0%, #0052D6 100%) !important;",
    "  color: #FFFFFF !important;",
    "  border: 2.5px solid #FFFFFF !important;",
    "  border-radius: 999px !important;",
    "  padding: 8px 24px !important;",
    "  font-size: 14px !important;",
    "  font-weight: 900 !important;",
    "  display: inline-flex !important;",
    "  align-items: center !important;",
    "  gap: 8px !important;",
    "  box-shadow: 0 5px 16px rgba(0,40,120,0.34) !important;",
    "  cursor: pointer !important;",
    "}",
    "/* Date & Month-Year Picker Modal */",
    "body.android-te-screen:not(.desktop-webpage-mode) #android-te-picker-modal {",
    "  position: fixed !important;",
    "  inset: 0 !important;",
    "  z-index: 9999 !important;",
    "  background: rgba(15,23,42,0.52) !important;",
    "  display: flex !important;",
    "  align-items: center !important;",
    "  justify-content: center !important;",
    "  padding: 16px !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-modal-card {",
    "  width: 100% !important;",
    "  max-width: 340px !important;",
    "  background: #FFFFFF !important;",
    "  border-radius: 16px !important;",
    "  border: 1.5px solid #CFE0FB !important;",
    "  box-shadow: 0 18px 44px rgba(15,23,42,0.28) !important;",
    "  overflow: hidden !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-modal-head {",
    "  background: linear-gradient(90deg, #0052D6 0%, #1577FF 100%) !important;",
    "  color: #FFFFFF !important;",
    "  padding: 11px 14px !important;",
    "  display: flex !important;",
    "  align-items: center !important;",
    "  justify-content: space-between !important;",
    "  font-size: 14px !important;",
    "  font-weight: 900 !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-modal-x {",
    "  background: rgba(255,255,255,0.2) !important;",
    "  border: none !important;",
    "  color: #FFFFFF !important;",
    "  width: 28px !important;",
    "  height: 28px !important;",
    "  border-radius: 8px !important;",
    "  font-size: 16px !important;",
    "  font-weight: 900 !important;",
    "  cursor: pointer !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-modal-body {",
    "  padding: 14px !important;",
    "  display: flex !important;",
    "  flex-direction: column !important;",
    "  gap: 12px !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-date-input {",
    "  width: 100% !important;",
    "  height: 44px !important;",
    "  border-radius: 10px !important;",
    "  border: 1.5px solid #93C5FD !important;",
    "  padding: 0 12px !important;",
    "  font-size: 15px !important;",
    "  font-weight: 700 !important;",
    "  color: #0F2B5B !important;",
    "  background: #F8FAFC !important;",
    "  box-sizing: border-box !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-year-row {",
    "  display: flex !important;",
    "  align-items: center !important;",
    "  justify-content: space-between !important;",
    "  background: #EFF6FF !important;",
    "  border: 1px solid #BFDBFE !important;",
    "  border-radius: 10px !important;",
    "  padding: 6px 8px !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-year-btn {",
    "  width: 34px !important;",
    "  height: 30px !important;",
    "  border-radius: 8px !important;",
    "  border: 1px solid #93C5FD !important;",
    "  background: #FFFFFF !important;",
    "  color: #0052D6 !important;",
    "  font-size: 16px !important;",
    "  font-weight: 900 !important;",
    "  cursor: pointer !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-year-txt {",
    "  font-size: 15px !important;",
    "  font-weight: 900 !important;",
    "  color: #0F2B5B !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-months-grid {",
    "  display: grid !important;",
    "  grid-template-columns: repeat(3, minmax(0, 1fr)) !important;",
    "  gap: 7px !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-month-btn {",
    "  height: 36px !important;",
    "  border-radius: 9px !important;",
    "  border: 1px solid #CBD5E1 !important;",
    "  background: #FFFFFF !important;",
    "  color: #1E293B !important;",
    "  font-size: 12.5px !important;",
    "  font-weight: 800 !important;",
    "  cursor: pointer !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-month-btn.active {",
    "  background: #0066F5 !important;",
    "  border-color: #0052D6 !important;",
    "  color: #FFFFFF !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-modal-actions {",
    "  display: grid !important;",
    "  grid-template-columns: 1fr 1fr !important;",
    "  gap: 8px !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-modal-btn {",
    "  height: 38px !important;",
    "  border-radius: 10px !important;",
    "  font-size: 13px !important;",
    "  font-weight: 800 !important;",
    "  cursor: pointer !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-modal-btn.cancel {",
    "  background: #F1F5F9 !important;",
    "  border: 1px solid #CBD5E1 !important;",
    "  color: #334155 !important;",
    "}",
    "body.android-te-screen:not(.desktop-webpage-mode) .ate-modal-btn.apply {",
    "  background: linear-gradient(180deg, #0A7BFF 0%, #0052D6 100%) !important;",
    "  border: none !important;",
    "  color: #FFFFFF !important;",
    "}",
    "/* Wider mobile / small tablet refinements echoing Image 1 6-col and Image 2 4-col */",
    "@media (min-width: 520px) {",
    "  body.android-te-screen:not(.desktop-webpage-mode) .ate-cat-metrics { grid-template-columns: repeat(6, minmax(0, 1fr)) !important; }",
    "  body.android-te-screen:not(.desktop-webpage-mode) .ate-cat-cell { border-bottom: none !important; }",
    "  body.android-te-screen:not(.desktop-webpage-mode) .ate-cat-cell:nth-child(3n) { border-right: 1px solid #EDF2FA !important; }",
    "  body.android-te-screen:not(.desktop-webpage-mode) .ate-cat-cell:last-child { border-right: none !important; }",
    "  body.android-te-screen:not(.desktop-webpage-mode) .ate-trip-body { grid-template-columns: minmax(0,1.25fr) minmax(0,0.9fr) minmax(0,1.05fr) minmax(0,0.8fr) !important; }",
    "  body.android-te-screen:not(.desktop-webpage-mode) .ate-trip-sec { border-bottom: none !important; border-right: 1px solid #E8F0FA !important; }",
    "  body.android-te-screen:not(.desktop-webpage-mode) .ate-trip-sec:last-child { border-right: none !important; }",
    "}",
    "/* Compact 360px phone protection */",
    "@media (max-width: 365px) {",
    "  body.android-te-screen:not(.desktop-webpage-mode) .ate-filter-pill { font-size: 11px !important; gap: 3px !important; padding: 0 4px !important; }",
    "  body.android-te-screen:not(.desktop-webpage-mode) .ate-kpi-val { font-size: 10.5px !important; }",
    "  body.android-te-screen:not(.desktop-webpage-mode) .ate-kpi-lbl { font-size: 9px !important; }",
    "  body.android-te-screen:not(.desktop-webpage-mode) .ate-split-grid { grid-template-columns: minmax(0, 1.48fr) minmax(0, 1fr) !important; gap: 5px !important; }",
    "  body.android-te-screen:not(.desktop-webpage-mode) .ate-cat-mval { font-size: 9px !important; }",
    "  body.android-te-screen:not(.desktop-webpage-mode) .ate-exp-name, body.android-te-screen:not(.desktop-webpage-mode) .ate-exp-amt { font-size: 9.4px !important; }",
    "}",
    "@media print {",
    "  #android-bh-skyline-footer, .android-bh-hero-art, #android-te-pdf-dock, #android-te-picker-modal { display: none !important; }",
    "}"
  ).joinToString(" ")

  val androidTripsExpensesEnhancerJs = """
    (function(){
      if(window.__androidTeInstalled){
        if(typeof window.__androidTeSync === 'function'){ window.__androidTeSync(); }
        return;
      }
      window.__androidTeInstalled = true;

      var HERO_ART_SVG = '<svg class="android-bh-hero-art" viewBox="0 0 400 162" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">' +
        '<g opacity="0.16" fill="#93C5FD">' +
          '<path d="M98 40c16-14 42-22 68-18 18 2 30 14 48 16 14 2 22-8 38-6 18 2 34 12 46 26 8 9 10 22 4 30-8 10-22 6-30 14-6 6-4 18-14 22-12 5-28-4-40-10-16-8-34-4-48 8-10 8-26 14-38 8-12-6-10-24-22-34-12-10-32-12-34-26-2-12 10-20 22-30Z"/>' +
          '<path d="M276 74c10-6 26-8 38-2 10 6 18 18 14 28-4 10-18 14-28 10-12-4-20-16-24-26Z"/>' +
        '</g>' +
        '<path d="M312 78 Q358 92 404 114" fill="none" stroke="rgba(255,255,255,0.75)" stroke-width="2.2" stroke-linecap="round"/>' +
        '<g transform="translate(308,68) rotate(14)" fill="#FFFFFF">' +
          '<path d="M0 9 L14 6 L22 0 L25 1 L20 7 L29 7 L32 3 L34 4 L32 9 L34 14 L32 15 L29 11 L20 11 L25 17 L22 18 L14 12 L0 9 Z" transform="scale(0.85)"/>' +
        '</g>' +
        '<path d="M0 132 Q115 162 240 136 Q335 118 400 134 L400 162 L0 162 Z" fill="#DCEEFF"/>' +
        '<path d="M0 144 Q120 170 245 146 Q340 128 400 142 L400 162 L0 162 Z" fill="#F1F6FE"/>' +
      '</svg>';
      var RED_CAR_SVG = '<svg viewBox="0 0 40 28" width="36" height="26" xmlns="http://www.w3.org/2000/svg">' +
        '<path d="M8 14 L12 6 C13 4.5 14.5 4 16 4 H24 C25.5 4 27 4.5 28 6 L32 14 Z" fill="#DC2626"/>' +
        '<path d="M12.5 13 L14.8 7.5 C15.2 6.6 16 6.2 17 6.2 H23 C24 6.2 24.8 6.6 25.2 7.5 L27.5 13 Z" fill="#E0F2FE"/>' +
        '<rect x="3" y="13" width="34" height="9" rx="4" fill="#EF4444"/>' +
        '<rect x="6" y="15.5" width="5" height="3" rx="1.2" fill="#FEF08A"/>' +
        '<rect x="29" y="15.5" width="5" height="3" rx="1.2" fill="#FEF08A"/>' +
        '<circle cx="11" cy="22" r="4.2" fill="#1E293B"/><circle cx="11" cy="22" r="2" fill="#CBD5E1"/>' +
        '<circle cx="29" cy="22" r="4.2" fill="#1E293B"/><circle cx="29" cy="22" r="2" fill="#CBD5E1"/>' +
      '</svg>';
      var CLOUD_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" xmlns="http://www.w3.org/2000/svg">' +
        '<path d="M19.35 10.04A7.49 7.49 0 0 0 12 4C9.11 4 6.6 5.64 5.35 8.04A5.994 5.994 0 0 0 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96ZM12 10l4 4h-2.5v3h-3v-3H8l4-4Z"/>' +
      '</svg>';
      var SKYLINE_SVG = '<svg viewBox="0 0 400 112" preserveAspectRatio="none" width="100%" height="112" xmlns="http://www.w3.org/2000/svg">' +
        '<g fill="#9AC7FF" opacity="0.68">' +
          '<path d="M0 90 L0 64 L16 64 L16 54 L24 44 L32 54 L32 64 L44 64 L44 50 C44 36 62 28 62 28 C62 28 80 36 80 50 L80 64 L92 64 L92 48 L100 42 L108 48 L108 64 L124 64 L124 58 L138 58 L138 42 C138 28 158 18 158 18 C158 18 178 28 178 42 L178 58 L194 58 L194 46 L212 46 L212 58 L224 58 L224 26 L244 26 L244 58 L254 58 L254 44 L268 44 L268 58 L286 58 L286 30 L294 24 L302 30 L302 58 L318 58 L318 46 C318 32 338 20 338 20 C338 20 358 32 358 46 L358 58 L374 58 L374 44 L388 44 L388 58 L400 58 L400 90 Z"/>' +
        '</g>' +
        '<path d="M0 78 Q95 66 205 82 Q310 96 400 72 L400 112 L0 112 Z" fill="#0055E0"/>' +
        '<path d="M0 87 Q105 74 215 90 Q320 105 400 82 L400 112 L0 112 Z" fill="#FFFFFF" opacity="0.9"/>' +
        '<path d="M0 91 Q105 78 215 94 Q320 109 400 86 L400 112 L0 112 Z" fill="#004FC7"/>' +
      '</svg>';

      var ICO = {
        db: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.66 3.58 3 8 3s8-1.34 8-3V5M4 11v6c0 1.66 3.58 3 8 3s8-1.34 8-3v-6"/></svg>',
        cal: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
        car: '<svg width="20" height="20" viewBox="0 0 24 24" fill="#0066F5"><path d="M5 11l1.5-4.5A2 2 0 0 1 8.4 5h7.2a2 2 0 0 1 1.9 1.5L19 11h1a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-1a1.5 1.5 0 0 1-3 0H8a1.5 1.5 0 0 1-3 0H4a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1h1Zm2.3 0h9.4l-1.1-3.4a.5.5 0 0 0-.5-.4H8.9a.5.5 0 0 0-.5.4L7.3 11Z"/></svg>',
        carW: '<svg width="16" height="16" viewBox="0 0 24 24" fill="#FFFFFF"><path d="M5 11l1.5-4.5A2 2 0 0 1 8.4 5h7.2a2 2 0 0 1 1.9 1.5L19 11h1a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-1a1.5 1.5 0 0 1-3 0H8a1.5 1.5 0 0 1-3 0H4a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1h1Zm2.3 0h9.4l-1.1-3.4a.5.5 0 0 0-.5-.4H8.9a.5.5 0 0 0-.5.4L7.3 11Z"/></svg>',
        carG: '<svg width="14" height="14" viewBox="0 0 24 24" fill="#059669"><path d="M5 11l1.5-4.5A2 2 0 0 1 8.4 5h7.2a2 2 0 0 1 1.9 1.5L19 11h1a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-1a1.5 1.5 0 0 1-3 0H8a1.5 1.5 0 0 1-3 0H4a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1h1Zm2.3 0h9.4l-1.1-3.4a.5.5 0 0 0-.5-.4H8.9a.5.5 0 0 0-.5.4L7.3 11Z"/></svg>',
        rupee: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0052D6" stroke-width="2.4" stroke-linecap="round"><path d="M6 4h12M6 9h12M14 4c0 5-3 7-8 7l8 9"/></svg>',
        rupeeSm: '<svg width="12" height="12" viewBox="0 0 24 24" fill="#0066F5"><circle cx="12" cy="12" r="10"/><path d="M8 7h8M8 10.5h8M13.5 7c0 3.2-1.9 4.7-5 4.7L13.5 17" fill="none" stroke="#FFF" stroke-width="2" stroke-linecap="round"/></svg>',
        growth: '<svg width="19" height="19" viewBox="0 0 24 24" fill="#059669"><rect x="3" y="13" width="4" height="8" rx="1"/><rect x="10" y="9" width="4" height="12" rx="1"/><rect x="17" y="5" width="4" height="16" rx="1"/><path d="M3 10l6-4 4 2 7-5" fill="none" stroke="#059669" stroke-width="2" stroke-linecap="round"/></svg>',
        growthSm: '<svg width="12" height="12" viewBox="0 0 24 24" fill="#059669"><rect x="3" y="13" width="4" height="8" rx="1"/><rect x="10" y="9" width="4" height="12" rx="1"/><rect x="17" y="5" width="4" height="16" rx="1"/></svg>',
        pie: '<svg width="19" height="19" viewBox="0 0 24 24" fill="#7C3AED"><path d="M11 2a10 10 0 1 0 10.95 11H11V2Z"/><path d="M13 2v9h9a10 10 0 0 0-9-9Z" opacity="0.65"/></svg>',
        pieSm: '<svg width="12" height="12" viewBox="0 0 24 24" fill="#7C3AED"><path d="M11 2a10 10 0 1 0 10.95 11H11V2Z"/><path d="M13 2v9h9a10 10 0 0 0-9-9Z" opacity="0.65"/></svg>',
        calc: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M5 2h14a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm2 3v4h10V5H7Zm0 7v2h2v-2H7Zm4 0v2h2v-2h-2Zm4 0v2h2v-2h-2Zm-8 4v2h2v-2H7Zm4 0v2h2v-2h-2Zm4 0v2h2v-2h-2Z"/></svg>',
        calcBlue: '<svg width="12" height="12" viewBox="0 0 24 24" fill="#0066F5"><path d="M5 2h14a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm2 3v4h10V5H7Zm0 7v2h2v-2H7Zm4 0v2h2v-2h-2Zm4 0v2h2v-2h-2Z"/></svg>',
        fuel: '<svg width="13" height="13" viewBox="0 0 24 24" fill="#EF4444"><path d="M4 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16H4Zm3-14v4h5V7H7Zm10 1h1.5L21 10.5V17a2 2 0 1 1-4 0v-4h-2v-2h2V8Z"/></svg>',
        toll: '<svg width="13" height="13" viewBox="0 0 24 24" fill="#059669"><path d="M3 7h18v3H3V7Zm1 4h4v9H4v-9Zm6 0h4v9h-4v-9Zm6 0h4v9h-4v-9ZM2 20h20v2H2v-2Z"/></svg>',
        park: '<svg width="13" height="13" viewBox="0 0 24 24" fill="#0066F5"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M9 17V7h4.2a3.2 3.2 0 0 1 0 6.4H9" fill="none" stroke="#FFF" stroke-width="2.2" stroke-linecap="round"/></svg>',
        user: '<svg width="13" height="13" viewBox="0 0 24 24" fill="#0066F5"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>',
        phone: '<svg width="12" height="12" viewBox="0 0 24 24" fill="#0066F5"><path d="M6.6 10.8a15.05 15.05 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25c1.12.37 2.33.57 3.6.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.27.2 2.48.57 3.6a1 1 0 0 1-.25 1l-2.2 2.2Z"/></svg>',
        pinB: '<svg width="12" height="12" viewBox="0 0 24 24" fill="#0066F5"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"/></svg>',
        pinP: '<svg width="13" height="13" viewBox="0 0 24 24" fill="#7C3AED"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"/></svg>',
        pinR: '<svg width="12" height="12" viewBox="0 0 24 24" fill="#EF4444"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"/></svg>',
        other: '<svg width="13" height="13" viewBox="0 0 24 24" fill="#64748B"><circle cx="12" cy="12" r="9" opacity="0.22"/><circle cx="8" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="16" cy="12" r="1.6"/></svg>',
        info: '<svg width="15" height="15" viewBox="0 0 24 24" fill="#475569"><circle cx="12" cy="12" r="10"/><rect x="11" y="10" width="2" height="7" fill="#FFF"/><circle cx="12" cy="7" r="1.2" fill="#FFF"/></svg>',
        bars: '<svg width="15" height="15" viewBox="0 0 24 24" fill="#0066F5"><rect x="3" y="11" width="4" height="10" rx="1"/><rect x="10" y="6" width="4" height="15" rx="1"/><rect x="17" y="13" width="4" height="8" rx="1"/></svg>',
        pdf: '<svg width="22" height="24" viewBox="0 0 24 26" xmlns="http://www.w3.org/2000/svg"><path d="M3 2a2 2 0 0 1 2-2h10l6 6v18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V2Z" fill="#EF4444"/><path d="M15 0v6h6" fill="#FCA5A5"/><text x="12" y="19" text-anchor="middle" font-family="Arial,sans-serif" font-size="7.5" font-weight="900" fill="#FFFFFF">PDF</text></svg>'
      };

      var MONTHS_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
      var MONTHS_FULL = ['January','February','March','April','May','June','July','August','September','October','November','December'];

      function todayIsoStr(){
        var d = new Date();
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      }

      if(!window.__androidTeState){
        var now = new Date();
        window.__androidTeState = {
          mode: 'ALL',
          selectedDate: todayIsoStr(),
          selectedYear: now.getFullYear(),
          selectedMonth: now.getMonth() + 1
        };
      }
      var uiState = window.__androidTeState;

      function esc(v){
        if(typeof escapeHtml === 'function') return escapeHtml(v);
        return String(v == null ? '' : v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
      }
      function fmtMoney2(n){
        var num = Number(n) || 0;
        var sign = num < 0 ? '-' : '';
        return sign + '₹' + Math.abs(num).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      }
      function fmtPct1(n){
        var num = Number(n);
        if(!Number.isFinite(num)) num = 0;
        return num.toFixed(1) + '%';
      }
      function parseTripIsoInfo(raw){
        var s = String(raw || '').trim();
        var m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if(m){
          var y = parseInt(m[1], 10), mo = parseInt(m[2], 10), da = parseInt(m[3], 10);
          return { iso: m[1] + '-' + m[2] + '-' + m[3], ym: m[1] + '-' + m[2], year: y, month: mo, day: da, display: String(da).padStart(2,'0') + ' ' + (MONTHS_SHORT[mo - 1] || '') + ' ' + y };
        }
        m = s.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})/);
        if(m){
          var da2 = parseInt(m[1], 10), mo2 = parseInt(m[2], 10), y2 = parseInt(m[3], 10);
          var iso2 = y2 + '-' + String(mo2).padStart(2,'0') + '-' + String(da2).padStart(2,'0');
          return { iso: iso2, ym: y2 + '-' + String(mo2).padStart(2,'0'), year: y2, month: mo2, day: da2, display: String(da2).padStart(2,'0') + ' ' + (MONTHS_SHORT[mo2 - 1] || '') + ' ' + y2 };
        }
        return { iso: '', ym: '', year: 0, month: 0, day: 0, display: s || '-' };
      }
      function formatMonthLabel(year, month){
        return (MONTHS_FULL[month - 1] || '') + ' ' + year;
      }
      function isCompletedTrip(b){
        if(!b) return false;
        if(typeof isCompletedTripWeb === 'function') return isCompletedTripWeb(b);
        return String(b.tripStatus || '').trim().toLowerCase() === 'completed';
      }
      function classifyTripCategory(b){
        var raw = String((b && (b.tripCategory || b.tripPackage || b.tripType)) || '').toLowerCase();
        if(/rental|hour|\bhr\b|day\s*pkg|day\s*package/.test(raw)) return 'Rentals';
        if(/local|airport/.test(raw)) return 'Local';
        if(/outstation|round|one[-\s]*way/.test(raw)) return 'Outstation';
        if((Number(b && b.distanceKm) || 0) >= 80) return 'Outstation';
        return 'Local';
      }
      function calcTripRow(b, idx){
        var fare = Math.max(0, Number(b.totalAmount) || 0);
        var fuel = Math.max(0, Number(b.fuelExpense) || 0);
        var toll = Math.max(0, Number(b.tollExpense) || 0);
        var parking = Math.max(0, Number(b.parkingExpense) || 0);
        var bata = Math.max(0, Number(b.driverBata) || 0);
        var other = Math.max(0, Number(b.otherExpense) || 0);
        var totalExp = fuel + toll + parking + bata + other;
        var netProfit = fare - totalExp;
        var profitPct = fare > 0 ? (netProfit / fare) * 100 : 0;
        var ref = (typeof buildTripRefCodeWeb === 'function') ? buildTripRefCodeWeb(b, idx) : (b.tripRef || ('TRP-' + String(idx + 1).padStart(4, '0')));
        return {
          b: b,
          ref: ref,
          dateInfo: parseTripIsoInfo(b.tripDate),
          category: classifyTripCategory(b),
          fare: fare,
          fuel: fuel,
          toll: toll,
          parking: parking,
          bata: bata,
          other: other,
          totalExp: totalExp,
          netProfit: netProfit,
          profitPct: profitPct
        };
      }
      function aggregateRows(rows){
        var totalFare = 0, fuel = 0, toll = 0, parking = 0, bata = 0, other = 0, totalExp = 0;
        var cats = {
          Local: { fare: 0, fuel: 0, toll: 0, parking: 0, bata: 0, other: 0, totalExp: 0, count: 0 },
          Outstation: { fare: 0, fuel: 0, toll: 0, parking: 0, bata: 0, other: 0, totalExp: 0, count: 0 },
          Rentals: { fare: 0, fuel: 0, toll: 0, parking: 0, bata: 0, other: 0, totalExp: 0, count: 0 }
        };
        for(var i = 0; i < rows.length; i++){
          var r = rows[i];
          totalFare += r.fare;
          fuel += r.fuel;
          toll += r.toll;
          parking += r.parking;
          bata += r.bata;
          other += r.other;
          totalExp += r.totalExp;
          var c = cats[r.category] || cats.Local;
          c.fare += r.fare; c.fuel += r.fuel; c.toll += r.toll; c.parking += r.parking; c.bata += r.bata; c.other += r.other; c.totalExp += r.totalExp; c.count += 1;
        }
        var netProfit = totalFare - totalExp;
        var profitPct = totalFare > 0 ? (netProfit / totalFare) * 100 : 0;
        ['Local','Outstation','Rentals'].forEach(function(k){
          var ck = cats[k];
          ck.netProfit = ck.fare - ck.totalExp;
          ck.profitPct = ck.fare > 0 ? (ck.netProfit / ck.fare) * 100 : 0;
        });
        return {
          count: rows.length,
          totalFare: totalFare,
          fuel: fuel,
          toll: toll,
          parking: parking,
          bata: bata,
          other: other,
          totalExp: totalExp,
          netProfit: netProfit,
          profitPct: profitPct,
          cats: cats
        };
      }
      function getFilteredRows(){
        var all = (typeof state !== 'undefined' && Array.isArray(state.bookings)) ? state.bookings.filter(isCompletedTrip) : [];
        var rows = all.map(function(b, i){ return calcTripRow(b, i); });
        if(uiState.mode === 'DATE'){
          return rows.filter(function(r){ return r.dateInfo.iso === uiState.selectedDate; });
        }
        if(uiState.mode === 'MONTH'){
          var ym = uiState.selectedYear + '-' + String(uiState.selectedMonth).padStart(2, '0');
          return rows.filter(function(r){ return r.dateInfo.ym === ym; });
        }
        return rows;
      }

      function buildKpiRow(agg){
        var pCls = agg.netProfit < 0 ? 'red' : 'green';
        var mCls = agg.profitPct < 0 ? 'red' : 'purple';
        return '<div class="ate-kpi-row">' +
          '<div class="ate-kpi-card trips">' + ICO.car + '<div class="ate-kpi-lbl">Total Trips</div><div class="ate-kpi-val navy">' + agg.count + '</div></div>' +
          '<div class="ate-kpi-card fare">' + ICO.rupee + '<div class="ate-kpi-lbl">Total Trip Fare</div><div class="ate-kpi-val blue">' + fmtMoney2(agg.totalFare) + '</div></div>' +
          '<div class="ate-kpi-card profit">' + ICO.growth + '<div class="ate-kpi-lbl">Net Profit</div><div class="ate-kpi-val ' + pCls + '">' + fmtMoney2(agg.netProfit) + '</div></div>' +
          '<div class="ate-kpi-card margin">' + ICO.pie + '<div class="ate-kpi-lbl">Profit %</div><div class="ate-kpi-val ' + mCls + '">' + fmtPct1(agg.profitPct) + '</div></div>' +
        '</div>';
      }
      function buildCatBox(cls, title, iconHtml, c){
        var npCls = c.netProfit < 0 ? 'red' : 'green';
        var pmCls = c.profitPct < 0 ? 'red' : 'purple';
        return '<div class="ate-cat-card ' + cls + '">' +
          '<div class="ate-cat-head">' + iconHtml + '<span>' + title + '</span></div>' +
          '<div class="ate-cat-metrics">' +
            '<div class="ate-cat-cell">' + ICO.rupeeSm + '<div class="ate-cat-mlbl">Total Amount</div><div class="ate-cat-mval">' + fmtMoney2(c.fare) + '</div></div>' +
            '<div class="ate-cat-cell">' + ICO.fuel + '<div class="ate-cat-mlbl">Fuel</div><div class="ate-cat-mval">' + fmtMoney2(c.fuel) + '</div></div>' +
            '<div class="ate-cat-cell">' + ICO.toll + '<div class="ate-cat-mlbl">Tolls</div><div class="ate-cat-mval">' + fmtMoney2(c.toll) + '</div></div>' +
            '<div class="ate-cat-cell">' + ICO.calcBlue + '<div class="ate-cat-mlbl">Total Expenses</div><div class="ate-cat-mval">' + fmtMoney2(c.totalExp) + '</div></div>' +
            '<div class="ate-cat-cell">' + ICO.growthSm + '<div class="ate-cat-mlbl">Net Profit</div><div class="ate-cat-mval ' + npCls + '">' + fmtMoney2(c.netProfit) + '</div></div>' +
            '<div class="ate-cat-cell">' + ICO.pieSm + '<div class="ate-cat-mlbl">Profit %</div><div class="ate-cat-mval ' + pmCls + '">' + fmtPct1(c.profitPct) + '</div></div>' +
          '</div>' +
        '</div>';
      }
      function buildSplitDashboard(agg){
        return '<div class="ate-split-grid">' +
          '<div class="ate-panel-col">' +
            '<div class="ate-blue-bar">' + ICO.carW + '<span>Trip Details</span></div>' +
            buildCatBox('local', 'Local', ICO.pinB, agg.cats.Local) +
            buildCatBox('outstation', 'Outstation', ICO.pinP, agg.cats.Outstation) +
            buildCatBox('rentals', 'Rentals', ICO.carG, agg.cats.Rentals) +
          '</div>' +
          '<div class="ate-panel-col">' +
            '<div class="ate-blue-bar">' + ICO.calc + '<span>Expenses Overview</span></div>' +
            '<div class="ate-exp-card">' +
              '<div class="ate-exp-list">' +
                '<div class="ate-exp-row"><div class="ate-exp-name">' + ICO.fuel + '<span>Fuel</span></div><div class="ate-exp-amt">' + fmtMoney2(agg.fuel) + '</div></div>' +
                '<div class="ate-exp-row"><div class="ate-exp-name">' + ICO.toll + '<span>Toll</span></div><div class="ate-exp-amt">' + fmtMoney2(agg.toll) + '</div></div>' +
                '<div class="ate-exp-row"><div class="ate-exp-name">' + ICO.park + '<span>Parking</span></div><div class="ate-exp-amt">' + fmtMoney2(agg.parking) + '</div></div>' +
                '<div class="ate-exp-row"><div class="ate-exp-name">' + ICO.user + '<span>Driver Bata</span></div><div class="ate-exp-amt">' + fmtMoney2(agg.bata) + '</div></div>' +
                '<div class="ate-exp-row"><div class="ate-exp-name">' + ICO.other + '<span>Others</span></div><div class="ate-exp-amt">' + fmtMoney2(agg.other) + '</div></div>' +
              '</div>' +
              '<div class="ate-exp-total-box">' +
                '<div class="ate-exp-total-lbl">Total Expenses</div>' +
                '<div class="ate-exp-total-val">' + fmtMoney2(agg.totalExp) + '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';
      }
      function buildFinSummary(agg){
        var npCls = agg.netProfit < 0 ? 'red' : 'green';
        var pmCls = agg.profitPct < 0 ? 'red' : 'purple';
        return '<div class="ate-fin-card">' +
          '<div class="ate-fin-head">' + ICO.bars + '<span>Financial Summary</span></div>' +
          '<div class="ate-fin-grid">' +
            '<div class="ate-fin-col">' + ICO.car + '<div class="ate-fin-lbl">Total Trips</div><div class="ate-fin-val navy">' + agg.count + '</div></div>' +
            '<div class="ate-fin-col">' + ICO.rupee + '<div class="ate-fin-lbl">Total Trip Fare</div><div class="ate-fin-val blue">' + fmtMoney2(agg.totalFare) + '</div></div>' +
            '<div class="ate-fin-col">' + ICO.growth + '<div class="ate-fin-lbl">Net Profit</div><div class="ate-fin-val ' + npCls + '">' + fmtMoney2(agg.netProfit) + '</div></div>' +
            '<div class="ate-fin-col">' + ICO.pie + '<div class="ate-fin-lbl">Profit Margin</div><div class="ate-fin-val ' + pmCls + '">' + fmtPct1(agg.profitPct) + '</div></div>' +
          '</div>' +
        '</div>';
      }
      function buildTripCard(r){
        var b = r.b;
        var vehText = [b.vehicleModel || b.vehicleCategory || 'Cab', b.vehicleNumber ? '(' + b.vehicleNumber + ')' : ''].filter(Boolean).join(' ');
        var driverText = b.driverName ? (b.driverName + (b.driverPhone ? ' (' + b.driverPhone + ')' : '')) : 'Not Assigned';
        var catCls = r.category === 'Outstation' ? 'outstation' : (r.category === 'Rentals' ? 'rentals' : 'local');
        var npCls = r.netProfit < 0 ? 'red' : 'green';
        var pmCls = r.profitPct < 0 ? 'red' : 'purple';
        return '<div class="ate-trip-card">' +
          '<div class="ate-trip-top">' +
            '<span class="ate-trip-ref-pill">TRIP #' + esc(r.ref) + '</span>' +
            '<span class="ate-trip-date">' + ICO.cal + '<span>' + esc(r.dateInfo.display) + '</span></span>' +
          '</div>' +
          '<div class="ate-trip-body">' +
            '<div class="ate-trip-sec">' +
              '<div class="ate-trow bold">' + ICO.user + '<span>' + esc(b.customerName || 'Customer') + '</span></div>' +
              '<div class="ate-trow">' + ICO.phone + '<span>' + esc(b.customerPhone || 'N/A') + '</span></div>' +
              '<div class="ate-trow">' + ICO.pinB + '<span>Pickup: ' + esc(b.pickupLocation || 'N/A') + '</span></div>' +
              '<div class="ate-trow">' + ICO.pinR + '<span>Drop: ' + esc(b.dropLocation || 'N/A') + '</span></div>' +
            '</div>' +
            '<div class="ate-trip-sec ate-veh-center">' +
              ICO.car +
              '<div class="ate-veh-name">' + esc(vehText) + '</div>' +
              '<div class="ate-driver-lbl">Driver: ' + esc(driverText) + '</div>' +
              '<span class="ate-cat-pill ' + catCls + '">' + esc(r.category) + '</span>' +
            '</div>' +
            '<div class="ate-trip-sec">' +
              '<div class="ate-exp-line"><span class="ate-exp-line-l">' + ICO.fuel + '<span>Fuel</span></span><span class="ate-exp-line-v">' + fmtMoney2(r.fuel) + '</span></div>' +
              '<div class="ate-exp-line"><span class="ate-exp-line-l">' + ICO.toll + '<span>Toll</span></span><span class="ate-exp-line-v">' + fmtMoney2(r.toll) + '</span></div>' +
              '<div class="ate-exp-line"><span class="ate-exp-line-l">' + ICO.park + '<span>Parking</span></span><span class="ate-exp-line-v">' + fmtMoney2(r.parking) + '</span></div>' +
              (r.bata > 0 ? '<div class="ate-exp-line"><span class="ate-exp-line-l">' + ICO.user + '<span>Driver Bata</span></span><span class="ate-exp-line-v">' + fmtMoney2(r.bata) + '</span></div>' : '') +
              '<div class="ate-exp-line"><span class="ate-exp-line-l">' + ICO.other + '<span>Other</span></span><span class="ate-exp-line-v">' + fmtMoney2(r.other) + '</span></div>' +
              '<div class="ate-trip-exp-tot"><span>Total Expenses</span><span>' + fmtMoney2(r.totalExp) + '</span></div>' +
            '</div>' +
            '<div class="ate-trip-sec ate-fin-right">' +
              '<div><div class="ate-metric-blk-lbl">Total Fare</div><div class="ate-metric-blk-val navy">' + fmtMoney2(r.fare) + '</div></div>' +
              '<div><div class="ate-metric-blk-lbl">Net Profit</div><div class="ate-metric-blk-val ' + npCls + '">' + fmtMoney2(r.netProfit) + '</div></div>' +
              '<div><div class="ate-metric-blk-lbl">Profit %</div><div class="ate-metric-blk-val ' + pmCls + '">' + fmtPct1(r.profitPct) + '</div></div>' +
            '</div>' +
          '</div>' +
        '</div>';
      }

      function closePickerModal(){
        var old = document.getElementById('android-te-picker-modal');
        if(old && old.parentNode) old.parentNode.removeChild(old);
      }
      function openDatePickerModal(){
        closePickerModal();
        var wrap = document.createElement('div');
        wrap.id = 'android-te-picker-modal';
        wrap.innerHTML =
          '<div class="ate-modal-card">' +
            '<div class="ate-modal-head"><span>Select Trip Date</span><button type="button" class="ate-modal-x" id="ate-mx">&times;</button></div>' +
            '<div class="ate-modal-body">' +
              '<input type="date" class="ate-date-input" id="ate-date-inp" value="' + esc(uiState.selectedDate) + '" />' +
              '<div class="ate-modal-actions">' +
                '<button type="button" class="ate-modal-btn cancel" id="ate-mc">Cancel</button>' +
                '<button type="button" class="ate-modal-btn apply" id="ate-ma">Apply Date</button>' +
              '</div>' +
            '</div>' +
          '</div>';
        document.body.appendChild(wrap);
        wrap.addEventListener('click', function(ev){ if(ev.target === wrap) closePickerModal(); });
        var mx = document.getElementById('ate-mx'); if(mx) mx.onclick = closePickerModal;
        var mc = document.getElementById('ate-mc'); if(mc) mc.onclick = closePickerModal;
        var ma = document.getElementById('ate-ma'); if(ma) ma.onclick = function(){
          var inp = document.getElementById('ate-date-inp');
          if(inp && inp.value){ uiState.selectedDate = inp.value; }
          uiState.mode = 'DATE';
          closePickerModal();
          renderTeView();
        };
      }
      function openMonthPickerModal(){
        closePickerModal();
        var tmpY = uiState.selectedYear;
        var tmpM = uiState.selectedMonth;
        var wrap = document.createElement('div');
        wrap.id = 'android-te-picker-modal';
        function paint(){
          var btns = MONTHS_SHORT.map(function(ml, idx){
            var mNum = idx + 1;
            return '<button type="button" class="ate-month-btn ' + (mNum === tmpM ? 'active' : '') + '" data-m="' + mNum + '">' + ml + '</button>';
          }).join('');
          wrap.innerHTML =
            '<div class="ate-modal-card">' +
              '<div class="ate-modal-head"><span>Select Month &amp; Year</span><button type="button" class="ate-modal-x" id="ate-mx">&times;</button></div>' +
              '<div class="ate-modal-body">' +
                '<div class="ate-year-row">' +
                  '<button type="button" class="ate-year-btn" id="ate-yp">&lsaquo;</button>' +
                  '<span class="ate-year-txt">' + tmpY + '</span>' +
                  '<button type="button" class="ate-year-btn" id="ate-yn">&rsaquo;</button>' +
                '</div>' +
                '<div class="ate-months-grid">' + btns + '</div>' +
                '<div class="ate-modal-actions">' +
                  '<button type="button" class="ate-modal-btn cancel" id="ate-mc">Cancel</button>' +
                  '<button type="button" class="ate-modal-btn apply" id="ate-ma">Apply Month</button>' +
                '</div>' +
              '</div>' +
            '</div>';
          var mx = document.getElementById('ate-mx'); if(mx) mx.onclick = closePickerModal;
          var mc = document.getElementById('ate-mc'); if(mc) mc.onclick = closePickerModal;
          var yp = document.getElementById('ate-yp'); if(yp) yp.onclick = function(){ tmpY -= 1; paint(); };
          var yn = document.getElementById('ate-yn'); if(yn) yn.onclick = function(){ tmpY += 1; paint(); };
          var mBtns = wrap.querySelectorAll('.ate-month-btn');
          for(var i = 0; i < mBtns.length; i++){
            (function(btn){
              btn.onclick = function(){
                tmpM = parseInt(btn.getAttribute('data-m'), 10) || tmpM;
                paint();
              };
            })(mBtns[i]);
          }
          var ma = document.getElementById('ate-ma'); if(ma) ma.onclick = function(){
            uiState.selectedYear = tmpY;
            uiState.selectedMonth = tmpM;
            uiState.mode = 'MONTH';
            closePickerModal();
            renderTeView();
          };
        }
        document.body.appendChild(wrap);
        wrap.addEventListener('click', function(ev){ if(ev.target === wrap) closePickerModal(); });
        paint();
      }

      function downloadTeModePdf(){
        var rows = getFilteredRows();
        var agg = aggregateRows(rows);
        var agencyName = (typeof state !== 'undefined' && state.settings && state.settings.agencyName) ? String(state.settings.agencyName).trim() : 'Travel CRM';
        var genDate = (typeof todayDdMmYyyy === 'function') ? todayDdMmYyyy() : parseTripIsoInfo(todayIsoStr()).display;
        var modeLabel = 'All Dates (Financial Summary)';
        var fileTag = 'All_Dates';
        if(uiState.mode === 'DATE'){
          modeLabel = 'Date Wise: ' + parseTripIsoInfo(uiState.selectedDate).display;
          fileTag = 'Date_' + uiState.selectedDate;
        } else if(uiState.mode === 'MONTH'){
          modeLabel = 'Month Wise: ' + formatMonthLabel(uiState.selectedYear, uiState.selectedMonth);
          fileTag = 'Month_' + uiState.selectedYear + '_' + String(uiState.selectedMonth).padStart(2, '0');
        }
        function catTr(name, c){
          return '<tr><td style="padding:7px;border:1px solid #CBD5E1;font-weight:700;">' + name + '</td>' +
            '<td style="padding:7px;border:1px solid #CBD5E1;text-align:right;">' + fmtMoney2(c.fare) + '</td>' +
            '<td style="padding:7px;border:1px solid #CBD5E1;text-align:right;">' + fmtMoney2(c.fuel) + '</td>' +
            '<td style="padding:7px;border:1px solid #CBD5E1;text-align:right;">' + fmtMoney2(c.toll) + '</td>' +
            '<td style="padding:7px;border:1px solid #CBD5E1;text-align:right;">' + fmtMoney2(c.totalExp) + '</td>' +
            '<td style="padding:7px;border:1px solid #CBD5E1;text-align:right;color:' + (c.netProfit < 0 ? '#DC2626' : '#059669') + ';font-weight:800;">' + fmtMoney2(c.netProfit) + '</td>' +
            '<td style="padding:7px;border:1px solid #CBD5E1;text-align:right;">' + fmtPct1(c.profitPct) + '</td></tr>';
        }
        var summarySection =
          '<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-bottom:14px;">' +
            '<div style="padding:9px;border:1px solid #CBD5E1;border-radius:8px;background:#F0F7FF;"><div style="font-size:10.5px;color:#475569;">Total Trips</div><div style="font-size:15px;font-weight:900;color:#0F2B5B;">' + agg.count + '</div></div>' +
            '<div style="padding:9px;border:1px solid #CBD5E1;border-radius:8px;background:#E8F3FF;"><div style="font-size:10.5px;color:#1D4ED8;">Total Trip Fare</div><div style="font-size:14px;font-weight:900;color:#0052D6;">' + fmtMoney2(agg.totalFare) + '</div></div>' +
            '<div style="padding:9px;border:1px solid #FECDD3;border-radius:8px;background:#FFF1F2;"><div style="font-size:10.5px;color:#E11D48;">Total Expenses</div><div style="font-size:14px;font-weight:900;color:#DC2626;">' + fmtMoney2(agg.totalExp) + '</div></div>' +
            '<div style="padding:9px;border:1px solid #BBF7D0;border-radius:8px;background:#F0FDF4;"><div style="font-size:10.5px;color:#15803D;">Net Profit</div><div style="font-size:14px;font-weight:900;color:' + (agg.netProfit < 0 ? '#DC2626' : '#059669') + ';">' + fmtMoney2(agg.netProfit) + '</div></div>' +
            '<div style="padding:9px;border:1px solid #DDD6FE;border-radius:8px;background:#F5F3FF;"><div style="font-size:10.5px;color:#6D28D9;">Profit %</div><div style="font-size:14px;font-weight:900;color:#7C3AED;">' + fmtPct1(agg.profitPct) + '</div></div>' +
          '</div>';
        var catAndExpHtml =
          '<h3 style="font-size:13px;color:#0F2B5B;margin:10px 0 6px 0;">Category-Wise Summary</h3>' +
          '<table style="width:100%;border-collapse:collapse;font-size:11.5px;margin-bottom:12px;">' +
            '<thead><tr style="background:#EFF6FF;">' +
              '<th style="padding:7px;border:1px solid #CBD5E1;text-align:left;">Category</th>' +
              '<th style="padding:7px;border:1px solid #CBD5E1;text-align:right;">Total Amount</th>' +
              '<th style="padding:7px;border:1px solid #CBD5E1;text-align:right;">Fuel</th>' +
              '<th style="padding:7px;border:1px solid #CBD5E1;text-align:right;">Tolls</th>' +
              '<th style="padding:7px;border:1px solid #CBD5E1;text-align:right;">Total Expenses</th>' +
              '<th style="padding:7px;border:1px solid #CBD5E1;text-align:right;">Net Profit</th>' +
              '<th style="padding:7px;border:1px solid #CBD5E1;text-align:right;">Profit %</th>' +
            '</tr></thead>' +
            '<tbody>' + catTr('Local', agg.cats.Local) + catTr('Outstation', agg.cats.Outstation) + catTr('Rentals', agg.cats.Rentals) + '</tbody>' +
          '</table>' +
          '<h3 style="font-size:13px;color:#0F2B5B;margin:10px 0 6px 0;">Expenses Overview</h3>' +
          '<table style="width:100%;border-collapse:collapse;font-size:11.5px;margin-bottom:14px;">' +
            '<tbody>' +
              '<tr><td style="padding:6px;border:1px solid #CBD5E1;">Fuel</td><td style="padding:6px;border:1px solid #CBD5E1;text-align:right;font-weight:700;">' + fmtMoney2(agg.fuel) + '</td>' +
              '<td style="padding:6px;border:1px solid #CBD5E1;">Toll</td><td style="padding:6px;border:1px solid #CBD5E1;text-align:right;font-weight:700;">' + fmtMoney2(agg.toll) + '</td></tr>' +
              '<tr><td style="padding:6px;border:1px solid #CBD5E1;">Parking</td><td style="padding:6px;border:1px solid #CBD5E1;text-align:right;font-weight:700;">' + fmtMoney2(agg.parking) + '</td>' +
              '<td style="padding:6px;border:1px solid #CBD5E1;">Driver Bata</td><td style="padding:6px;border:1px solid #CBD5E1;text-align:right;font-weight:700;">' + fmtMoney2(agg.bata) + '</td></tr>' +
              '<tr><td style="padding:6px;border:1px solid #CBD5E1;">Others</td><td style="padding:6px;border:1px solid #CBD5E1;text-align:right;font-weight:700;">' + fmtMoney2(agg.other) + '</td>' +
              '<td style="padding:6px;border:1px solid #CBD5E1;background:#EFF6FF;font-weight:900;">Total Expenses</td><td style="padding:6px;border:1px solid #CBD5E1;background:#EFF6FF;text-align:right;font-weight:900;color:#0052D6;">' + fmtMoney2(agg.totalExp) + '</td></tr>' +
            '</tbody>' +
          '</table>';
        var tripDetailsHtml = '';
        if(uiState.mode !== 'ALL'){
          var tRows = rows.map(function(r){
            var b = r.b;
            var veh = [b.vehicleModel || b.vehicleCategory || 'Cab', b.vehicleNumber || ''].filter(Boolean).join(' ');
            var drv = b.driverName ? (b.driverName + (b.driverPhone ? ' (' + b.driverPhone + ')' : '')) : 'Not Assigned';
            return '<tr>' +
              '<td style="padding:6px;border:1px solid #CBD5E1;font-weight:800;">' + esc(r.ref) + '<br/><span style="font-weight:400;color:#64748B;">' + esc(r.dateInfo.display) + '</span></td>' +
              '<td style="padding:6px;border:1px solid #CBD5E1;">' + esc(b.customerName || 'Customer') + '<br/><span style="color:#475569;">' + esc(b.customerPhone || 'N/A') + '</span></td>' +
              '<td style="padding:6px;border:1px solid #CBD5E1;">' + esc(b.pickupLocation || '-') + ' &rarr; ' + esc(b.dropLocation || '-') + '<br/><span style="color:#0052D6;font-weight:700;">' + esc(r.category) + '</span></td>' +
              '<td style="padding:6px;border:1px solid #CBD5E1;">' + esc(veh) + '<br/><span style="color:#475569;">Driver: ' + esc(drv) + '</span></td>' +
              '<td style="padding:6px;border:1px solid #CBD5E1;text-align:right;">' + fmtMoney2(r.fare) + '</td>' +
              '<td style="padding:6px;border:1px solid #CBD5E1;text-align:right;font-size:10px;">F:' + fmtMoney2(r.fuel) + '<br/>T:' + fmtMoney2(r.toll) + '<br/>P:' + fmtMoney2(r.parking) + '<br/>B:' + fmtMoney2(r.bata) + '<br/>O:' + fmtMoney2(r.other) + '</td>' +
              '<td style="padding:6px;border:1px solid #CBD5E1;text-align:right;color:#DC2626;font-weight:800;">' + fmtMoney2(r.totalExp) + '</td>' +
              '<td style="padding:6px;border:1px solid #CBD5E1;text-align:right;color:' + (r.netProfit < 0 ? '#DC2626' : '#059669') + ';font-weight:800;">' + fmtMoney2(r.netProfit) + '<br/>(' + fmtPct1(r.profitPct) + ')</td>' +
            '</tr>';
          }).join('');
          tripDetailsHtml =
            '<h3 style="font-size:13px;color:#0F2B5B;margin:12px 0 6px 0;">Individual Trip Details (' + rows.length + ')</h3>' +
            '<table style="width:100%;border-collapse:collapse;font-size:10.5px;">' +
              '<thead><tr style="background:#EFF6FF;">' +
                '<th style="padding:6px;border:1px solid #CBD5E1;text-align:left;">Ref / Date</th>' +
                '<th style="padding:6px;border:1px solid #CBD5E1;text-align:left;">Customer</th>' +
                '<th style="padding:6px;border:1px solid #CBD5E1;text-align:left;">Route / Cat</th>' +
                '<th style="padding:6px;border:1px solid #CBD5E1;text-align:left;">Vehicle / Driver</th>' +
                '<th style="padding:6px;border:1px solid #CBD5E1;text-align:right;">Fare</th>' +
                '<th style="padding:6px;border:1px solid #CBD5E1;text-align:right;">Exp. Breakdown</th>' +
                '<th style="padding:6px;border:1px solid #CBD5E1;text-align:right;">Total Exp</th>' +
                '<th style="padding:6px;border:1px solid #CBD5E1;text-align:right;">Net Profit</th>' +
              '</tr></thead>' +
              '<tbody>' + (tRows || '<tr><td colspan="8" style="padding:12px;text-align:center;border:1px solid #CBD5E1;">No completed trips found for this period.</td></tr>') + '</tbody>' +
            '</table>';
        }
        var sheetHtml =
          '<div style="font-family:Inter,Arial,sans-serif;color:#0F172A;padding:12px;">' +
            '<div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #0052D6;padding-bottom:9px;margin-bottom:12px;">' +
              '<div><div style="font-size:19px;font-weight:900;color:#0052D6;">' + esc(agencyName) + ' &mdash; Trips &amp; Expenses</div>' +
              '<div style="font-size:11.5px;color:#475569;margin-top:2px;">' + esc(modeLabel) + '</div></div>' +
              '<div style="font-size:11px;color:#475569;text-align:right;">Generated: ' + esc(genDate) + '</div>' +
            '</div>' +
            summarySection +
            (uiState.mode === 'DATE' ? '' : catAndExpHtml) +
            tripDetailsHtml +
          '</div>';
        var fileName = 'Trips_Expenses_' + fileTag + '.html';
        if(typeof triggerStandaloneDocDownload === 'function'){
          triggerStandaloneDocDownload(fileName, 'Trips & Expenses - ' + modeLabel, sheetHtml);
        }
        if(typeof openPreviewSheetModal === 'function'){
          openPreviewSheetModal('Trips & Expenses - ' + modeLabel, sheetHtml, fileName);
        }
      }

      function renderTeView(){
        var section = document.getElementById('section-content');
        if(!section) return;
        var root = document.getElementById('android-te-root');
        if(!root){
          root = document.createElement('div');
          root.id = 'android-te-root';
          section.appendChild(root);
        }
        var rows = getFilteredRows();
        var agg = aggregateRows(rows);
        var filterHtml =
          '<div class="ate-filter-row">' +
            '<button type="button" class="ate-filter-pill ' + (uiState.mode === 'ALL' ? 'active' : '') + '" id="ate-f-all">' + ICO.db + '<span>All Dates</span></button>' +
            '<button type="button" class="ate-filter-pill ' + (uiState.mode === 'DATE' ? 'active' : '') + '" id="ate-f-date">' + ICO.cal + '<span>Date Wise</span></button>' +
            '<button type="button" class="ate-filter-pill ' + (uiState.mode === 'MONTH' ? 'active' : '') + '" id="ate-f-month">' + ICO.cal + '<span>Month Wise</span></button>' +
          '</div>';
        var bodyHtml = '';
        if(uiState.mode === 'ALL'){
          // Reference Image 1 ONLY: Financial dashboard only, ZERO individual trip cards
          bodyHtml = filterHtml + buildKpiRow(agg) + buildSplitDashboard(agg) + buildFinSummary(agg);
        } else {
          // Reference Image 2: Date Wise & Month Wise
          var isMonth = uiState.mode === 'MONTH';
          var selLbl = isMonth ? 'Selected Month:' : 'Selected Date:';
          var selVal = isMonth ? formatMonthLabel(uiState.selectedYear, uiState.selectedMonth) : parseTripIsoInfo(uiState.selectedDate).display;
          var pickerBar =
            '<button type="button" class="ate-picker-bar" id="ate-open-picker">' +
              '<span class="ate-picker-bar-left">' + ICO.cal + '<span>' + selLbl + ' <span class="ate-picker-val">' + esc(selVal) + '</span></span></span>' +
              '<span>&#9662;</span>' +
            '</button>';
          var expStrip =
            '<div class="ate-exp-strip">' +
              '<span class="ate-exp-strip-left">' + ICO.calcBlue + '<span>' + (isMonth ? 'Monthly Total Expenses' : 'Total Expenses') + '</span></span>' +
              '<strong>' + fmtMoney2(agg.totalExp) + '</strong>' +
            '</div>';
          var monthSummaries = isMonth ? buildSplitDashboard(agg) : '';
          var tripsHeader = '<div class="ate-blue-bar">' + ICO.carW + '<span>Trip Details &ndash; ' + esc(selVal) + '</span></div>';
          var tripsContent = rows.length === 0
            ? '<div class="ate-empty-card">No completed trips found for <strong>' + esc(selVal) + '</strong>.<br/><button type="button" class="ate-empty-btn" id="ate-back-all">Show All Dates</button></div>'
            : '<div class="ate-trips-list">' + rows.map(buildTripCard).join('') + '</div>';
          var bannerTxt = (rows.length > 0 ? 'Showing ' + rows.length + ' trip' + (rows.length === 1 ? '' : 's') + ' for selected ' : 'No trips for selected ') + (isMonth ? 'month: ' : 'date: ') + selVal;
          var infoBanner = '<div class="ate-info-banner">' + ICO.info + '<span>' + esc(bannerTxt) + '</span></div>';
          bodyHtml = filterHtml + pickerBar + buildKpiRow(agg) + expStrip + monthSummaries + tripsHeader + tripsContent + infoBanner;
        }
        root.innerHTML = bodyHtml;

        var fAll = document.getElementById('ate-f-all');
        if(fAll) fAll.onclick = function(){ uiState.mode = 'ALL'; closePickerModal(); renderTeView(); };
        var fDate = document.getElementById('ate-f-date');
        if(fDate) fDate.onclick = function(){ uiState.mode = 'DATE'; renderTeView(); openDatePickerModal(); };
        var fMonth = document.getElementById('ate-f-month');
        if(fMonth) fMonth.onclick = function(){ uiState.mode = 'MONTH'; renderTeView(); openMonthPickerModal(); };
        var op = document.getElementById('ate-open-picker');
        if(op) op.onclick = function(){ if(uiState.mode === 'MONTH'){ openMonthPickerModal(); } else { openDatePickerModal(); } };
        var backAll = document.getElementById('ate-back-all');
        if(backAll) backAll.onclick = function(){ uiState.mode = 'ALL'; closePickerModal(); renderTeView(); };
      }

      var syncingTe = false;
      function syncTe(){
        if(syncingTe) return;
        var isDesk = document.body.classList.contains('desktop-webpage-mode');
        var section = document.getElementById('section-content');
        var isTe = !isDesk && !!(section && section.querySelector('.te-hero-bar'));
        if(!isTe){
          document.body.classList.remove('android-te-screen', 'android-te-form-open');
          closePickerModal();
          var oldDock = document.getElementById('android-te-pdf-dock');
          if(oldDock && oldDock.parentNode) oldDock.parentNode.removeChild(oldDock);
          var isBhNow = !!(section && section.querySelector('.bh-hero-bar') && document.getElementById('booking-history-cards-anchor'));
          var isIhNow = !!(section && section.querySelector('.ih-hero-bar') && document.getElementById('invoice-history-table-anchor'));
          var isGtNow = !!(section && section.querySelector('.gt-hero-bar') && section.querySelector('.gt-sheet-card'));
          if(!isBhNow && !isIhNow && !isGtNow && !document.body.classList.contains('android-bh-screen') && !document.body.classList.contains('android-ih-screen') && !document.body.classList.contains('android-gt-screen')){
            var oldFooter = document.getElementById('android-bh-skyline-footer');
            if(oldFooter && oldFooter.parentNode) oldFooter.parentNode.removeChild(oldFooter);
            var oldCi = document.querySelector('#cloud-sync-connect-pill .android-bh-cloud-icon');
            if(oldCi && oldCi.parentNode) oldCi.parentNode.removeChild(oldCi);
            var oldCar = document.getElementById('module-top-car-icon');
            if(oldCar && oldCar.dataset && typeof oldCar.dataset.androidBhOrig !== 'undefined'){
              oldCar.innerHTML = oldCar.dataset.androidBhOrig;
              delete oldCar.dataset.androidBhOrig;
            }
          }
          return;
        }
        syncingTe = true;
        try {
          document.body.classList.add('android-te-screen');
          var formOpen = !!document.getElementById('te-form-root');
          document.body.classList.toggle('android-te-form-open', formOpen);

          var wave = document.getElementById('module-wave-backdrop');
          if(wave && !wave.querySelector('.android-bh-hero-art')){
            wave.insertAdjacentHTML('beforeend', HERO_ART_SVG);
          }
          var car = document.getElementById('module-top-car-icon');
          if(car && !car.querySelector('svg')){
            if(typeof car.dataset.androidBhOrig === 'undefined'){ car.dataset.androidBhOrig = car.innerHTML; }
            car.innerHTML = RED_CAR_SVG;
          }
          var syncBtn = document.getElementById('cloud-sync-connect-pill');
          if(syncBtn && !syncBtn.querySelector('.android-bh-cloud-icon')){
            var ci = document.createElement('span');
            ci.className = 'android-bh-cloud-icon';
            ci.innerHTML = CLOUD_SVG;
            syncBtn.insertBefore(ci, syncBtn.firstChild);
          }
          var footer = document.getElementById('android-bh-skyline-footer');
          if(!footer){
            footer = document.createElement('div');
            footer.id = 'android-bh-skyline-footer';
            footer.innerHTML = SKYLINE_SVG;
            document.body.appendChild(footer);
          }
          // Hero back button, % icon tile & breadcrumb line
          var hero = section.querySelector('.te-hero-bar');
          if(hero){
            if(!hero.querySelector('.ate-hero-back')){
              var backBtn = document.createElement('button');
              backBtn.type = 'button';
              backBtn.className = 'ate-hero-back';
              backBtn.innerHTML = '&#8592;';
              backBtn.onclick = function(){ if(typeof selectSection === 'function'){ selectSection('DASHBOARD'); } };
              hero.insertBefore(backBtn, hero.firstChild);
            }
            var tile = hero.querySelector('.te-hero-icon-tile');
            if(tile && tile.textContent.trim() !== '%'){
              tile.textContent = '%';
            }
            var titleWrap = hero.querySelector('.te-hero-main > div:last-child');
            if(titleWrap && !titleWrap.querySelector('.ate-hero-crumb-line')){
              var cl = document.createElement('div');
              cl.className = 'ate-hero-crumb-line';
              cl.textContent = 'Home > Trips & Expenses > All Trips';
              titleWrap.appendChild(cl);
            }
          }
          // Single Download PDF floating button
          var dock = document.getElementById('android-te-pdf-dock');
          if(!dock){
            dock = document.createElement('div');
            dock.id = 'android-te-pdf-dock';
            dock.innerHTML = '<button type="button" class="ate-pdf-btn" id="ate-pdf-trigger">' + ICO.pdf + '<span>Download PDF</span></button>';
            document.body.appendChild(dock);
            var pdfBtn = document.getElementById('ate-pdf-trigger');
            if(pdfBtn) pdfBtn.onclick = downloadTeModePdf;
          }
          renderTeView();
        } finally {
          syncingTe = false;
        }
      }
      window.__androidTeSync = syncTe;
      window.__androidTeDownloadPdf = downloadTeModePdf;
      syncTe();
      var target = document.getElementById('section-content') || document.body;
      if(typeof MutationObserver !== 'undefined'){
        window.__androidTeObserver = new MutationObserver(function(){ syncTe(); });
        window.__androidTeObserver.observe(target, { childList: true, subtree: false });
      }
    })();
  """.trimIndent()

  fun applyViewportMode(wv: WebView?, desktop: Boolean) {
    wv ?: return
    wv.settings.loadWithOverviewMode = desktop
    wv.settings.builtInZoomControls = desktop
    wv.settings.displayZoomControls = false
    wv.isHorizontalScrollBarEnabled = desktop
    val escapedFormCss = jsEscapeSingleQuoted(androidSingleColFormsCss)
    val escapedBhCss = jsEscapeSingleQuoted(androidBookingHistoryCss)
    val escapedIhCss = jsEscapeSingleQuoted(androidInvoiceHistoryCss)
    val escapedGtCss = jsEscapeSingleQuoted(androidGstTaxCss)
    val escapedTeCss = jsEscapeSingleQuoted(androidTripsExpensesCss)
    val js = if (desktop) {
      """
        (function(){
          var m = document.getElementById('crm-viewport-meta');
          if(m){ m.setAttribute('content', 'width=1080, initial-scale=0.35, minimum-scale=0.25, maximum-scale=2.0, user-scalable=yes'); }
          document.body.classList.add('desktop-webpage-mode');
          document.body.classList.remove('android-bh-screen', 'android-bh-empty', 'android-bh-form-open', 'android-ih-screen', 'android-ih-form-open', 'android-gt-screen', 'android-gt-pdf-downloading', 'android-te-screen', 'android-te-form-open');
          window.__androidGtSuppressPreview = false;
          if(window.__androidGtPdfSafetyTimer){ clearTimeout(window.__androidGtPdfSafetyTimer); window.__androidGtPdfSafetyTimer = null; }
          if(window.__androidGtToastTimer){ clearTimeout(window.__androidGtToastTimer); window.__androidGtToastTimer = null; }
          if(window.__androidGtOrigOpenPreview){ window.openPreviewSheetModal = window.__androidGtOrigOpenPreview; window.__androidGtOrigOpenPreview = null; }
          if(window.__androidGtOrigDownloadGst){ window.downloadGstStatementDoc = window.__androidGtOrigDownloadGst; window.__androidGtOrigDownloadGst = null; }
          var gtt = document.getElementById('android-gt-pdf-toast');
          if(gtt && gtt.parentNode){ gtt.parentNode.removeChild(gtt); }
          var mbClean = document.getElementById('modal-backdrop');
          if(mbClean){ mbClean.classList.remove('agt-no-overlay'); }
          var s = document.getElementById('android-single-col-forms');
          if(s && s.parentNode){ s.parentNode.removeChild(s); }
          var b = document.getElementById('android-booking-history-theme');
          if(b && b.parentNode){ b.parentNode.removeChild(b); }
          var ih = document.getElementById('android-invoice-history-theme');
          if(ih && ih.parentNode){ ih.parentNode.removeChild(ih); }
          var gt = document.getElementById('android-gst-tax-theme');
          if(gt && gt.parentNode){ gt.parentNode.removeChild(gt); }
          var te = document.getElementById('android-trips-expenses-theme');
          if(te && te.parentNode){ te.parentNode.removeChild(te); }
          var ted = document.getElementById('android-te-pdf-dock');
          if(ted && ted.parentNode){ ted.parentNode.removeChild(ted); }
          var tep = document.getElementById('android-te-picker-modal');
          if(tep && tep.parentNode){ tep.parentNode.removeChild(tep); }
          var ter = document.getElementById('android-te-root');
          if(ter && ter.parentNode){ ter.parentNode.removeChild(ter); }
          var sf = document.getElementById('android-bh-skyline-footer');
          if(sf && sf.parentNode){ sf.parentNode.removeChild(sf); }
          var ci = document.querySelector('#cloud-sync-connect-pill .android-bh-cloud-icon');
          if(ci && ci.parentNode){ ci.parentNode.removeChild(ci); }
          var car = document.getElementById('module-top-car-icon');
          if(car && car.dataset && typeof car.dataset.androidBhOrig !== 'undefined'){
            car.innerHTML = car.dataset.androidBhOrig;
            delete car.dataset.androidBhOrig;
          }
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
          var b = document.getElementById('android-booking-history-theme');
          if(!b){
            b = document.createElement('style');
            b.id = 'android-booking-history-theme';
            (document.head || document.documentElement).appendChild(b);
          }
          b.textContent = '$escapedBhCss';
          var ih = document.getElementById('android-invoice-history-theme');
          if(!ih){
            ih = document.createElement('style');
            ih.id = 'android-invoice-history-theme';
            (document.head || document.documentElement).appendChild(ih);
          }
          ih.textContent = '$escapedIhCss';
          var gt = document.getElementById('android-gst-tax-theme');
          if(!gt){
            gt = document.createElement('style');
            gt.id = 'android-gst-tax-theme';
            (document.head || document.documentElement).appendChild(gt);
          }
          gt.textContent = '$escapedGtCss';
          var te = document.getElementById('android-trips-expenses-theme');
          if(!te){
            te = document.createElement('style');
            te.id = 'android-trips-expenses-theme';
            (document.head || document.documentElement).appendChild(te);
          }
          te.textContent = '$escapedTeCss';
          $androidBookingHistoryEnhancerJs
          $androidInvoiceHistoryEnhancerJs
          $androidGstTaxEnhancerJs
          $androidTripsExpensesEnhancerJs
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

            val cloudBridge = NativeCloudBridge(ctx, this)
            nativeCloudBridgeRef = cloudBridge
            addJavascriptInterface(cloudBridge, "FleetCrmNativeCloud")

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
                    if(!hasLiveFirebaseUser){
                      try {
                        if(window.FleetCrmNativeCloud && typeof window.FleetCrmNativeCloud.getCurrentUserJson === 'function'){
                          hasLiveFirebaseUser = !!window.FleetCrmNativeCloud.getCurrentUserJson();
                        }
                      } catch(_){}
                    }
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
