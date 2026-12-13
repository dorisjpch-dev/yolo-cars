# Smart en Android · prueba de captura entre aplicaciones

Implementá esta funcionalidad en mi demo existente. Primero inspeccioná el repositorio, sus instrucciones, el gestor de paquetes, las versiones de Expo y React Native, la navegación y el motor de rentabilidad. Usá los nombres reales del proyecto, aunque la demo se llame Yolo. Reutilizá el formulario y el cálculo actuales. Entregá código integrado, instrucciones exactas para ejecutar y evidencia de las pruebas realizadas.

## Resultado que quiero mostrar

Con dos aplicaciones visibles por turnos en un teléfono Android, quiero iniciar Smart, cambiar al navegador y ver una tarjeta flotante que se actualiza al cambiar la oferta ficticia de la página local `smart-ofertas.html`. Solo el usuario decide qué hacer con la oferta. El navegador es una fuente visual de prueba independiente. Smart solo recibe píxeles mediante la sesión de Android que autorizó el usuario. No pases datos desde el HTML mediante DOM, URL, JavaScript, intents, portapapeles, archivos compartidos, red ni identificadores de escenario. Los resultados de la tabla inferior son oráculos de prueba y nunca deben alimentar el cálculo.

Si el proyecto actual es exclusivamente web, mantené esa demo y agregá una app compañera Android en un proyecto aislado de Expo con un módulo local Kotlin. Si ya existe una app móvil, agregá la ruta «Laboratorio Smart» detrás de una bandera de desarrollo. Encapsulá el código nativo en Smart. Driver, GO e iOS deben compilar sin importar módulos Android ni heredar permisos de captura.

## 1. Pantalla Laboratorio Smart

- Permitir elegir un objetivo de ingreso bruto en ARS por hora o por km. Usar $450/km como valor inicial. Mostrar si se incluye la recogida. Para esta prueba, incluirla una sola vez.
- Presentar el estado real de cada capacidad por separado. Mostrar si hay soporte de captura, permiso de superposición, sesión activa y OCR disponible. Mostrar acciones «Permitir indicador», «Iniciar análisis», «Detener» y «Probar manualmente».
- Incluir un diagnóstico local de desarrollo con campos normalizados, edad de la última oferta, latencia de OCR y latencia hasta mostrar el resultado. Evitar texto reconocido crudo, imágenes, direcciones e identificadores personales.
- Mantener disponible el ingreso manual si la persona deniega permisos. En una compilación sin soporte nativo, identificar la limitación explícitamente y conservar el modo manual.
- Antes de iniciar, explicar qué se captura, que se procesa localmente y cómo detenerlo. Pedir que se abra el HTML de prueba en el navegador antes de elegirlo en el selector. Usar una pestaña de laboratorio con contenido ficticio.

## 2. Captura Android real

1. Crear un módulo Kotlin usando Expo Modules API y configurar el manifiesto mediante config plugin o el mecanismo nativo que ya use el repo. Incluir INTERNET solo si el proyecto ya lo necesita. El OCR de la demo debe funcionar sin conexión con el modelo latino de ML Kit incorporado.
2. Declarar SYSTEM_ALERT_WINDOW, FOREGROUND_SERVICE y, cuando corresponda, FOREGROUND_SERVICE_MEDIA_PROJECTION. Servicio no exportado de tipo mediaProjection. Comprobar Settings.canDrawOverlays y pedir al usuario el acceso especial de superposición desde Ajustes. Revalidarlo al volver.
3. Desde una actividad visible, iniciar el selector con MediaProjectionManager.createScreenCaptureIntent(). En equipos compatibles, elegir compartir solo el navegador de prueba. Pedir consentimiento para cada sesión. Si se cancela, volver al estado inactivo.
4. Tras el consentimiento, arrancar el servicio de primer plano y llamar a startForeground con su tipo y una notificación persistente con acción Detener. Obtener MediaProjection dentro del servicio, registrar MediaProjection.Callback antes de crear el VirtualDisplay. Una sesión usa una única instancia y un único createVirtualDisplay. Al rotar o cambiar dimensiones, redimensionar y reemplazar la superficie según corresponda.
5. Usar ImageReader y acquireLatestImage. Procesar un solo OCR a la vez, descartar frames atrasados y cerrar cada Image en finally. Al convertir RGBA a Bitmap respetar pixelStride, rowStride, recorte y orientación. Conservar la copia de trabajo hasta que ML Kit termine. Iniciar con 2–4 lecturas/s y medir.
6. Ejecutar el procesamiento local en el servicio mientras el navegador está delante. Evitar depender de temporizadores JS o de que el componente React esté montado. Si la implementación del cálculo se replica en Kotlin, exigir los mismos vectores de prueba que en TypeScript.
7. En onStop, al revocar, al bloquearse la sesión o al detener, retirar la ventana, invalidar resultados pendientes, liberar lector, pantalla virtual, reconocedor y recursos de captura, retirar la notificación y finalizar el servicio. Hacer el cierre idempotente. Para reanudar, arrancar una sesión nueva con consentimiento.

## 3. Lectura y decisión

