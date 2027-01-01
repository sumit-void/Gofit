package com.gofit.nativekit

import android.app.Application
import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorManager
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.shadows.SensorEventBuilder
import org.robolectric.shadows.ShadowSensor

@RunWith(RobolectricTestRunner::class)
@Config(application = Application::class, sdk = [30, 36, 37])
class MotionTest {
  private val context: Context get() = RuntimeEnvironment.getApplication()
  private val sensors get() = shadowOf(context.getSystemService(Context.SENSOR_SERVICE) as SensorManager)

  @After fun tearDown() = Motion.stop()

  @Test fun `a phone without a step sensor says so instead of zero`() {
    assertFalse(Motion.start(context))
    assertEquals(-1.0, Motion.stepsAt(System.currentTimeMillis()), 0.0)
  }

  @Test fun `listens to the step counter and lets go of it`() {
    val counter = ShadowSensor.newInstance(Sensor.TYPE_STEP_COUNTER)
    sensors.addSensor(counter)
    assertTrue(Motion.start(context))
    assertTrue(sensors.hasListener(Motion, counter))
    sensors.sendSensorEventToListeners(SensorEventBuilder.newBuilder().setSensor(counter).setValues(floatArrayOf(5000f)).setTimestamp(0).build())
    assertEquals("one reading proves nothing yet", -1.0, Motion.stepsAt(System.currentTimeMillis()), 0.0)
    Motion.stop()
    assertFalse(sensors.hasListener(Motion, counter))
  }

  @Test fun `fills in between readings and holds the last total`() {
    Motion.add(10_000, 100.0); Motion.add(20_000, 120.0); Motion.add(15_000, 999.0); Motion.add(30_000, 90.0)
    assertEquals(listOf(100.0, 110.0, 120.0, 120.0), listOf(5_000L, 15_000L, 20_000L, 60_000L).map { Motion.stepsAt(it) })
  }
}
