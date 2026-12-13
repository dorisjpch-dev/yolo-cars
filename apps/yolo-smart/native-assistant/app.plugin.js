const { withAndroidManifest } = require("expo/config-plugins");

const PERMISSIONS = [
  "android.permission.SYSTEM_ALERT_WINDOW",
  "android.permission.FOREGROUND_SERVICE",
  "android.permission.FOREGROUND_SERVICE_MEDIA_PROJECTION",
  "android.permission.POST_NOTIFICATIONS",
];

function withSmartCapture(config) {
  return withAndroidManifest(config, (config) => {
    const manifest = config.modResults.manifest;
    const used = manifest["uses-permission"] ?? [];
    for (const name of PERMISSIONS) {
      if (!used.some((item) => item.$["android:name"] === name)) {
        used.push({ $: { "android:name": name } });
      }
    }
    manifest["uses-permission"] = used;
    const application = manifest.application?.[0];
    if (application) {
      const services = application.service ?? [];
      const name = "expo.modules.smartcapture.SmartCaptureService";
      if (!services.some((item) => item.$["android:name"] === name)) {
        services.push({
          $: {
            "android:name": name,
            "android:exported": "false",
            "android:foregroundServiceType": "mediaProjection",
          },
        });
      }
      application.service = services;
    }
    return config;
  });
}

module.exports = withSmartCapture;
