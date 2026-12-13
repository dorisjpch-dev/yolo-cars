package expo.modules.smartcapture

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.ContextCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class SmartCaptureModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("SmartCapture")

    Events("onReading")

    OnCreate {
      Bridge.onReading = { body -> sendEvent("onReading", body) }
      Bridge.onStatus = { }
    }

    OnDestroy {
      Bridge.onReading = null
      Bridge.onStatus = null
    }

    AsyncFunction("getStatus") {
      statusMap()
    }

    AsyncFunction("allowOverlay") {
      val activity = appContext.currentActivity ?: return@AsyncFunction null
      val intent = Intent(
        Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
        Uri.parse("package:${activity.packageName}"),
      )
      activity.startActivity(intent)
      null
    }

    AsyncFunction("startAnalysis") { targetCents: Double, includePickup: Boolean, mode: String ->
      val activity = appContext.currentActivity ?: return@AsyncFunction false
      if (Build.VERSION.SDK_INT >= 33 &&
        ContextCompat.checkSelfPermission(activity, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
      ) {
        activity.requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), NOTIFICATION_REQUEST)
        return@AsyncFunction "notifications"
      }
      pending = Pending(targetCents.toLong(), includePickup, mode)
      val manager = activity.getSystemService(android.content.Context.MEDIA_PROJECTION_SERVICE) as android.media.projection.MediaProjectionManager
      activity.startActivityForResult(manager.createScreenCaptureIntent(), REQUEST)
      true
    }

    AsyncFunction("stopAnalysis") {
      val context = appContext.reactContext ?: return@AsyncFunction null
      SmartCaptureService.stop(context)
      null
    }

    OnActivityResult { _, payload ->
      if (payload.requestCode != REQUEST) return@OnActivityResult
      val request = pending
      pending = null
      val data = payload.data
      val context = appContext.reactContext
      if (request == null || context == null || payload.resultCode != Activity.RESULT_OK || data == null) {
        return@OnActivityResult
      }
      SmartCaptureService.start(context, payload.resultCode, data, request.targetCents, request.includePickup, request.mode)
    }
  }

  private fun statusMap(): Map<String, Any?> {
    val context = appContext.reactContext
    val overlay = context != null && Settings.canDrawOverlays(context)
    return mapOf(
      "captureSupported" to true,
      "overlayPermitted" to overlay,
      "sessionActive" to Bridge.active,
      "ocrAvailable" to true,
      "limitation" to if (overlay) null else "Falta el permiso para mostrar el indicador sobre otras apps.",
    )
  }

  private data class Pending(val targetCents: Long, val includePickup: Boolean, val mode: String)

  companion object {
    private const val REQUEST = 4815
    private const val NOTIFICATION_REQUEST = 4816
    private var pending: Pending? = null
  }
}
