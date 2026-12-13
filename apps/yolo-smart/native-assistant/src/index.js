import { EventEmitter, requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

const native = requireOptionalNativeModule("SmartCapture");

export function unsupportedReason() {
  if (native) return null;
  if (Platform.OS === "ios")
    return "iOS no incluye captura de otra app. El cálculo manual sigue disponible.";
  if (Platform.OS === "android")
    return "Esta compilación no trae el módulo nativo. Expo Go no alcanza: hace falta un development build. El cálculo manual sigue disponible.";
  return "Esta plataforma no captura la pantalla. El cálculo manual sigue disponible.";
}

export async function getStatus() {
  if (!native) {
    return {
      captureSupported: false,
      overlayPermitted: false,
      sessionActive: false,
      ocrAvailable: false,
      limitation: unsupportedReason(),
    };
  }
  return native.getStatus();
}

export async function allowOverlay() {
  if (!native) return;
  await native.allowOverlay();
}

export async function startAnalysis(targetCents, includePickup, mode) {
  if (!native) return { ok: false, reason: unsupportedReason() };
  try {
    const result = await native.startAnalysis(targetCents, includePickup, mode);
    if (result === true) return { ok: true, reason: null };
    if (result === "notifications") {
      return {
        ok: false,
        reason: "Aceptá las notificaciones de Yolo Smart y volvé a tocar Iniciar análisis.",
      };
    }
    return { ok: false, reason: "No se pudo iniciar la captura." };
  } catch (error) {
    const raw = error instanceof Error ? error.message : "";
    const caused = raw.split("Caused by:").pop()?.trim();
    return { ok: false, reason: caused || "No se pudo iniciar la captura." };
  }
}

export async function stopAnalysis() {
  if (!native) return;
  await native.stopAnalysis();
}

export function addReadingListener(listener) {
  if (!native) return { remove() {} };
  const emitter = new EventEmitter(native);
  const subscription = emitter.addListener("onReading", listener);
  return {
    remove() {
      subscription.remove();
    },
  };
}
