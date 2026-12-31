package com.gofit.nativekit

import android.app.Application
import android.app.Notification
import android.content.Context
import android.os.Looper
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.widget.Chronometer
import android.widget.TextView
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.shadow.api.Shadow
import org.robolectric.shadows.ShadowSettings
import org.robolectric.shadows.ShadowWindowManagerImpl

@RunWith(RobolectricTestRunner::class)
@Config(application = Application::class, sdk = [30, 36, 37])
class LiveTest {
  private val context: Context get() = RuntimeEnvironment.getApplication()

  private fun state(kind: String, title: String, chip: String, vararg actions: String) = LiveState().apply {
    set("kind", kind); set("title", title); set("text", "Next: Bench Press, set 2"); set("chip", chip)
    set("progress", 40); set("clockAt", System.currentTimeMillis() - 65000.0); set("actions", actions.map { id -> LiveAction().also { a -> a.set("id", id); a.set("label", id) } })
  }

  /** Records only expose read-only fields to Kotlin; Expo fills them by reflection, so the test does too. */
  private fun Any.set(name: String, value: Any) = javaClass.getDeclaredField(name).run { isAccessible = true; set(this@set, value) }

  private fun idle() = shadowOf(Looper.getMainLooper()).idle()
  private fun windows(): List<View> {
    val wm = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager
    return Shadow.extract<ShadowWindowManagerImpl>(wm).views
  }
  private fun texts(v: View): List<String> = when (v) {
    is Chronometer -> emptyList()
    is TextView -> listOf(v.text.toString())
    is ViewGroup -> (0 until v.childCount).flatMap { texts(v.getChildAt(it)) }
    else -> emptyList()
  }
  private fun tap(v: View) {
    val at = android.os.SystemClock.uptimeMillis()
    v.dispatchTouchEvent(MotionEvent.obtain(at, at, MotionEvent.ACTION_DOWN, 5f, 5f, 0))
    v.dispatchTouchEvent(MotionEvent.obtain(at, at + 30, MotionEvent.ACTION_UP, 5f, 5f, 0))
    idle()
  }

  @Before fun reset() {
    ShadowSettings.setCanDrawOverlays(true)
    Island.update(context, null); Island.setBackground(context, false); Island.setEnabled(context, true); idle()
  }

  @Test fun `island appears only in the background`() {
    Island.update(context, state("run", "2.41 km", "2.4 km", "pause")); idle()
    assertTrue(windows().isEmpty())
    Island.setBackground(context, true); idle()
    assertEquals(listOf("2.4 km"), texts(windows().single()))
    Island.setBackground(context, false); idle()
    assertTrue(windows().isEmpty())
  }

  @Test fun `tapping opens the buttons and tapping again closes them`() {
    Island.update(context, state("gym", "Push Day", "1/12", "setDone")); Island.setBackground(context, true); idle()
    tap(windows().single())
    assertEquals(listOf("Push Day", "Next: Bench Press, set 2", "setDone", "Open GoFit"), texts(windows().single()))
    tap(windows().single())
    assertEquals(listOf("1/12"), texts(windows().single()))
  }

  @Test fun `island updates in place and goes away when the session ends`() {
    Island.update(context, state("run", "1.00 km", "1.0 km")); Island.setBackground(context, true); idle()
    Island.update(context, state("run", "1.10 km", "1.1 km")); idle()
    assertEquals(listOf("1.1 km"), texts(windows().single()))
    Island.clear(context, "gym"); idle()
    assertEquals(1, windows().size)
    Island.clear(context, "run"); idle()
    assertTrue(windows().isEmpty())
  }

  @Test fun `no permission or switched off means no island and no crash`() {
    ShadowSettings.setCanDrawOverlays(false)
    Island.update(context, state("run", "1 km", "1 km")); Island.setBackground(context, true); idle()
    assertTrue(windows().isEmpty())
    ShadowSettings.setCanDrawOverlays(true); Island.setEnabled(context, false); idle()
    assertTrue(windows().isEmpty())
  }

  @Test fun `notification carries what the system and Samsung read`() {
    val n = LiveNotification.build(context, state("gym", "Push Day", "1/12", "setDone"))
    assertEquals("Push Day", n.extras.getString(Notification.EXTRA_TITLE))
    assertEquals(1, n.extras.getInt("android.ongoingActivityNoti.style"))
    assertEquals("1/12", n.extras.getString("android.ongoingActivityNoti.chipExpandedText"))
    assertTrue(n.flags and Notification.FLAG_ONGOING_EVENT != 0)
    assertNull(n.group)
    assertNotNull(n.actions.single())
  }

  /** Android's own check for a Live Update, the thing that feeds the status-bar chip and Now Bar. */
  @Test @Config(sdk = [36, 37]) fun `android accepts it as a live update`() {
    val gym = LiveNotification.build(context, state("gym", "Push Day", "1/12", "setDone"))
    val run = LiveNotification.build(context, state("run", "2.41 km", "2.4 km", "pause"))
    assertTrue(gym.hasPromotableCharacteristics())
    assertTrue(run.hasPromotableCharacteristics())
    assertEquals("2.4 km", run.shortCriticalText)
    // The two releases want opposite things, so a fixed answer would break one of them.
    assertEquals(android.os.Build.VERSION.SDK_INT == 36, run.extras.getBoolean(Notification.EXTRA_COLORIZED))
    assertFalse(Notification.Builder(context, "x").setContentTitle("plain").build().hasPromotableCharacteristics())
  }
}
