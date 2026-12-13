# RFC — Yolo Cars, corte demostrable

Lineamientos para construir lo que pide `docs/prd.md`. Una persona o una IA que siga este RFC y los skills de `.cursor/skills/` puede reconstruirlo.

## Stack

| Pieza        | Elección                                           |
| ------------ | -------------------------------------------------- |
| Framework    | Expo SDK 58, React Native 0.88.2, React 19.3       |
| Lenguaje     | TypeScript 6 estricto. Kotlin para la captura      |
| Navegación   | expo-router, con rutas tipadas                     |
| Paquetes     | pnpm 10.20.0 con workspace                         |
| Estado       | Contexto de React sobre un store en memoria        |
| Iconos       | `@expo/vector-icons` (Ionicons) y `expo-symbols`   |
| Mapa (Go)    | `react-native-webview` con Leaflet y OpenStreetMap |
| OCR (Smart)  | ML Kit de texto latino, en el dispositivo          |
| Calidad      | ESLint, Prettier, Jest, JUnit, Husky y lint-staged |
| Distribución | EAS Build, Update y Submit                         |

## Monorepo

```
yolo-cars/                 único repositorio git
  apps/
    yolo-drive/            app/ (rutas), components/, assets/
    yolo-smart/            además, native-assistant/ (módulo Kotlin)
    yolo-go/
  packages/
    tokens/                colores, espacio, radios, sombra, tipografía
    ui/                    tema y componentes compartidos, fotos de autos
    mock-client/           dominio: fórmulas, store y tests
  contracts/               OpenAPI del mock, sin servidor
  docs/                    PRD, RFC, plan y página de prueba
  scripts/eas.sh
  .github/workflows/eas.yml
```

Reglas:

- El workspace es `apps/*` y `packages/*`. Los comandos se corren desde la raíz.
- La instalación es la aislada de pnpm, sin `.npmrc`. Cada paquete declara todo lo que importa.
- `react` y `react-native` van en la misma versión en las apps y en `packages/ui`.
- El módulo nativo se depende con `"native-assistant": "link:./native-assistant"`, solo desde Smart.
- Cada app tiene su `app.json`, `eas.json`, `metro.config.js`, `tsconfig.json` y `package.json`. `metro.config.js` usa la configuración por defecto de Expo, que ya detecta el monorepo.
- El alias `@/` apunta a la raíz de cada app. `web.output` es `single`.
- `android/` e `ios/` se generan al compilar y no se commitean.

No hay paquetes `auth`, `networking`, `storage`, `analytics` ni `notifications`. No hay Nx ni Turborepo.

## Capas

```
pantalla (app/*.tsx)
   → sesión de la app (session.tsx o booking.tsx)
      → @yolo/mock-client (reglas y datos)
```

Las reglas de negocio viven en `mock-client` y no dependen de React. Las pantallas no recalculan montos. Si más adelante hay un servidor, se reemplaza la capa del medio y las pantallas no cambian.

## Tema y componentes

- Los colores salen de `packages/tokens`: `color` (claro), `colorDark` y `colorGoDark`, que usa un negro más puro.
- Las pantallas de Drive y Go leen la paleta con `useColors()` de `@yolo/ui`. Smart usa `useSmartTheme()`. **No se importa `color` fijo ni se escriben hexadecimales en una pantalla**, porque rompe el tema oscuro.
- Los estilos fuera del componente que dependen del color son funciones: `const card = (color: Palette) => ({ … })`.
- Los valores que no cambian con el tema, como el negro del avatar sobre amarillo, pueden quedar fijos.
- Sobre amarillo se usan `onAccent`, `onAccentMuted` y `onAccentDanger`.
- `ThemeRoot` envuelve Drive y Go. Go usa `followSystem`. `useThemeMode()` da el modo y el cambio.
- `@yolo/ui` exporta `AppTheme`, `ThemeRoot`, `useColors`, `useThemeMode`, `Button`, `TextField`, `Money`, `StatusBadge`, `ListRow`, `EmptyState`, `ErrorState`, `Skeleton`, `QuoteBreakdown`, `VerdictBanner`, `Slider` y `CarPhoto`.
- El cromo propio de cada app vive en su `components/`.

### Fotos de autos

Los datos guardan una clave `car:<modelo>`. `CarPhoto` la traduce al recorte de `packages/ui/assets/cars/`, y si recibe una URL la carga. Para sumar un auto:

1. Usar una foto con licencia libre.
2. Recortar el fondo y guardar un PNG de hasta 640 px de ancho.
3. Anotar autor, licencia y origen en `CREDITS.md`.
4. Registrar la clave en `packages/ui/src/cars.tsx` y usarla en `mock-client`.

## Datos

`createStore()` se crea una vez por app. No hay HTTP.

- Drive: `signIn`, `listLedger`, `getVehicle`, `listDocuments`, `startPayment`, `completePayment`, `drivers`.
- Go: `branches`, `categories`, `coverages`, `extras`, `reservations`, `search`, `issueQuote`, `createReservation`, `cancelReservation`.
- Smart: `smartSignUp`, `smartVerify`, `smartSignIn`, `smartSetTarget`, `smartQuote`, `smartList`, `smartClose`.

