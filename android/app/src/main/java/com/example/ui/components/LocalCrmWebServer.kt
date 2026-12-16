package com.example.ui.components

import android.content.Context
import android.content.Intent
import android.net.Uri
import java.io.BufferedReader
import java.io.ByteArrayOutputStream
import java.io.InputStreamReader
import java.net.InetAddress
import java.net.ServerSocket
import java.net.Socket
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
 * full CSS, JS, localStorage, print/PDF, and direct ZIP download support.
 */
object LocalCrmWebServer {
  const val PORT = 8888
  const val LOCAL_URL = "http://127.0.0.1:$PORT/index.html"
  const val LOCAL_ZIP_URL = "http://127.0.0.1:$PORT/travel-crm-website.zip"

  @Volatile
  private var serverSocket: ServerSocket? = null
  private val serverScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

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

  private fun handleClient(context: Context, client: Socket) {
    client.use { sock ->
      runCatching {
        sock.soTimeout = 5000
        val reader = BufferedReader(InputStreamReader(sock.getInputStream()))
        val requestLine = reader.readLine() ?: return
        val parts = requestLine.split(" ")
        val rawPath = if (parts.size >= 2) parts[1] else "/"
        val cleanPath = rawPath.substringBefore("?").trim()

        val output = sock.getOutputStream()

        if (cleanPath == "/travel-crm-website.zip") {
          val zipBytes = createWebsiteZipBytes(context)
          val headers = buildString {
            append("HTTP/1.1 200 OK\r\n")
            append("Content-Type: application/zip\r\n")
            append("Content-Disposition: attachment; filename=\"travel-crm-website.zip\"\r\n")
            append("Content-Length: ${zipBytes.size}\r\n")
            append("Cache-Control: no-cache\r\n")
            append("Connection: close\r\n\r\n")
          }
          output.write(headers.toByteArray(Charsets.UTF_8))
          output.write(zipBytes)
          output.flush()
          return
        }

        val (assetName, contentType) = when (cleanPath) {
          "/", "/index.html" -> "index.html" to "text/html; charset=utf-8"
          "/styles.css" -> "styles.css" to "text/css; charset=utf-8"
          "/app.js" -> "app.js" to "application/javascript; charset=utf-8"
          "/README.md" -> "README.md" to "text/plain; charset=utf-8"
          else -> "index.html" to "text/html; charset=utf-8"
        }

        val bodyBytes = context.assets.open("travel-crm-website/$assetName").use { it.readBytes() }
        val headers = buildString {
          append("HTTP/1.1 200 OK\r\n")
          append("Content-Type: $contentType\r\n")
          append("Content-Length: ${bodyBytes.size}\r\n")
          append("Access-Control-Allow-Origin: *\r\n")
          append("Cache-Control: no-cache\r\n")
          append("Connection: close\r\n\r\n")
        }
        output.write(headers.toByteArray(Charsets.UTF_8))
        output.write(bodyBytes)
        output.flush()
      }
    }
  }

  private fun createWebsiteZipBytes(context: Context): ByteArray {
    val baos = ByteArrayOutputStream()
    ZipOutputStream(baos).use { zipOut ->
      for ((fileName, _) in WEBSITE_ASSET_FILES) {
        val entry = ZipEntry("travel-crm-website/$fileName")
        zipOut.putNextEntry(entry)
        context.assets.open("travel-crm-website/$fileName").use { inStream ->
          inStream.copyTo(zipOut)
        }
        zipOut.closeEntry()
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
