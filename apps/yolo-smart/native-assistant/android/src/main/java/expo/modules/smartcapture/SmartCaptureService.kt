package expo.modules.smartcapture

import android.app.Activity
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.Bitmap
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.hardware.display.DisplayManager
import android.hardware.display.VirtualDisplay
import android.media.ImageReader
import android.media.projection.MediaProjection
import android.media.projection.MediaProjectionManager
import android.os.Build
import android.os.Handler
import android.os.HandlerThread
import android.os.IBinder
import android.os.Looper
import android.provider.Settings
import android.util.DisplayMetrics
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewOutlineProvider
import android.view.WindowManager
import android.widget.LinearLayout
import android.widget.TextView
import androidx.core.app.NotificationCompat
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import java.nio.ByteBuffer

class SmartCaptureService : Service() {
  private var projection: MediaProjection? = null
  private var display: VirtualDisplay? = null
  private var reader: ImageReader? = null
  private var thread: HandlerThread? = null
  private var handler: Handler? = null
  private var overlay: LinearLayout? = null
  private var accentBar: View? = null
  private var verdictLabel: TextView? = null
  private var ratesLabel: TextView? = null
  private var targetLabel: TextView? = null
  private val recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
  private val main = Handler(Looper.getMainLooper())
  private var busy = false
  private var lastFrame = 0L
  private var session = 0L
  private var stableKey: String? = null
  private var stableCount = 0
  private var includePickup = true
  private var targetCents = 45_000L
  private var perHour = false
  private var stopped = false
  @Volatile private var cropPx = 0

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    when (intent?.action) {
      ACTION_STOP -> {
        teardown()
        return START_NOT_STICKY
      }
      ACTION_START -> {
        val code = intent.getIntExtra(EXTRA_CODE, Activity.RESULT_CANCELED)
        val data = readData(intent)
        includePickup = intent.getBooleanExtra(EXTRA_PICKUP, true)
        targetCents = intent.getLongExtra(EXTRA_TARGET, 45_000L)
        perHour = intent.getStringExtra(EXTRA_MODE) == "per_hour"
        startInFront()
        if (code != Activity.RESULT_OK || data == null) {
          teardown()
          return START_NOT_STICKY
        }
        begin(code, data)
      }
    }
    return START_NOT_STICKY
  }

  private fun begin(code: Int, data: Intent) {
    teardownCapture(keepNotification = true)
    stopped = false
    session += 1
    stableKey = null
    stableCount = 0
    val current = session
    val manager = getSystemService(MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
    val created = manager.getMediaProjection(code, data)
    if (created == null) {
      teardown()
      return
    }
    projection = created
    created.registerCallback(object : MediaProjection.Callback() {
      override fun onStop() {
        if (session == current) teardown()
      }
    }, Handler(Looper.getMainLooper()))
    val metrics = resources.displayMetrics
    val width = metrics.widthPixels
    val height = metrics.heightPixels
    cropPx = (120 * metrics.density).toInt()
    thread = HandlerThread("yolo-smart-capture").also { it.start() }
    handler = Handler(thread!!.looper)
    reader = ImageReader.newInstance(width, height, PixelFormat.RGBA_8888, 2)
    reader?.setOnImageAvailableListener({ imageReader ->
      val image = imageReader.acquireLatestImage() ?: return@setOnImageAvailableListener
      val now = System.currentTimeMillis()
      if (busy || now - lastFrame < 300 || session != current) {
        image.close()
        return@setOnImageAvailableListener
      }
      busy = true
      lastFrame = now
      val started = now
      val bitmap = try {
        copyFrame(image, width, height, metrics)
      } catch (_: RuntimeException) {
        null
      } finally {
        image.close()
      }
      if (bitmap == null || session != current) {
        bitmap?.recycle()
        busy = false
        return@setOnImageAvailableListener
      }
      val crop = cropPx.coerceIn((96 * metrics.density).toInt(), bitmap.height / 4)
      val scanned = if (crop > 0 && crop < bitmap.height) Bitmap.createBitmap(bitmap, 0, crop, bitmap.width, bitmap.height - crop) else bitmap
      if (scanned != bitmap) bitmap.recycle()
      recognizer.process(InputImage.fromBitmap(scanned, 0))
        .addOnSuccessListener { vision ->
          val lines = vision.textBlocks.flatMap { block -> block.lines }.mapIndexed { index, line ->
            val box = line.boundingBox
            if (box == null) OcrLine(line.text, 0, index * 100, 1000, index * 100 + 36)
            else OcrLine(line.text, box.left, box.top, box.right, box.bottom)
          }
          if (session == current) publish(lines, started, current)
        }
        .addOnCompleteListener {
          scanned.recycle()
          busy = false
        }
    }, handler)
    display = created.createVirtualDisplay(
      "yolo-smart-lab",
      width,
      height,
      metrics.densityDpi,
      DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR,
      reader?.surface,
      null,
      handler,
    )
    Bridge.active = true
    Bridge.emitStatus()
  }

  private fun publish(lines: List<OcrLine>, started: Long, current: Long) {
    if (current != session) return
    val offer = OfferEngine.parse(lines)
    val verdict = OfferEngine.evaluate(offer, includePickup, targetCents, perHour)
    val key = if (verdict.state == "cumple" || verdict.state == "debajo") {
      "${offer.fareCents}:${verdict.totalMeters}:${verdict.totalSeconds}"
    } else {
      null
    }
    val show = when (verdict.state) {
      "oculta", "incompleta" -> {
        stableKey = null
        stableCount = 0
        true
      }
      else -> {
        if (key == stableKey) stableCount += 1 else {
          stableKey = key
          stableCount = 1
        }
        stableCount == 2
      }
    }
    if (!show || current != session) return
    val ocrMs = (System.currentTimeMillis() - started).toInt()
    val shownAt = System.currentTimeMillis()
    main.post {
      if (current != session) return@post
      render(verdict)
      Bridge.emit(
        mapOf(
          "session" to current,
          "state" to verdict.state,
          "perKmCents" to verdict.perKmCents,
          "perHourCents" to verdict.perHourCents,
          "ageMs" to 0,
          "ocrLatencyMs" to ocrMs,
          "displayLatencyMs" to (System.currentTimeMillis() - shownAt).toInt(),
          "fareCents" to offer.fareCents,
          "totalMeters" to verdict.totalMeters,
          "totalSeconds" to verdict.totalSeconds,
        ),
      )
    }
  }

  private fun render(verdict: GrossVerdict) {
    if (!Settings.canDrawOverlays(this)) return
    if (verdict.state == "oculta") {
      removeOverlay()
      return
    }
    val card = overlay ?: createOverlay()
    val tone = when (verdict.state) {
      "cumple" -> 0xFF146B43.toInt()
      "incompleta" -> 0xFF8A4B08.toInt()
      else -> 0xFFA32626.toInt()
    }
    (accentBar?.background as? GradientDrawable)?.setColor(tone)
    verdictLabel?.apply {
      setTextColor(tone)
      text = when (verdict.state) {
        "cumple" -> "Cumple"
        "incompleta" -> "Lectura incompleta"
        else -> "Por debajo"
      }
    }
    val hasNumbers = verdict.state == "cumple" || verdict.state == "debajo"
    ratesLabel?.apply {
      visibility = if (hasNumbers) View.VISIBLE else View.GONE
      text = "${pesos(verdict.perKmCents)}/km   ·   ${pesos(verdict.perHourCents)}/h"
    }
    targetLabel?.apply {
      visibility = if (hasNumbers) View.VISIBLE else View.GONE
      text = "Objetivo ${pesos(targetCents)}${if (perHour) "/h" else "/km"}"
    }
    card.post {
      val params = card.layoutParams as? WindowManager.LayoutParams ?: return@post
      cropPx = params.y + card.height + dp(12)
    }
  }

  private fun createOverlay(): LinearLayout {
    val card = LinearLayout(this).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER_VERTICAL
      setPadding(dp(12), dp(10), dp(16), dp(10))
      background = rounded(0xFFF4F1EA.toInt(), 18)
      elevation = dp(8).toFloat()
      outlineProvider = ViewOutlineProvider.BACKGROUND
      clipToOutline = true
    }
    val bar = View(this).apply {
      background = rounded(0xFF1F4E9A.toInt(), 8)
      layoutParams = LinearLayout.LayoutParams(dp(4), dp(36)).apply { marginEnd = dp(12) }
    }
    val column = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
    val verdict = label(15f, Typeface.DEFAULT_BOLD, 0xFF1A1814.toInt())
    val rates = label(13f, Typeface.DEFAULT_BOLD, 0xFF1A1814.toInt()).apply { setPadding(0, dp(2), 0, 0) }
    val target = label(11f, Typeface.DEFAULT, 0xFF5E584E.toInt()).apply { setPadding(0, dp(1), 0, 0) }
    column.addView(verdict)
    column.addView(rates)
    column.addView(target)
    card.addView(bar)
    card.addView(column)
    val params = WindowManager.LayoutParams(
      WindowManager.LayoutParams.WRAP_CONTENT,
      WindowManager.LayoutParams.WRAP_CONTENT,
      WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
      WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE,
      PixelFormat.TRANSLUCENT,
    )
    params.gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL
    params.y = dp(52)
    (getSystemService(WINDOW_SERVICE) as WindowManager).addView(card, params)
    overlay = card
    accentBar = bar
    verdictLabel = verdict
    ratesLabel = rates
    targetLabel = target
    return card
  }

  private fun label(sizeSp: Float, face: Typeface, color: Int): TextView {
    return TextView(this).apply {
      setTextSize(TypedValue.COMPLEX_UNIT_SP, sizeSp)
      typeface = face
      setTextColor(color)
      includeFontPadding = false
    }
  }

  private fun rounded(color: Int, radiusDp: Int): GradientDrawable {
    return GradientDrawable().apply {
      cornerRadius = dp(radiusDp).toFloat()
      setColor(color)
    }
  }

  private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

  private fun pesos(cents: Long?): String {
    if (cents == null) return "—"
    val whole = cents / 100
    return "$ " + "%,d".format(java.util.Locale("es", "AR"), whole)
  }

  private fun copyFrame(image: android.media.Image, width: Int, height: Int, metrics: DisplayMetrics): Bitmap {
    val plane = image.planes[0]
    val buffer: ByteBuffer = plane.buffer
    val pixelStride = plane.pixelStride
    val rowStride = plane.rowStride
    val rowPadding = rowStride - pixelStride * width
    val full = Bitmap.createBitmap(width + rowPadding / pixelStride, height, Bitmap.Config.ARGB_8888)
    full.copyPixelsFromBuffer(buffer)
    val tight = Bitmap.createBitmap(full, 0, 0, width, height)
    if (tight != full) full.recycle()
    return tight
  }

  private fun startInFront() {
    val channelId = "yolo-smart-lab"
    val manager = getSystemService(NOTIFICATION_SERVICE) as NotificationManager
    if (Build.VERSION.SDK_INT >= 26) {
      manager.createNotificationChannel(NotificationChannel(channelId, "Laboratorio Smart", NotificationManager.IMPORTANCE_LOW))
    }
    val stop = PendingIntent.getService(
      this,
      1,
      Intent(this, SmartCaptureService::class.java).setAction(ACTION_STOP),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
    val notification: Notification = NotificationCompat.Builder(this, channelId)
      .setContentTitle("Yolo Smart está leyendo la oferta de prueba")
      .setContentText("Tocá Detener para cerrar la sesión")
      .setSmallIcon(android.R.drawable.ic_menu_view)
      .addAction(0, "Detener", stop)
      .setOngoing(true)
      .build()
    if (Build.VERSION.SDK_INT >= 29) {
      startForeground(87, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION)
    } else {
      startForeground(87, notification)
    }
  }

  override fun onDestroy() {
    teardown()
    recognizer.close()
    super.onDestroy()
  }

  private fun teardown() {
    if (stopped) return
    stopped = true
    session += 1
    teardownCapture(keepNotification = false)
    removeOverlay()
    Bridge.active = false
    Bridge.emitStatus()
    stopForeground(STOP_FOREGROUND_REMOVE)
    stopSelf()
  }

  private fun teardownCapture(keepNotification: Boolean) {
    display?.release()
    display = null
    reader?.close()
    reader = null
    projection?.stop()
    projection = null
    thread?.quitSafely()
    thread = null
    handler = null
    busy = false
    if (!keepNotification) removeOverlay()
  }

  private fun removeOverlay() {
    val view = overlay ?: return
    overlay = null
    accentBar = null
    verdictLabel = null
    ratesLabel = null
    targetLabel = null
    try {
      (getSystemService(WINDOW_SERVICE) as WindowManager).removeView(view)
    } catch (_: RuntimeException) {
      // La ventana ya no estaba adjunta.
    }
  }

  private fun readData(intent: Intent): Intent? {
    return if (Build.VERSION.SDK_INT >= 33) {
      intent.getParcelableExtra(EXTRA_DATA, Intent::class.java)
    } else {
      @Suppress("DEPRECATION")
      intent.getParcelableExtra(EXTRA_DATA)
    }
  }

  companion object {
    const val ACTION_START = "yolo.smart.capture.start"
    const val ACTION_STOP = "yolo.smart.capture.stop"
    const val EXTRA_CODE = "code"
    const val EXTRA_DATA = "data"
    const val EXTRA_TARGET = "target"
    const val EXTRA_PICKUP = "pickup"
    const val EXTRA_MODE = "mode"

    fun start(context: Context, code: Int, data: Intent, targetCents: Long, includePickup: Boolean, mode: String) {
      val intent = Intent(context, SmartCaptureService::class.java).setAction(ACTION_START)
      intent.putExtra(EXTRA_CODE, code)
      intent.putExtra(EXTRA_DATA, data)
      intent.putExtra(EXTRA_TARGET, targetCents)
      intent.putExtra(EXTRA_PICKUP, includePickup)
      intent.putExtra(EXTRA_MODE, mode)
      androidx.core.content.ContextCompat.startForegroundService(context, intent)
    }

    fun stop(context: Context) {
      context.startService(Intent(context, SmartCaptureService::class.java).setAction(ACTION_STOP))
    }
  }
}

object Bridge {
  @Volatile var active: Boolean = false
  var onReading: ((Map<String, Any?>) -> Unit)? = null
  var onStatus: (() -> Unit)? = null

  fun emit(body: Map<String, Any?>) {
    onReading?.invoke(body)
  }

  fun emitStatus() {
    onStatus?.invoke()
  }
}
