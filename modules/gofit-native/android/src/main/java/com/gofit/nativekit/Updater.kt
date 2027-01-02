package com.gofit.nativekit

import android.content.Context
import android.content.Intent
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest

object Updater {
  private fun folder(context: Context) = File(context.cacheDir, "updates").apply { mkdirs() }

  private const val MAX_BYTES = 300L * 1024 * 1024

  fun isTrusted(url: String): Boolean {
    val u = runCatching { java.net.URI(url) }.getOrNull() ?: return false
    return u.scheme == "https" && u.host == "github.com" && u.userInfo == null && (u.port == -1 || u.port == 443)
  }

  /** Downloads over HTTPS and checks the SHA-256 published with the release before anything is installed. */
  fun download(context: Context, url: String, sha256: String, onProgress: (Double) -> Unit): File {
    require(isTrusted(url)) { "Updates only come from GitHub" }
    folder(context).listFiles()?.forEach { it.delete() }
    val file = File(folder(context), "gofit-update.apk")
    val digest = MessageDigest.getInstance("SHA-256")
    val connection = (URL(url).openConnection() as HttpURLConnection).apply {
      connectTimeout = 15000
      readTimeout = 30000
      instanceFollowRedirects = true
    }
    try {
      check(connection.responseCode == 200) { "Server answered ${connection.responseCode}" }
      val total = if (android.os.Build.VERSION.SDK_INT >= 24) connection.contentLengthLong else -1L
      var done = 0L
      var lastReport = 0L
      connection.inputStream.use { input ->
        file.outputStream().use { output ->
          val buffer = ByteArray(64 * 1024)
          while (true) {
            val n = input.read(buffer)
            if (n < 0) break
            output.write(buffer, 0, n)
            digest.update(buffer, 0, n)
            done += n
            check(done <= MAX_BYTES) { "The download is too large" }
            if (total > 0 && done - lastReport > 256 * 1024) {
              lastReport = done
              onProgress(done.toDouble() / total)
            }
          }
        }
      }
    } finally {
      connection.disconnect()
    }
    val actual = digest.digest().joinToString("") { "%02x".format(it) }
    if (!actual.equals(sha256, ignoreCase = true)) {
      file.delete()
      error("The download didn't match the published file")
    }
    return file
  }

  /** Android shows its own confirmation, and refuses any file not signed with this app's key. */
  fun install(context: Context, file: File) {
    val uri = androidx.core.content.FileProvider.getUriForFile(context, "${context.packageName}.gofit.updates", file)
    context.startActivity(
      Intent(Intent.ACTION_VIEW)
        .setDataAndType(uri, "application/vnd.android.package-archive")
        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
    )
  }
}
