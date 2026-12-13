# Yolo Cars

Monorepo de tres apps Expo. Los comandos se corren desde esta carpeta, con pnpm 10.20.0. No instales dependencias dentro de `apps/`.

| App   | Paquete           | Para qué                       |
| ----- | ----------------- | ------------------------------ |
| Drive | `apps/yolo-drive` | Alquiler del conductor         |
| Smart | `apps/yolo-smart` | Decidir si una oferta conviene |
| Go    | `apps/yolo-go`    | Reserva por día                |

Documentos: [PRD](docs/prd.md) (requisitos), [RFC](docs/rfc.md) (cómo construirlo) y [plan](docs/plan.md).

Cuentas de prueba, clave `papel-123`:

- Drive: `mora@yolo.dev`
- Smart: `nora@yolo.dev`
- Go: `ada@yolo.dev`

## Preparación

Una sola vez en la Mac:

- Node, pnpm 10.20.0 y JDK 17.
- Android Studio con el SDK de Android y un emulador (AVD).
- Xcode con un simulador de iPhone y CocoaPods.

Instalá las dependencias desde esta carpeta. El monorepo usa la instalación aislada de pnpm: cada app declara todo lo que importa.

```bash
pnpm install
```

En cada terminal nueva, o una vez en `~/.zshrc`:

```bash
export ANDROID_HOME="$HOME/Library/Android/sdk"
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
export LANG=en_US.UTF-8
```

Sin `ANDROID_HOME` Gradle dice `SDK location not found`. Sin el `PATH`, el comando `emulator` no existe. Sin `LANG`, CocoaPods falla en iOS con `Unicode Normalization not appropriate for ASCII-8BIT`.

## Qué se prueba dónde

| App   | Navegador        | Android           | iOS                             |
| ----- | ---------------- | ----------------- | ------------------------------- |
| Drive | Sí               | Expo Go           | Expo Go                         |
| Go    | Sí               | Development build | Development build               |
| Smart | Sí, solo cálculo | Development build | Development build, solo cálculo |

Las tres apps traen `expo-dev-client`. Con ese paquete instalado, `expo start` espera un development build y falla con «No development build … is installed» si no existe. Por eso Drive se abre con `--go`. Go y Smart necesitan el build porque usan módulos nativos que Expo Go no trae: Go, `react-native-webview` para el mapa de sucursales, y Smart, el módulo Kotlin de captura.

## Puertos

Una sola app puede usar cada puerto. El emulador Android busca Metro en el puerto **8081** del equipo (`10.0.2.2:8081`). Si Smart no está en ese puerto, la app se queda en la pantalla azul.

| Uso                                             | Puerto |
| ----------------------------------------------- | ------ |
| Metro de la app que está en el emulador Android | 8081   |
| Drive en el navegador                           | 8090   |
| Smart en el navegador                           | 8092   |
| Smart en el simulador de iPhone                 | 8093   |
| Go en el simulador de iPhone                    | 8094   |
| Go en el navegador                              | 8095   |
| Drive en el simulador de iPhone                 | 8096   |
| Página de ofertas de Smart                      | 8080   |

## Emulador y simulador

Android. El emulador que venimos usando es `sansumg_s23_API_33`. Para ver los que hay y encender uno:

```bash
emulator -list-avds
emulator -avd sansumg_s23_API_33
adb devices
```

Tiene que aparecer una línea `emulator-5554` en estado `device`.

iOS. Para ver los simuladores y elegir el nombre que se pasa a `--device`:

```bash
xcrun simctl list devices available
```

Los ejemplos usan `iPhone 15 Pro`. Si en tu Xcode no existe, usá otro de la lista.

## Levantar cada proyecto

### Drive

En el navegador:

```bash
pnpm --filter yolo-drive exec expo start --web --port 8090
```

En Android, con el emulador encendido y el 8081 libre. Expo Go alcanza, pero hay que pedirlo con `--go`. El CLI instala o actualiza Expo Go en el emulador:

```bash
pnpm --filter yolo-drive exec expo start --android --go --port 8081
```

En iOS, con Expo Go:

```bash
pnpm --filter yolo-drive exec expo start --ios --go --port 8096
```

### Go

En el navegador:

```bash
pnpm --filter yolo-go exec expo start --web --port 8095
```

En Android hace falta el development build. Con el emulador encendido y el 8081 libre, la primera compilación tarda varios minutos y las siguientes reinstalan el APK:

```bash
pnpm --filter yolo-go exec expo run:android --port 8081
```

En iOS, con otro puerto si el 8081 está ocupado:

```bash
pnpm --filter yolo-go exec expo run:ios --device "iPhone 15 Pro" --port 8094
```

