package com.gofit.nativekit

import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.VibrationEffect
import android.os.Vibrator
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat

/** Keeps a gym session alive in the background so the rest timer still buzzes with the screen off. */
class WorkoutService : Service() {
  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val state = current
    if (state == null) {
      stopSelf()
      return START_NOT_STICKY
    }
    val notification = LiveNotification.build(this, state)
    try {
      val type = if (Build.VERSION.SDK_INT >= 34) ServiceInfo.FOREGROUND_SERVICE_TYPE_HEALTH else 0
      ServiceCompat.startForeground(this, LiveNotification.GYM_ID, notification, type)
      running = true
    } catch (e: Exception) {
      // Android 14+ refuses this service type until the activity permission is granted.
      stopSelf()
      LiveNotification.manager(this).notify(LiveNotification.GYM_ID, notification)
    }
    return START_NOT_STICKY
  }

  override fun onDestroy() {
    running = false
    super.onDestroy()
  }

  override fun onTaskRemoved(rootIntent: Intent?) {
    stop(this)
  }

  companion object {
    private val handler = Handler(Looper.getMainLooper())
    private var restDone: Runnable? = null
    private var running = false
    private var current: LiveState? = null

    fun show(context: Context, state: LiveState, restEndsAt: Double, buzz: Boolean) {
      val app = context.applicationContext
      current = state
      scheduleRest(app, restEndsAt, buzz)
      val notification = LiveNotification.build(app, state)
      if (running) {
        LiveNotification.manager(app).notify(LiveNotification.GYM_ID, notification)
        return
      }
      try {
        ContextCompat.startForegroundService(app, Intent(app, WorkoutService::class.java))
      } catch (e: Exception) {
        LiveNotification.manager(app).notify(LiveNotification.GYM_ID, notification)
      }
    }

    private fun scheduleRest(context: Context, endsAt: Double, buzz: Boolean) {
      restDone?.let(handler::removeCallbacks)
      restDone = null
      val delay = endsAt.toLong() - System.currentTimeMillis()
      if (endsAt <= 0 || delay <= 0) return
      restDone = Runnable {
        if (buzz) vibrate(context, longArrayOf(0, 300, 150, 300, 150, 300))
        GoFitNativeModule.emitAction("restDone")
      }.also { handler.postDelayed(it, delay) }
    }

    fun vibrate(context: Context, pattern: LongArray) {
      @Suppress("DEPRECATION")
      val vibrator = context.getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) vibrator.vibrate(VibrationEffect.createWaveform(pattern, -1))
      else @Suppress("DEPRECATION") vibrator.vibrate(pattern, -1)
    }

    fun stop(context: Context) {
      val app = context.applicationContext
      restDone?.let(handler::removeCallbacks)
      restDone = null
      current = null
      app.stopService(Intent(app, WorkoutService::class.java))
      LiveNotification.manager(app).cancel(LiveNotification.GYM_ID)
    }
  }
}
