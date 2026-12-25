package com.example.ui.components

import android.content.Context
import android.content.Intent
import android.net.Uri
import java.io.BufferedReader
import java.io.ByteArrayOutputStream
import java.io.InputStream
import java.io.InputStreamReader
import java.net.InetAddress
import java.net.ServerSocket
import java.net.Socket
import java.net.URLDecoder
import java.util.Locale
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

/**
 * Lightweight local HTTP server on 127.0.0.1:8888 so the complete Travel CRM website
 * can be opened directly in Google Chrome (http://127.0.0.1:8888/index.html) with
 * full CSS, JS, ES modules, assets, localStorage, print/PDF, and direct ZIP download support.
 */
object LocalCrmWebServer {
  const val PORT = 8888
  const val LOCAL_URL = "http://127.0.0.1:$PORT/index.html"
  const val LOCAL_ZIP_URL = "http://127.0.0.1:$PORT/travel-crm-website.zip"

  private const val ASSET_ROOT = "travel-crm-website"

  @Volatile
  private var serverSocket: ServerSocket? = null
  private val serverScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

  internal fun sanitizeAssetPath(rawRequestPath: String): String? {
    val decoded = runCatching {
      URLDecoder.decode(rawRequestPath.substringBefore("?").substringBefore("#"), "UTF-8")
    }.getOrNull() ?: return null

    if (decoded.contains('\u0000') || decoded.contains('\\')) return null
    val trimmed = decoded.trim().trimStart('/')
    val candidate = if (trimmed.isEmpty()) "index.html" else trimmed
    val segments = candidate.split("/")
    if (segments.any { it.isEmpty() || it == "." || it == ".." }) return null

    val lower = candidate.lowercase(Locale.US)
    if (lower.startsWith("master-admin") || lower.startsWith("assets/aistudio")) return null
    return candidate
  }

  internal fun mimeTypeForAsset(assetPath: String): Pair<String, String?> {
    val ext = assetPath.substringAfterLast('.', "").lowercase(Locale.US)
    return when (ext) {
      "html", "htm" -> "text/html" to "UTF-8"
      "css" -> "text/css" to "UTF-8"
      "js", "mjs" -> "application/javascript" to "UTF-8"
      "json" -> "application/json" to "UTF-8"
      "md", "txt" -> "text/plain" to "UTF-8"
      "svg" -> "image/svg+xml" to "UTF-8"
      "jpg", "jpeg" -> "image/jpeg" to null
      "png" -> "image/png" to null
      "webp" -> "image/webp" to null
      "gif" -> "image/gif" to null
      "ico" -> "image/x-icon" to null
      "woff" -> "font/woff" to null
      "woff2" -> "font/woff2" to null
      "ttf" -> "font/ttf" to null
      else -> "application/octet-stream" to null
    }
  }

  internal fun openWebsiteAsset(context: Context, relativePath: String): InputStream? {
    return runCatching {
      context.assets.open("$ASSET_ROOT/$relativePath")
    }.getOrNull()
  }

  fun ensureStarted(context: Context) {
    if (serverSocket != null && serverSocket?.isClosed == false) return
    val appContext = context.applicationContext
    val readyLatch = java.util.concurrent.CountDownLatch(1)
    serverScope.launch {
      try {
        val socket = ServerSocket(PORT, 50, InetAddress.getByName("127.0.0.1"))
        serverSocket = socket
        readyLatch.countDown()
        while (isActive && !socket.isClosed) {
          val client = runCatching { socket.accept() }.getOrNull() ?: break
          launch { handleClient(appContext, client) }
        }
      } catch (_: Exception) {
        readyLatch.countDown()
      }
    }
    runCatching {
      readyLatch.await(400, java.util.concurrent.TimeUnit.MILLISECONDS)
    }
  }

