package com.gofit.nativekit

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.speech.RecognizerIntent
import com.google.android.gms.auth.api.identity.AuthorizationRequest
import com.google.android.gms.auth.api.identity.AuthorizationResult
import com.google.android.gms.auth.api.identity.ClearTokenRequest
import com.google.android.gms.auth.api.identity.Identity
import com.google.android.gms.common.api.ApiException
import com.google.android.gms.common.api.Scope
import com.google.android.gms.tasks.Tasks
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.lang.ref.WeakReference
import java.util.concurrent.TimeUnit

private const val DRIVE_REQUEST = 7311
private const val SPEECH_REQUEST = 7312
private const val DRIVE_APP_FOLDER = "https://www.googleapis.com/auth/drive.appdata"

class GoFitNativeModule : Module() {
  private val context get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()
  private var pendingToken: Promise? = null
  private var pendingSpeech: Promise? = null

  override fun definition() = ModuleDefinition {
    Name("GoFitNative")
    Events("onLiveAction", "onUpdateProgress")

    OnCreate { instance = WeakReference(this@GoFitNativeModule) }
    OnDestroy { if (instance?.get() === this@GoFitNativeModule) instance = null }

    Function("showRun") { state: LiveState ->
      Island.update(context, state)
      LiveNotification.showRun(context, state)
    }
    Function("hideRun") { Island.clear(context, "run") }
    Function("showGym") { state: LiveState, restEndsAt: Double, buzz: Boolean ->
      Island.update(context, state)
      WorkoutService.show(context, state, restEndsAt, buzz)
    }
    Function("hideGym") {
      Island.clear(context, "gym")
      WorkoutService.stop(context)
    }

    Function("startMotion") { Motion.start(context) }
    Function("stopMotion") { Motion.stop() }
    Function("stepsAt") { ms: Double -> Motion.stepsAt(ms.toLong()) }

    Function("setIsland") { on: Boolean -> Island.setEnabled(context, on) }
    Function("canFloat") { Island.allowed(context) }
    Function("openFloatSettings") {
      context.startActivity(
        Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:${context.packageName}")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      )
    }
    OnActivityEntersBackground { Island.setBackground(context, true) }
    OnActivityEntersForeground { Island.setBackground(context, false) }

    Function("phoneInfo") {
      mapOf("maker" to Build.MANUFACTURER, "sdk" to Build.VERSION.SDK_INT, "oneUi" to oneUiVersion())
    }
    Function("openDeveloperSettings") {
      val developer = Settings.Global.getInt(context.contentResolver, Settings.Global.DEVELOPMENT_SETTINGS_ENABLED, 0) == 1
      val screen = if (developer) Settings.ACTION_APPLICATION_DEVELOPMENT_SETTINGS else Settings.ACTION_DEVICE_INFO_SETTINGS
      context.startActivity(Intent(screen).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      developer
    }

    /** null when this Android version has no island or status-bar chip. */
    Function("canShowIsland") {
      if (Build.VERSION.SDK_INT >= 36) LiveNotification.manager(context).canPostPromotedNotifications() else null
    }
    Function("openIslandSettings") {
      val intent = if (Build.VERSION.SDK_INT >= 36) Intent(Settings.ACTION_APP_NOTIFICATION_PROMOTION_SETTINGS)
      else Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
      intent.putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      context.startActivity(intent)
    }

    Function("stepsAvailable") { Steps.available(context) }
    AsyncFunction("subscribeSteps") { Steps.subscribe(context) }
    AsyncFunction("unsubscribeSteps") { Steps.unsubscribe(context) }
    AsyncFunction("readSteps") { startMs: Double, endMs: Double -> Steps.read(context, startMs.toLong(), endMs.toLong()) }

    Function("canInstallUpdates") {
      Build.VERSION.SDK_INT < Build.VERSION_CODES.O || context.packageManager.canRequestPackageInstalls()
    }
    Function("openInstallSettings") {
      context.startActivity(
        Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:${context.packageName}"))
          .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      )
    }
    AsyncFunction("downloadUpdate") { url: String, sha256: String ->
      Updater.download(context, url, sha256) { sendEvent("onUpdateProgress", mapOf("progress" to it)) }.absolutePath
    }
    Function("installUpdate") { path: String -> Updater.install(context, java.io.File(path)) }

    /** Access token for the app's private Drive folder. Resolves null if it needs the user and [interactive] is false. */
    AsyncFunction("driveToken") { interactive: Boolean, promise: Promise ->
      val request = AuthorizationRequest.builder().setRequestedScopes(listOf(Scope(DRIVE_APP_FOLDER))).build()
      Identity.getAuthorizationClient(context).authorize(request)
        .addOnSuccessListener { result: AuthorizationResult ->
          val resolution = result.pendingIntent
          when {
            !result.hasResolution() || resolution == null -> promise.resolve(result.accessToken)
            !interactive -> promise.resolve(null)
            else -> {
              val activity = appContext.currentActivity
              if (activity == null) {
                promise.resolve(null)
              } else {
                pendingToken?.resolve(null)
                pendingToken = promise
                activity.startIntentSenderForResult(resolution.intentSender, DRIVE_REQUEST, null, 0, 0, 0)
              }
            }
          }
        }
        .addOnFailureListener { promise.reject(googleError(it)) }
    }
    AsyncFunction("clearDriveToken") { token: String ->
      Tasks.await(
        Identity.getAuthorizationClient(context).clearToken(ClearTokenRequest.builder().setToken(token).build()),
        10, TimeUnit.SECONDS,
      )
      Unit
    }

    // The phone's own speech window does the listening, so GoFit never needs the microphone permission.
    AsyncFunction("listen") { prompt: String, language: String, promise: Promise ->
      val activity = appContext.currentActivity
      if (activity == null) {
        promise.resolve(null)
        return@AsyncFunction
      }
      pendingSpeech?.resolve(null)
      pendingSpeech = promise
      val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
        .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
        .putExtra(RecognizerIntent.EXTRA_LANGUAGE, language)
        .putExtra(RecognizerIntent.EXTRA_PROMPT, prompt)
        .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
      try {
        activity.startActivityForResult(intent, SPEECH_REQUEST)
      } catch (e: ActivityNotFoundException) {
        pendingSpeech = null
        promise.reject(CodedException("ERR_NO_SPEECH", "No speech app on this phone", e))
      }
    }.runOnQueue(Queues.MAIN)

    OnActivityResult { _, result ->
      if (result.requestCode == SPEECH_REQUEST) {
        val heard = result.data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull()
        pendingSpeech?.resolve(if (result.resultCode == Activity.RESULT_OK) heard else null)
        pendingSpeech = null
        return@OnActivityResult
      }
      if (result.requestCode != DRIVE_REQUEST) return@OnActivityResult
      val promise = pendingToken ?: return@OnActivityResult
      pendingToken = null
      if (result.resultCode == Activity.RESULT_CANCELED && result.data == null) {
        promise.resolve(null)
        return@OnActivityResult
      }
      try {
        promise.resolve(Identity.getAuthorizationClient(context).getAuthorizationResultFromIntent(result.data).accessToken)
      } catch (e: ApiException) {
        if (e.statusCode == 16 || e.statusCode == 12501) promise.resolve(null) else promise.reject(googleError(e))
      }
    }
  }

  /** Samsung exposes this as 80500 for One UI 8.5; 0 on other phones. */
  private fun oneUiVersion(): Double = try {
    val platform = Build.VERSION::class.java.getDeclaredField("SEM_PLATFORM_INT").getInt(null) - 90000
    if (platform < 0) 0.0 else platform / 10000 + (platform % 10000) / 100 / 10.0
  } catch (e: ReflectiveOperationException) {
    0.0
  }

  private fun googleError(e: Exception): CodedException {
    val status = (e as? ApiException)?.statusCode
    // 10 means this app's package and signing key aren't registered in a Google Cloud project yet.
    return CodedException(if (status == 10) "ERR_NOT_CONFIGURED" else "ERR_GOOGLE", e.message ?: "Google sign-in failed", e)
  }

  companion object {
    private var instance: WeakReference<GoFitNativeModule>? = null

    fun emitAction(id: String): Boolean {
      val module = instance?.get() ?: return false
      module.sendEvent("onLiveAction", mapOf("id" to id))
      return true
    }
  }
}