Cada categoría de Go tiene `id` estable (`compacto`, `familiar`, `suv`, `unico`, `ranger`), `name` visible y `group` para filtrar. La lógica usa el `id`.

Dinero en centavos enteros: $ 450/km son 45.000 y $ 15.000/h son 1.500.000.

## Fórmulas

- `quoteInstallments(amountCents)`: 1 a 6 cuotas. El recargo de la cuota n es `round(amountCents * 0.05 * (n - 1))`.
- `quoteRide`: tarifa por hora o por km, redondeada. Cumple si es mayor o igual que la meta. Valores no positivos devuelven `divisor`.
- `evaluateTrip` (neto): suma recogida y viaje, resta combustible, mantenimiento y comisión, redondea y compara.
- `evaluateGross` (bruto): no redondea para decidir.
  - por km: `fareCents * 1000 >= targetCents * metros`
  - por hora: `fareCents * 3600 >= targetCents * segundos`
- `rentalDays`: días de calendario en Argentina, mínimo 1 con rango válido.
- `quoteStay`: días × (tarifa diaria + cobertura + adicionales).
- La cotización vence a los 15 minutos. `search` resta las reservas confirmadas que se solapan.

## Parser de la oferta

`parseOfferLayout` recibe cajas de texto. Asocia Tarifa, Recogida y Viaje con el valor de la misma fila si el solape vertical es al menos 0,45, o con la caja de abajo si el hueco no pasa de `max(80, 2,5 * alto)`. Ignora «viaje de prueba» y «ganancia del día». «Oferta demo» o «tarifa» marcan que hay una oferta. Un guion deja el campo nulo. El cero explícito no es un guion. Una línea de total reemplaza recogida más viaje.

Cumple y Por debajo exigen dos lecturas seguidas con la misma clave `tarifa:metros:segundos`. Los resultados esperados viven en los tests, no dentro del motor.

## Smart en Android

El puente hace `requireOptionalNativeModule("SmartCapture")`. Si es nulo, la pantalla explica el límite y deja el cálculo manual.

| Parte                 | Lineamiento                                                                                                     |
| --------------------- | --------------------------------------------------------------------------------------------------------------- |
| `app.plugin.js`       | Agrega `SYSTEM_ALERT_WINDOW`, `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_MEDIA_PROJECTION`, `POST_NOTIFICATIONS` |
| `SmartCaptureModule`  | `getStatus`, `allowOverlay`, `startAnalysis`, `stopAnalysis` y el evento `onReading`                            |
| `SmartCaptureService` | No exportado, tipo `mediaProjection`, con notificación y acción Detener                                         |
| Consentimiento        | `MediaProjection` en cada sesión                                                                                |
| Fotogramas            | `ImageReader` RGBA, descarte de los que llegan antes de 300 ms, una sola lectura a la vez                       |
| Recorte               | Se quita la franja superior para no leer la propia ficha                                                        |
| OCR                   | ML Kit latino, en el dispositivo                                                                                |
| Ficha                 | `TYPE_APPLICATION_OVERLAY`, no enfocable y no tocable, arriba al centro                                         |
| Privacidad            | No se guardan bitmaps ni se envía texto a JavaScript                                                            |

Si falta el permiso de notificaciones, `startAnalysis` devuelve `notifications` en lugar de lanzar una excepción.

`OfferEngine.kt` repite el parser y `evaluateGross`, con los mismos vectores de prueba que TypeScript.

## Smart en iOS

No hay implementación Swift. El laboratorio calcula a mano. No hay ficha sobre Safari.

## Contratos

`contracts/drive.yaml`, `smart.yaml` y `go.yaml` describen las operaciones del mock. No hay servidor. Un test verifica que cada operación tenga su path.

## Builds

Cada `eas.json` tiene `development`, `preview` y `production`, y el canal de Update se llama igual que el perfil. `runtimeVersion` usa `fingerprint`. `scripts/eas.sh` exige que la raíz git sea `yolo-cars`, para que el build incluya `packages/`. El workflow **EAS** se dispara a mano y pide `EXPO_TOKEN`.

## Calidad

| Comando                                         | Qué cubre                                                                         |
| ----------------------------------------------- | --------------------------------------------------------------------------------- |
| `pnpm check`                                    | typecheck, lint y Jest                                                            |
| `pnpm format:check`                             | Prettier                                                                          |
| `./gradlew :native-assistant:testDebugUnitTest` | El motor Kotlin. Se corre desde `apps/yolo-smart/android`, con JDK 17 o posterior |

El commit corre `lint-staged` por Husky. No hay tests de interfaz: las pantallas se revisan a mano.

## Riesgos conocidos

- La captura depende del permiso de superposición y del consentimiento de Android, que cambian entre versiones.
- El OCR depende del tamaño y el contraste del texto. El parser está ajustado a la tarjeta `OFERTA DEMO`.
- La captura usa el tamaño de pantalla del inicio de la sesión y no atiende rotaciones.
- El mapa necesita red.