La primera vez genera `android/` o `ios/` en `apps/yolo-go`. Esas carpetas no se commitean.

### Smart

En el navegador, solo ingreso y cálculo manual:

```bash
pnpm --filter yolo-smart exec expo start --web --port 8092
```

En Android hace falta el development build, que incluye el módulo Kotlin. Expo Go sirve para el ingreso y el cálculo manual, pero no para leer la página de prueba. Con el emulador encendido y el 8081 libre:

```bash
pnpm --filter yolo-smart exec expo run:android --port 8081
```

La primera compilación tarda varios minutos. Las siguientes reinstalan el APK y dejan Metro escuchando. Esa terminal tiene que seguir abierta.

En iOS:

```bash
pnpm --filter yolo-smart exec expo run:ios --device "iPhone 15 Pro" --port 8093
```

Si iOS pregunta «Open in "Yolo Smart"?», tocá **Open**. Los límites de iOS están al final de la sección de la simulación.

## Cerrar una app para levantar otra

Ctrl+C en la terminal del Metro alcanza cuando esa terminal sigue en primer plano. Si el proceso quedó suelto, cerrá el puerto y después arrancá la otra app.

```bash
lsof -nP -iTCP:8081 -sTCP:LISTEN
kill <pid>
```

Lo mismo para 8090, 8092, 8093, 8094, 8095, 8096 y 8080. Comprobá que el puerto quedó libre antes de volver a usarlo:

```bash
lsof -nP -iTCP:8081 -sTCP:LISTEN || echo "8081 libre"
```

Para volver a Smart después de haber usado Drive o Go, ese Metro tiene que soltar el 8081. Este atajo solo sirve si el APK ya está instalado. `expo start` sin `--dev-client` abre Expo Go, y ahí el laboratorio dice que falta el módulo nativo.

```bash
pnpm --filter yolo-smart exec expo start --dev-client --port 8081
adb shell am start -n com.yolo.smart/.MainActivity
```

Si `am start` responde `Activity class {com.yolo.smart/com.yolo.smart.MainActivity} does not exist`, el APK no está. Ctrl+C en ese Metro y compilá con `expo run:android`, como en la sección Smart.

## Si algo falla

| Síntoma                                                 | Causa y solución                                                                                                                    |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| «No development build (com.yolo.drive) … is installed»  | Drive se abre con Expo Go: agregá `--go`.                                                                                           |
| `RNCWebViewModule could not be found` en Go             | Go no corre en Expo Go. Usá `expo run:android` o `expo run:ios`.                                                                    |
| Pantalla azul en el emulador                            | Metro inalcanzable. El emulador entra por `10.0.2.2:8081`: Metro tiene que estar en el 8081. `adb reverse` no cambia esa dirección. |
| `emulator: command not found`                           | Falta el `PATH` de la sección Preparación.                                                                                          |
| `SDK location not found`                                | Falta `ANDROID_HOME`. `android/local.properties` se genera y no se commitea.                                                        |
| `pod install` falla con `Unicode Normalization …`       | Falta `LANG=en_US.UTF-8`.                                                                                                           |
| `xcodebuild` falla con `unable to attach DB`            | Hay dos compilaciones de iOS a la vez. Dejá que termine una y repetí la otra.                                                       |
| El laboratorio de Smart dice que falta el módulo nativo | La app abierta es Expo Go. Abrí el development build `com.yolo.smart`.                                                              |

## Probar la simulación de Smart en Android

La página de ofertas es independiente. Smart solo ve píxeles, con el permiso de cada sesión. Expo Go no sirve para esta prueba. Ahí el laboratorio avisa que falta el development build y solo queda el cálculo manual. La lectura de la página entra con el APK de desarrollo de `com.yolo.smart`, instalado en el emulador.

1. Encendé el emulador, comprobá que `adb devices` lo ve y liberá el 8081. El emulador carga el JavaScript desde ese puerto de la Mac. Si Drive o Go lo tienen, cerrá ese Metro antes de seguir.

2. Compilá e instalá el APK. Este comando genera el proyecto Android, instala `com.yolo.smart` en el emulador y deja Metro en el 8081:

```bash
pnpm --filter yolo-smart exec expo run:android --port 8081
```

La primera vez tarda varios minutos. Al terminar se abre Smart sola. No abras Expo Go. Esa terminal tiene que seguir abierta: si la cerrás, la app se queda en la pantalla azul.

3. En otra terminal, serví la carpeta donde está el HTML. La página es `yolo-cars/docs/smart-ofertas.html`. Si la terminal está en `DeRenta`, `cd docs` no existe y el servidor queda en la carpeta equivocada: Chrome responde 404.