  private fun writeSimpleResponse(
    output: java.io.OutputStream,
    status: String,
    contentType: String,
    body: ByteArray,
    extraHeaders: String = "",
    headOnly: Boolean = false
  ) {
    val headers = buildString {
      append("HTTP/1.1 $status\r\n")
      append("Content-Type: $contentType\r\n")
      append("Content-Length: ${body.size}\r\n")
      append("Access-Control-Allow-Origin: *\r\n")
      append("Cache-Control: no-store, no-cache, must-revalidate, max-age=0\r\n")
      append("Pragma: no-cache\r\n")
      append("Expires: 0\r\n")
      append(extraHeaders)
      append("Connection: close\r\n\r\n")
    }
    output.write(headers.toByteArray(Charsets.UTF_8))
    if (!headOnly && body.isNotEmpty()) {
      output.write(body)
    }
    output.flush()
  }

  private fun handleClient(context: Context, client: Socket) {
    client.use { sock ->
      runCatching {
        sock.soTimeout = 5000
        val reader = BufferedReader(InputStreamReader(sock.getInputStream()))
        val requestLine = reader.readLine() ?: return
        val parts = requestLine.split(" ")
        val method = if (parts.isNotEmpty()) parts[0].uppercase(Locale.US) else "GET"
        val rawPath = if (parts.size >= 2) parts[1] else "/"
        val cleanPath = rawPath.substringBefore("?").trim()
        val headOnly = method == "HEAD"

        val output = sock.getOutputStream()

        if (method == "OPTIONS") {
          writeSimpleResponse(
            output = output,
            status = "204 No Content",
            contentType = "text/plain; charset=utf-8",
            body = ByteArray(0),
            extraHeaders = "Access-Control-Allow-Methods: GET, HEAD, OPTIONS\r\nAccess-Control-Allow-Headers: *\r\n",
            headOnly = true
          )
          return
        }

        if (cleanPath == "/travel-crm-website.zip") {
          val zipBytes = createWebsiteZipBytes(context)
          writeSimpleResponse(
            output = output,
            status = "200 OK",
            contentType = "application/zip",
            body = zipBytes,
            extraHeaders = "Content-Disposition: attachment; filename=\"travel-crm-website.zip\"\r\n",
            headOnly = headOnly
          )
          return
        }

        val assetPath = sanitizeAssetPath(cleanPath)
        if (assetPath == null) {
          writeSimpleResponse(
            output = output,
            status = "400 Bad Request",
            contentType = "text/plain; charset=utf-8",
            body = "Bad Request".toByteArray(Charsets.UTF_8),
            headOnly = headOnly
          )
          return
        }

        val stream = openWebsiteAsset(context, assetPath)
        if (stream == null) {
          writeSimpleResponse(
            output = output,
            status = "404 Not Found",
            contentType = "text/plain; charset=utf-8",
            body = "Not Found".toByteArray(Charsets.UTF_8),
            headOnly = headOnly
          )
          return
        }

        val bodyBytes = stream.use { it.readBytes() }
        val (mime, charset) = mimeTypeForAsset(assetPath)
        val contentType = if (charset != null) "$mime; charset=${charset.lowercase(Locale.US)}" else mime
        val extra = if (assetPath == "sw.js") "Service-Worker-Allowed: /\r\n" else ""

        writeSimpleResponse(
          output = output,
          status = "200 OK",
          contentType = contentType,
          body = bodyBytes,
          extraHeaders = extra,
          headOnly = headOnly
        )
      }
    }
  }

  private fun createWebsiteZipBytes(context: Context): ByteArray {
    val baos = ByteArrayOutputStream()
    ZipOutputStream(baos).use { zipOut ->
      for ((fileName, _) in WEBSITE_ASSET_FILES) {
        val stream = openWebsiteAsset(context, fileName) ?: continue
        stream.use { inStream ->
          val entry = ZipEntry("$ASSET_ROOT/$fileName")
          zipOut.putNextEntry(entry)
          inStream.copyTo(zipOut)
          zipOut.closeEntry()
        }
      }
    }
    return baos.toByteArray()
  }

  fun openInChrome(context: Context) {
    ensureStarted(context)
    val uri = Uri.parse(LOCAL_URL)
    val chromeIntent = Intent(Intent.ACTION_VIEW, uri).apply {
      setPackage("com.android.chrome")
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }
    try {
      context.startActivity(chromeIntent)
    } catch (_: Exception) {
      // Fallback to any installed browser if com.android.chrome is not the package name
      val browserIntent = Intent(Intent.ACTION_VIEW, uri).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      runCatching { context.startActivity(browserIntent) }
    }
  }
}
