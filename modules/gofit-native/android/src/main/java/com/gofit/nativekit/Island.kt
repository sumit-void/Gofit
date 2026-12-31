package com.gofit.nativekit

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.provider.Settings
import android.text.TextUtils
import android.view.Gravity
import android.view.HapticFeedbackConstants
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.view.WindowManager
import android.view.animation.OvershootInterpolator
import android.widget.Chronometer
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import kotlin.math.abs

/** GoFit's own island: a floating pill under the camera, for phones that keep other apps out of theirs. */
@SuppressLint("StaticFieldLeak")
object Island {
  private val main = Handler(Looper.getMainLooper())
  private var enabled = false
  private var inBackground = false
  private var state: LiveState? = null
  private var view: LinearLayout? = null
  private var params: WindowManager.LayoutParams? = null
  private var expanded = false

  fun allowed(context: Context) = Settings.canDrawOverlays(context)

  fun setEnabled(context: Context, value: Boolean) = main.post { enabled = value; refresh(context.applicationContext) }
  fun setBackground(context: Context, value: Boolean) = main.post {
    inBackground = value
    if (!value) expanded = false
    refresh(context.applicationContext)
  }

  fun update(context: Context, next: LiveState?) = main.post {
    // A finished gym session must not remove the pill of a run that is still going.
    state = next
    refresh(context.applicationContext)
  }

  fun clear(context: Context, kind: String) = main.post {
    if (state?.kind == kind) { state = null; refresh(context.applicationContext) }
  }

  private fun refresh(context: Context) {
    val s = state
    if (!enabled || !inBackground || s == null || !allowed(context)) { remove(context); return }
    val root = view ?: attach(context) ?: return
    render(context, root, s)
  }

  private fun windows(context: Context) = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager
  private fun dp(context: Context, v: Int) = (v * context.resources.displayMetrics.density).toInt()

  private fun statusBar(context: Context): Int {
    val id = context.resources.getIdentifier("status_bar_height", "dimen", "android")
    return if (id > 0) context.resources.getDimensionPixelSize(id) else dp(context, 28)
  }

  private fun attach(context: Context): LinearLayout? {
    val root = LinearLayout(context).apply {
      orientation = LinearLayout.VERTICAL
      elevation = dp(context, 8).toFloat()
    }
    val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
    else @Suppress("DEPRECATION") WindowManager.LayoutParams.TYPE_PHONE
    val lp = WindowManager.LayoutParams(
      WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.WRAP_CONTENT, type,
      WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or
        WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
      PixelFormat.TRANSLUCENT,
    ).apply {
      gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL
      // The status bar takes every touch inside it, so the pill sits just below.
      y = prefs(context).getInt("y", statusBar(context) + dp(context, 2))
      title = "GoFit island"
    }
    root.setOnTouchListener(DragOrTap(context, lp))
    return try {
      windows(context).addView(root, lp)
      root.scaleX = 0.4f; root.scaleY = 0.4f; root.alpha = 0f
      root.animate().scaleX(1f).scaleY(1f).alpha(1f).setDuration(380).setInterpolator(OvershootInterpolator(1.4f)).start()
      view = root
      params = lp
      root
    } catch (e: RuntimeException) {
      null
    }
  }

  private fun prefs(context: Context) = context.getSharedPreferences("gofit_island", Context.MODE_PRIVATE)

  private fun remove(context: Context) {
    val old = view ?: return
    view = null
    params = null
    try { windows(context).removeView(old) } catch (e: IllegalArgumentException) { /* already gone */ }
  }

