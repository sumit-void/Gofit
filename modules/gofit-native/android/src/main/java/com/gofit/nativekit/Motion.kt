package com.gofit.nativekit

import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.SystemClock

/**
 * Footsteps during a run, from the phone's step counter. That chip keeps counting while the processor
 * sleeps, which reading the accelerometer or gyroscope ourselves would not, and it costs almost no battery.
 */
object Motion : SensorEventListener {
  private const val KEEP_MS = 5 * 60_000L

  private class Mark(val at: Long, val total: Double)

  private val marks = ArrayDeque<Mark>()
  private var manager: SensorManager? = null

  @Synchronized
  fun start(context: Context): Boolean {
    if (manager != null) return true
    val sensors = context.applicationContext.getSystemService(Context.SENSOR_SERVICE) as? SensorManager ?: return false
    val counter = sensors.getDefaultSensor(Sensor.TYPE_STEP_COUNTER) ?: return false
    marks.clear()
    // Refused by the system when the physical activity permission is missing.
    val listening = runCatching { sensors.registerListener(this, counter, SensorManager.SENSOR_DELAY_NORMAL) }.getOrDefault(false)
    if (listening) manager = sensors
    return listening
  }

  @Synchronized
  fun stop() {
    manager?.unregisterListener(this)
    manager = null
    marks.clear()
  }

  /** Total steps at a moment, filling in between two readings. -1 until the sensor has counted one, so a broken sensor is never read as "not walking". */
  @Synchronized
  fun stepsAt(ms: Long): Double {
    if (marks.size < 2) return -1.0
    val last = marks.last()
    if (ms >= last.at) return last.total
    val after = marks.indexOfFirst { it.at > ms }
    if (after == 0) return marks.first().total
    val a = marks[after - 1]
    val b = marks[after]
    return a.total + (b.total - a.total) * (ms - a.at) / (b.at - a.at)
  }

  override fun onSensorChanged(event: SensorEvent) {
    val age = (SystemClock.elapsedRealtimeNanos() - event.timestamp) / 1_000_000
    add(System.currentTimeMillis() - age.coerceIn(0, KEEP_MS), event.values[0].toDouble())
  }

  @Synchronized
  internal fun add(at: Long, total: Double) {
    val last = marks.lastOrNull()
    if (last != null && (at <= last.at || total < last.total)) return
    marks.addLast(Mark(at, total))
    while (marks.size > 2 && marks[1].at < at - KEEP_MS) marks.removeFirst()
  }

  override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit
}
