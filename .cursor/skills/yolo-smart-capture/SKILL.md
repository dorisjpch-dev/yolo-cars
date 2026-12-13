---
name: yolo-smart-capture
description: >-
  Builds the Android-only Yolo Smart capture module native-assistant:
  MediaProjection, on-device OCR, gross offer parsing, and a WindowManager
  card. Use when implementing or changing Smart capture, SmartCapture,
  OfferEngine, the lab screen, or the offer overlay.
---

# Captura de Smart

Seguí `docs/rfc.md`, sección Smart en Android, y `docs/prd.md`, sección Smart. El paquete es `apps/yolo-smart/native-assistant` y el nombre npm es `native-assistant`.

## Contrato JS

`requireOptionalNativeModule("SmartCapture")`. Si no está, el laboratorio dice que hace falta el development build, o que iOS no captura otra app, y deja la carga manual.

`startAnalysis(targetCents, includePickup, mode)` devuelve `{ ok, reason }`. Si faltan notificaciones, devolvé la cadena `notifications`. No lances una excepción: la UI de Expo la muestra como un rechazo genérico.

`addReadingListener` recibe estado, centavos por km, centavos por hora, metros y segundos. No envíes el texto del OCR ni guardes bitmaps.

## Android

Servicio en primer plano, tipo `mediaProjection`, no exportado. Permisos: overlay, servicio en primer plano, proyección y notificaciones. Consentimiento de captura en cada sesión.

`ImageReader` en RGBA. Cerrá la imagen en `finally`. Descartá fotogramas a menos de 300 ms. Recortá la franja de arriba para que la ficha no entre al OCR.

ML Kit de texto latino, en el dispositivo. Pasá las cajas al mismo parser que TypeScript. Dos lecturas iguales antes de Cumple o Por debajo.

La ficha es `TYPE_APPLICATION_OVERLAY`, no enfocable y no tocable, arriba al centro. Colores de veredicto: éxito `#146B43`, peligro `#A32626`, aviso `#8A4B08`, fondo `#F4F1EA`. Estos colores son anteriores a la marca amarilla y pasarlos está pendiente.

`OfferEngine.kt` replica `evaluateGross` y el parser. Los tests Kotlin usan los mismos vectores que `gross.test.ts`.

## Laboratorio

Se abre desde Ajustes y desde el Panel de demo del ingreso. En una compilación de desarrollo, el botón flotante de Expo puede tapar el menú: se arrastra a otro lado.

Para probar: `expo run:android` en el 8081, la página en el 8080 desde `docs/` y `adb reverse tcp:8080 tcp:8080`.

## iOS y las otras apps

No agregues Swift de captura en este corte. Drive y Go no declaran estos permisos ni dependen del paquete.

Expo Go no carga el módulo. Hace falta un development build de `com.yolo.smart`.