  private fun render(context: Context, root: LinearLayout, s: LiveState) {
    val color = Color.parseColor(s.color)
    root.removeAllViews()
    root.background = GradientDrawable().apply {
      setColor(Color.BLACK)
      cornerRadius = dp(context, if (expanded) 28 else 20).toFloat()
      setStroke(dp(context, 1), Color.argb(90, Color.red(color), Color.green(color), Color.blue(color)))
    }
    val h = dp(context, if (expanded) 18 else 12)
    val v = dp(context, if (expanded) 14 else 7)
    root.setPadding(h, v, h, v)
    root.minimumWidth = dp(context, if (expanded) 300 else 0)
    root.contentDescription = "${s.title}. ${s.text}"

    val row = LinearLayout(context).apply { gravity = Gravity.CENTER_VERTICAL }
    row.addView(ImageView(context).apply {
      setImageResource(if (s.kind == "gym") R.drawable.gofit_live_gym else R.drawable.gofit_live_run)
      setColorFilter(color)
    }, LinearLayout.LayoutParams(dp(context, 18), dp(context, 18)))
    row.addView(label(context, if (expanded) s.title else s.chip, if (expanded) 17f else 14f, Color.WHITE, true),
      LinearLayout.LayoutParams(if (expanded) 0 else LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT, if (expanded) 1f else 0f)
        .apply { marginStart = dp(context, 8) })
    if (s.clockAt > 0) {
      row.addView(Chronometer(context).apply {
        base = SystemClock.elapsedRealtime() + (s.clockAt.toLong() - System.currentTimeMillis())
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) isCountDown = s.countDown
        setTextColor(color)
        textSize = if (expanded) 17f else 14f
        typeface = Typeface.create("sans-serif-medium", Typeface.BOLD)
        start()
      }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { marginStart = dp(context, 10) })
    }
    root.addView(row, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT))

    if (!expanded) return
    root.addView(label(context, s.text, 14f, Color.rgb(200, 200, 208), false).apply { maxWidth = dp(context, 280); maxLines = 2 }, margins(context, 6))
    val buttons = LinearLayout(context)
    (s.actions.map { it.id to it.label } + ("open" to "Open GoFit")).forEachIndexed { i, (id, text) ->
      buttons.addView(label(context, text, 14f, if (i == 0 && id != "open") Color.BLACK else Color.WHITE, true).apply {
        gravity = Gravity.CENTER
        minHeight = dp(context, 44)
        background = GradientDrawable().apply {
          cornerRadius = dp(context, 22).toFloat()
          setColor(if (i == 0 && id != "open") color else Color.rgb(45, 45, 50))
        }
        isClickable = true
        setOnClickListener {
          it.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY)
          if (id == "open") open(context) else GoFitNativeModule.emitAction(id)
        }
      }, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f).apply { if (i > 0) marginStart = dp(context, 8) })
    }
    root.addView(buttons, margins(context, 12))
  }

  private fun margins(context: Context, top: Int) =
    LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { topMargin = dp(context, top) }

  private fun label(context: Context, value: String, size: Float, color: Int, bold: Boolean) = TextView(context).apply {
    text = value
    textSize = size
    setTextColor(color)
    maxLines = 1
    ellipsize = TextUtils.TruncateAt.END
    if (bold) typeface = Typeface.create("sans-serif-medium", Typeface.BOLD)
  }

  private fun open(context: Context) {
    context.packageManager.getLaunchIntentForPackage(context.packageName)
      ?.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK or android.content.Intent.FLAG_ACTIVITY_SINGLE_TOP)
      ?.let(context::startActivity)
  }

  /** Tap to grow or shrink, drag up or down to move it off something important. */
  private class DragOrTap(private val context: Context, private val lp: WindowManager.LayoutParams) : View.OnTouchListener {
    private var startY = 0
    private var downY = 0f
    private var dragging = false

    @SuppressLint("ClickableViewAccessibility")
    override fun onTouch(v: View, e: MotionEvent): Boolean {
      when (e.actionMasked) {
        MotionEvent.ACTION_DOWN -> { startY = lp.y; downY = e.rawY; dragging = false }
        MotionEvent.ACTION_MOVE -> {
          val moved = e.rawY - downY
          if (abs(moved) > ViewConfiguration.get(context).scaledTouchSlop) dragging = true
          if (dragging) {
            lp.y = (startY + moved.toInt()).coerceIn(0, context.resources.displayMetrics.heightPixels - v.height)
            if (view === v) windows(context).updateViewLayout(v, lp)
          }
        }
        MotionEvent.ACTION_UP -> {
          if (dragging) prefs(context).edit().putInt("y", lp.y).apply()
          else {
            v.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY)
            expanded = !expanded
            refresh(context)
          }
        }
      }
      return true
    }
  }
}