```bash
cd ~/Documents/yolo-cars/docs
python3 -m http.server 8080 --bind 127.0.0.1
```

Si el 8080 ya está ocupado por el intento anterior, Ctrl+C en esa terminal y volvé a correr estos dos comandos. Ese proceso se queda ocupando la terminal. El reenvío va en otra:

```bash
adb reverse tcp:8080 tcp:8080
```

4. En Chrome del emulador abrí `http://127.0.0.1:8080/smart-ofertas.html`. Tiene que verse **OFERTA DEMO A**, tarifa **$ 6.000**. Si Chrome dice que no puede conectar, el reenvío del paso anterior no está activo.

5. En Smart, en el ingreso, tocá **Panel de demo** y después **Laboratorio: leer la oferta** (con la sesión abierta, **☰ → Laboratorio**; si el botón flotante de Expo tapa el menú, arrastralo). Captura tiene que decir **Disponible** y OCR **Modelo latino local**. Si sigue avisando que falta el development build, la app abierta es Expo Go.

6. Tocá **Permitir indicador** y aceptalo en Ajustes. Sin ese permiso la ficha no se dibuja.

7. Tocá **Ya abrí la página de prueba** y después **Iniciar análisis**. Aceptá las notificaciones si Android las pide, y en el diálogo del sistema aceptá compartir la pantalla.

8. Volvé a Chrome. La ficha aparece arriba, fuera de la tarjeta. Con el objetivo en **$ 450/km** y la recogida incluida una vez, la oferta A muestra **Cumple**, **$ 500/km** y **$ 12.000/h**.

9. **Siguiente** recorre las siete ofertas. La E, de **$ 4.200**, muestra **Por debajo**, **$ 350/km** y **$ 8.400/h**. La D, a la que le falta un kilómetro, muestra **Lectura incompleta**. La G, sin oferta, oculta la ficha.

10. **Detener** cierra la sesión. Al terminar la prueba:

```bash
adb reverse --remove tcp:8080
```

Para volver a abrir la app sin recompilar, con el APK ya instalado y el 8081 libre, usá el atajo de la sección Cerrar una app.

## Límites de iOS en esta versión

Xcode 27.2. El simulador puede abrir Smart y calcular una oferta tipeada. No puede repetir la prueba de Android.

- No existe una ventana libre para dibujar la ficha encima de Safari. En Android esa tarjeta la pone el sistema sobre las demás apps.
- ScreenCaptureKit, el marco de captura de iOS 27, está en el SDK del iPhone y no en el del simulador. ReplayKit figura como obsoleto en este Xcode.
- El selector que captura sin salir de Smart solo toma la propia app, no Safari.
- Un iPhone con iOS 27 puede mostrar el selector del sistema para una ventana o la pantalla, siempre con una aceptación visible de la persona. El resultado no puede ubicarse en el recuadro punteado de la página. Lo más cercano es una Live Activity.

En el ingreso, **Panel de demo → Laboratorio: leer la oferta** explica el límite y deja **Probar manualmente**.

## Builds, distribución y tiendas

Cada app tiene su `eas.json` con tres perfiles. El canal de EAS Update coincide con el perfil del binario. `runtimeVersion` usa la huella nativa: un cambio de Kotlin, de plugin o de dependencia nativa no entra por Update y pide un build nuevo.

| Perfil      | Binario                               | Quién lo instala              | Canal       |
| ----------- | ------------------------------------- | ----------------------------- | ----------- |
| development | APK interno y dev client              | Quien prueba el módulo nativo | development |
| preview     | APK interno en Android, ad hoc en iOS | El equipo, sin tienda         | preview     |
| production  | AAB y IPA de tienda                   | Play y App Store Connect      | production  |

`submit` de preview sube a la pista internal de Play como borrador y el IPA a TestFlight. `submit` de production sube a la pista production de Play, también como borrador. Publicar a todo el mundo queda en Play Console y en la revisión de App Store Connect.

Desde la raíz, con sesión de Expo (`npx eas-cli@28.2.0 login`):

```bash
bash scripts/eas.sh yolo-smart init
bash scripts/eas.sh yolo-smart build preview android
bash scripts/eas.sh yolo-smart update preview android
bash scripts/eas.sh yolo-smart submit preview android
```

`init` crea el proyecto en EAS y escribe la URL de updates. Sin eso, el build puede salir y el update no. El mismo orden vale para `yolo-drive` y `yolo-go`, y para `ios` o `all`.

En GitHub, el workflow **EAS** pide `EXPO_TOKEN` en los secrets del repo y dispara la misma acción.

El script no compila si `yolo-cars` no es la raíz git, porque el paquete que sube EAS tiene que incluir `packages/`. No agregues un `.git` dentro de las apps.
