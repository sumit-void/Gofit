package com.gofit.nativekit

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import androidx.core.app.NotificationCompat
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record

class LiveAction : Record {
  @Field val id: String = ""
  @Field val label: String = ""
}

class LiveState : Record {
  @Field val kind: String = "run"
  @Field val title: String = ""
  @Field val text: String = ""
  /** A few characters for the status-bar chip or Samsung's Now Bar. */
  @Field val chip: String = ""
  /** 0..100, or -1 for no bar. */
  @Field val progress: Int = -1
  /** Clock base in epoch ms: counts up from here, or down to here with [countDown]. 0 hides the clock. */
  @Field val clockAt: Double = 0.0
  @Field val countDown: Boolean = false
  @Field val color: String = "#22C55E"
  @Field val actions: List<LiveAction> = emptyList()
}

object LiveNotification {
  const val GYM_ID = 7301
  private const val CHANNEL = "gofit-live"
  private const val LOCATION_CHANNEL = "gofit-run-tracking"

  fun manager(context: Context) = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

  private fun ensureChannel(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val channel = NotificationChannel(CHANNEL, "Live run and workout", NotificationManager.IMPORTANCE_DEFAULT).apply {
      description = "Shows your run or workout while GoFit is in the background"
      setSound(null, null)
      enableVibration(false)
      lockscreenVisibility = Notification.VISIBILITY_PUBLIC
    }
    manager(context).createNotificationChannel(channel)
  }

  /** Android 16.0 only promotes colorized notifications; from 16 QPR1 on, a colorized one is refused. */
  private fun needsColorizedPromotion() =
    Build.VERSION.SDK_INT == 36 && Build.VERSION.SDK_INT_FULL < Build.VERSION_CODES_FULL.BAKLAVA_1

  fun build(context: Context, s: LiveState): Notification {
    ensureChannel(context)
    val open = context.packageManager.getLaunchIntentForPackage(context.packageName)
      ?.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP)
    val flags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    val color = Color.parseColor(s.color)

    val builder = NotificationCompat.Builder(context, CHANNEL)
      .setSmallIcon(if (s.kind == "gym") R.drawable.gofit_live_gym else R.drawable.gofit_live_run)
      .setContentTitle(s.title)
      .setContentText(s.text)
      .setColor(color)
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setCategory(NotificationCompat.CATEGORY_WORKOUT)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
      .setRequestPromotedOngoing(true)
      .setColorized(needsColorizedPromotion())
    if (open != null) builder.setContentIntent(PendingIntent.getActivity(context, 0, open, flags))
    if (s.chip.isNotEmpty()) builder.setShortCriticalText(s.chip)
    if (s.clockAt > 0) {
      builder.setWhen(s.clockAt.toLong()).setShowWhen(true).setUsesChronometer(true).setChronometerCountDown(s.countDown)
    } else {
      builder.setShowWhen(false)
    }
    if (s.progress >= 0) {
      builder.setStyle(
        NotificationCompat.ProgressStyle()
          .addProgressSegment(NotificationCompat.ProgressStyle.Segment(100).setColor(color))
          .setProgress(s.progress.coerceIn(0, 100))
      )
      if (Build.VERSION.SDK_INT < 36) builder.setProgress(100, s.progress.coerceIn(0, 100), false)
    }
    s.actions.forEachIndexed { i, action ->
      val intent = Intent(context, LiveActionReceiver::class.java).setAction("com.gofit.live.${action.id}").putExtra("id", action.id)
      builder.addAction(0, action.label, PendingIntent.getBroadcast(context, 100 + i, intent, flags))
    }
    builder.addExtras(samsungExtras(s, color))
    return builder.build()
  }

  /** What Samsung's own live notifications read. Other phones ignore it, as does One UI for apps it hasn't allowed. */
  private fun samsungExtras(s: LiveState, color: Int) = Bundle().apply {
    val k = "android.ongoingActivityNoti"
    putInt("$k.style", 1)
    putString("$k.primaryInfo", s.title)
    putString("$k.secondaryInfo", s.text)
    putInt("$k.chipBgColor", color)
    putString("$k.chipExpandedText", s.chip)
    putString("$k.nowbarPrimaryInfo", s.title)
    putString("$k.nowbarSecondaryInfo", s.text)
    if (s.progress >= 0) {
      putInt("$k.progress", s.progress.coerceIn(0, 100))
      putInt("$k.progressMax", 100)
    }
    if (s.actions.isNotEmpty()) {
      putInt("$k.actionType", 1)
      putInt("$k.actionPrimarySet", 0)
    }
  }

  /** The run's foreground service already owns a notification; updating that one avoids showing two. */
  fun showRun(context: Context, s: LiveState): Boolean {
    val active = manager(context).activeNotifications.firstOrNull {
      it.id != GYM_ID && it.packageName == context.packageName &&
        (it.notification.extras.getBoolean("gofitRun") ||
          (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && it.notification.channelId?.contains(LOCATION_CHANNEL) == true))
    } ?: return false
    val notification = build(context, s)
    notification.extras.putBoolean("gofitRun", true)
    manager(context).notify(active.tag, active.id, notification)
    return true
  }
}

class LiveActionReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val id = intent.getStringExtra("id") ?: return
    if (GoFitNativeModule.emitAction(id)) return
    // The app was killed, so nothing is listening: open it instead of ignoring the tap.
    WorkoutService.stop(context)
  }
}