- Localizar una tarjeta con el encabezado OFERTA DEMO y las etiquetas Tarifa, Recogida y Viaje. Usar posición y contexto de cada campo. El importe de «Ganancia del día» es un distractor. La letra del escenario solo identifica la muestra para el presentador.
- Parsear ARS con separador de miles y coma decimal. Representar dinero en centavos, distancia en metros y duración en segundos. Diferenciar cero explícito de campo ausente. Rechazar datos ambiguos, unidades inválidas y denominador cero.
- Calcular tarifa por km e ingreso por hora usando tiempo y distancia de recogida más los del viaje. Comparar sin redondear. La igualdad cumple el objetivo. Si la oferta ya expresa totales, no volver a sumar la recogida. El modo de la demo mide ingresos brutos.
- Deduplicar ofertas idénticas por campos y sesión. Si la tarjeta desaparece o cambia, invalidar el resultado anterior. Exigir dos lecturas estables antes de recomendar. Agregar caducidad y descartar resultados tardíos de otra sesión.
- Mostrar una tarjeta pequeña de WindowManager con TYPE_APPLICATION_OVERLAY, fuera del área analizada y sin bloquear controles. Ubicarla en la franja superior reservada. Incluir texto «Cumple» o «Por debajo», importe por km, importe por hora y objetivo. Ante falta de campos, mostrar «Lectura incompleta» y ante ausencia de oferta ocultar el resultado. Evitar que el OCR vuelva a leer su propio indicador. Si el sistema impide la captura o la ventana, respetarlo y ofrecer modo manual.
- Prohibir persistir o subir imágenes y texto OCR. La demo opera solo con la tarjeta sintética y con una sesión iniciada por el usuario. No automatizar acciones en otra app.

## 4. Comprobación en el teléfono

Abrir el HTML en el navegador. Si el teléfono no abre archivos locales, servir solo la carpeta de prueba desde la computadora con `python3 -m http.server 8080 --bind 127.0.0.1`. Con un Android conectado mediante USB y depuración autorizada, ejecutar `adb reverse tcp:8080 tcp:8080` y abrir `http://127.0.0.1:8080/smart-ofertas.html` en Chrome del teléfono. Después de la prueba, ejecutar `adb reverse --remove tcp:8080`.

En Smart, establecer $450/km y habilitar el indicador. Iniciar captura y elegir el navegador de prueba. Pasar al navegador y recorrer los escenarios con Siguiente o Auto. Verificar que Smart continúa funcionando en segundo plano.

| Caso | Minutos totales |      Km totales | ARS/km |  ARS/h | Resultado esperado                           |
| ---- | --------------: | --------------: | -----: | -----: | -------------------------------------------- |
| A    |              30 |              12 |    500 | 12.000 | Cumple                                       |
| B    |              30 |              12 |    300 |  7.200 | Por debajo                                   |
| C    |              30 |              12 |    450 | 10.800 | Cumple por igualdad                          |
| D    |              30 | Falta distancia |      — |      — | Lectura incompleta, borrar el valor anterior |
| E    |              30 |              12 |    350 |  8.400 | Ignorar $35.000 de acumulado                 |
| F    |              20 |             7,5 |    600 | 13.500 | Interpretar correctamente la coma decimal    |
| G    |               — |               — |      — |      — | Ocultar el resultado                         |

Cambiar también la tarifa de A en una copia del HTML a $ 7.200, sin modificar Smart. Debe mostrar $600/km y $14.400/h. Esta prueba detecta una integración que responde con valores precargados.

## 5. Pruebas y entrega

- Ejecutar pruebas unitarias del parser, cálculo y estados en Kotlin y TypeScript. Probar con capturas sintéticas para verificar el OCR real aparte de las pruebas de texto. Repetir en Android físico con rotación, permisos denegados y revocados, modo avión con binario autónomo, bloqueo, cierre y reinicio. Verificar que no quede análisis activo al terminar.
- Medir latencia desde fotograma válido hasta resultado visible. Meta inicial de p95 ≤ 1 s, indicando dispositivo, versión, muestras y ofertas omitidas. Los siete casos son una prueba funcional y no demuestran precisión en producción.
- Usar un development build que incluya Kotlin, o un APK de prueba autónomo. Expo Go y una actualización OTA por sí solos no incorporan el nuevo módulo. Entregar comandos ajustados al proyecto y detallar qué se pudo compilar y ejecutar. Distinguir pruebas automatizadas, simuladas y pendientes de teléfono físico.
- Mantener la fuente de oferta desacoplada del motor. Para otra plataforma se requiere validar acceso permitido, disponibilidad de datos de la oferta antes de aceptarla y compatibilidad con la presentación del resultado. Un proveedor autorizado podría entregar los mismos campos normalizados sin OCR.

## Referencias de implementación

- [Android · MediaProjection](https://developer.android.com/media/grow/media-projection)
- [Android · servicio de primer plano](https://developer.android.com/develop/background-work/services/fgs/service-types#media-projection)
- [Android · permiso de ventana flotante](https://developer.android.com/reference/android/Manifest.permission#SYSTEM_ALERT_WINDOW)
- [ML Kit · reconocimiento de texto](https://developers.google.com/ml-kit/vision/text-recognition/v2/android)
- [Expo · módulos y config plugins](https://docs.expo.dev/modules/config-plugin-and-native-module-tutorial/)
- [Uber · alcance de la API de conductores](https://developer.uber.com/docs/drivers/guides/scopes)
