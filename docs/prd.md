# PRD — Yolo Cars

Producto propio de tres apps móviles. Este documento reúne los requisitos de **lo construido**. Lo que falta está en [Pendientes y límites](#pendientes-y-límites). La forma de armarlo está en `docs/rfc.md`.

## Problema

Tres personas necesitan tres apps distintas de una misma marca:

- Quien alquila un auto para trabajar quiere saber cuánto debe, qué documentos vencen y a quién llamar.
- Quien maneja para una plataforma quiere saber si una oferta de viaje le conviene.
- Quien necesita un auto por unos días quiere buscar, cotizar y reservar.

En este corte todo se demuestra sin banco, sin servidor y sin flota real.

## Producto

| App        | Paquete          | Scheme       | Para quién                                      |
| ---------- | ---------------- | ------------ | ----------------------------------------------- |
| Yolo Drive | `com.yolo.drive` | `yolo-drive` | Conductor con auto asignado, saldo y documentos |
| Yolo Smart | `com.yolo.smart` | `yolo-smart` | Conductor que compara una oferta con su meta    |
| Yolo Go    | `com.yolo.go`    | `yolo-go`    | Persona que busca, cotiza y reserva un auto     |

## Requisitos comunes

| Id   | Requisito                                                                                                      |
| ---- | -------------------------------------------------------------------------------------------------------------- |
| C-01 | Interfaz en español de Argentina, con voseo.                                                                   |
| C-02 | Montos en pesos, guardados y comparados como centavos enteros.                                                 |
| C-03 | Fechas de calendario en `America/Argentina/Buenos_Aires`. Los instantes se guardan en UTC.                     |
| C-04 | Las tres apps corren en Android, iOS y navegador. Las funciones que dependen de Android lo avisan.             |
| C-05 | Los datos viven en memoria. Recargar la app vuelve a las semillas.                                             |
| C-06 | Las pantallas sin sesión o sin datos muestran un estado vacío con la acción que corresponde.                   |
| C-07 | Ningún pago, alta, mensaje ni descarga sale del dispositivo. La pantalla lo dice cuando podría parecer que sí. |

## Marca y apariencia

| Id    | Requisito                                                                                                                                |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| UI-01 | Marca Yolo: amarillo `#F5C400` y negro `#111216`, tarjetas blancas muy redondeadas sobre fondo gris claro. Go suma un naranja `#F04E23`. |
| UI-02 | El nombre de cada app se escribe como texto. No hay logotipo.                                                                            |
| UI-03 | Títulos de Go en Bricolage Grotesque. Drive y Smart usan la fuente del sistema.                                                          |
| UI-04 | Drive tiene tema claro y oscuro, con un botón de luna en el inicio. Arranca en claro.                                                    |
| UI-05 | Smart arranca en oscuro. El tema se cambia en Ajustes.                                                                                   |
| UI-06 | Go sigue el tema del teléfono y tiene un interruptor en Cuenta.                                                                          |
| UI-07 | La elección de tema dura mientras la app sigue abierta.                                                                                  |
| UI-08 | Los autos se muestran como fotos recortadas sin fondo, incluidas en el repo, con sus créditos en `packages/ui/assets/cars/CREDITS.md`.   |

Los modelos de autos nombran vehículos reales del mercado para que la demo sea creíble. Las patentes son inventadas.

## Cuentas de demostración

Clave de Drive, Smart y Go: `papel-123`.

| App   | Correo          | Qué demuestra                                                |
| ----- | --------------- | ------------------------------------------------------------ |
| Drive | `mora@yolo.dev` | Saldo, auto, documentos y un pago que puede acreditarse      |
| Drive | `teo@yolo.dev`  | Saldo cero, sin auto ni kilómetros. Nombre largo a propósito |
| Drive | `ines@yolo.dev` | Cuenta bloqueada. No entra                                   |
| Smart | `lina@yolo.dev` | Verificada, sin historial y sin meta                         |
| Smart | `nora@yolo.dev` | Meta de $ 15.000 por hora y una decisión guardada            |
| Go    | `ada@yolo.dev`  | Perfil de Go. Hay una reserva semilla a su nombre            |

El alta de Smart se verifica con el código fijo `4821`.

## Yolo Drive

| Id   | Requisito                                                                                                                                                           |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D-01 | Ingreso con correo y contraseña en una hoja inferior. Muestra las cuentas de prueba y permite completar una.                                                        |
| D-02 | Una cuenta bloqueada ve el error y no llega al inicio.                                                                                                              |
| D-03 | Inicio: saludo, estado de la cuenta, auto asignado con foto y patente, saldo con botón Pagar, kilómetros de la semana, viajes contra la meta y ejecutivo de cuenta. |
| D-04 | Barra inferior: Inicio, Documentos, Garantía y Menú.                                                                                                                |
| D-05 | Documentos: vencimientos de VTV, GNC, tarjeta verde y seguro, con tono vigente, por vencer (15 días o menos), vencido o sin fecha.                                  |
| D-06 | Garantía: monto registrado o aviso de que no hay.                                                                                                                   |
| D-07 | Menú: cuenta corriente, contactos, actividad, viajes, vehículo, panel de demo y cerrar sesión.                                                                      |
| D-08 | Cuenta corriente: saldo, cantidad de movimientos y lista con estado Pendiente o Pagado.                                                                             |
| D-09 | Actividad: movimientos recientes, marcando los que vencen en 7 días.                                                                                                |
| D-10 | Contactos: siniestro, emergencia y asistencia mecánica. El chat es simulado.                                                                                        |
| D-11 | Pago: monto editable entre $ 100 y la deuda, hasta 2 decimales, y de 1 a 6 cuotas. Cada cuota extra suma 5 %.                                                       |
| D-12 | El intento arranca en curso. Solo el resultado exitoso baja el saldo y agrega un movimiento. Cancelado y fallido no lo tocan.                                       |
| D-13 | Repetir un intento con la misma clave devuelve el mismo, sin cobrar dos veces.                                                                                      |
| D-14 | Panel de demo: respuesta normal o lenta y forzar el fallo de la próxima acción, para ver los estados de carga y error.                                              |

## Yolo Smart

Hay dos cálculos y no se mezclan:

- **Neto** (viaje de ejemplo y oferta cargada): resta combustible, mantenimiento y comisión a la tarifa.
- **Bruto** (laboratorio): compara la tarifa leída contra la meta, sin costos.

| Id   | Requisito                                                                                                                               |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------- |
| S-01 | Ingreso con correo y clave. Hay además una biometría simulada, que lo aclara y entra como Nora.                                         |
| S-02 | Alta con nombre, apellido, género, celular, email, DNI y clave. Exige nombre, email y clave de 4 caracteres o más. Verifica con código. |
| S-03 | Meta: ganancia por hora o por kilómetro, con número grande, deslizador, pasos de suma y resta y cuatro valores rápidos.                 |
| S-04 | Viaje de ejemplo: cálculo neto de un viaje fijo contra la meta.                                                                         |
| S-05 | Cargar oferta: minutos, kilómetros y tarifa, con recogida, consumo, nafta, mantenimiento y comisión editables.                          |
| S-06 | Veredicto: alcanza o no alcanza la meta, con el desglose de costos y la ganancia.                                                       |
| S-07 | Historial de decisiones. Un viaje se puede marcar como cerrado.                                                                         |
| S-08 | Ajustes: tema, acceso al laboratorio y cerrar sesión.                                                                                   |
| S-09 | El laboratorio se abre desde Ajustes y desde el Panel de demo del ingreso.                                                              |

### Laboratorio (lectura de ofertas)

| Id   | Requisito                                                                                                                                |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| L-01 | Objetivo editable por km o por hora. Arranca en $ 450 por km. La recogida se puede incluir o excluir.                                    |
| L-02 | Muestra por separado captura, permiso del indicador, sesión y OCR.                                                                       |
| L-03 | Acciones: permitir indicador, confirmar que la página de prueba está abierta, iniciar análisis, detener y probar manualmente.            |
| L-04 | En Android, con development build, lee la pantalla de otra app tras un consentimiento en cada sesión y reconoce el texto en el teléfono. |
| L-05 | Muestra una ficha flotante sobre las demás apps, que no se puede tocar ni toma el foco.                                                  |
| L-06 | La sesión corre en un servicio en primer plano con notificación y botón Detener.                                                         |
| L-07 | Cumple o Por debajo se muestra tras dos lecturas iguales. Lectura incompleta se muestra enseguida. Sin oferta, la ficha se oculta.       |
| L-08 | Igualar la meta cuenta como Cumple. La recogida se suma una sola vez. Si la oferta ya trae un total, no se vuelve a sumar.               |
| L-09 | Diagnóstico: cifras leídas, edad de la lectura y latencias. No muestra ni guarda el texto reconocido ni las imágenes.                    |
| L-10 | En iOS, en Expo Go y en navegador explica el límite y deja el cálculo manual.                                                            |

Referencia: $ 6.000, 30 min y 12 km son $ 500/km y $ 12.000/h. Con meta de $ 450/km, Cumple. Con $ 7.200 pasa a $ 600/km y $ 14.400/h. Con $ 4.200 queda Por debajo. La línea «Ganancia del día» no es la tarifa.

La página de prueba `docs/smart-ofertas.html` trae siete escenarios, de la A a la G. El objetivo del laboratorio nunca toma resultados de esa página: solo ve píxeles.

## Yolo Go

| Id   | Requisito                                                                                                                  |
| ---- | -------------------------------------------------------------------------------------------------------------------------- |
| G-01 | Inicio: saludo, punto de retiro y devolución, fechas y botón Buscar autos.                                                 |
| G-02 | Si hay una reserva confirmada, aparece en el inicio con el auto, el punto, la fecha y accesos a la reserva.                |
| G-03 | Autos disponibles con filtro por grupo (Sedán, SUV Volkswagen, SUV Premium, Pickup) y marcador de guardado.                |
| G-04 | Mapa de puntos de alquiler con teselas públicas y acercamiento al punto elegido.                                           |
| G-05 | Resultados: ficha por auto con foto, asientos, valijas, transmisión, equipamiento, total y precio por día. Avisa sin cupo. |
| G-06 | Cobertura: Base incluida, Plus y Premium, con deducible, cargo por día y subtotal flotante.                                |
| G-07 | Adicionales: conductor, silla y mascota, con subtotal. Ofrece hablar con un asesor por correo de demo.                     |
| G-08 | Total con desglose. La cotización vale 15 minutos.                                                                         |
| G-09 | Forma de pago como etiqueta: tarjeta, transferencia o efectivo. No se pide el número de tarjeta.                           |
| G-10 | Titular: nombre, correo y aceptación de los requisitos.                                                                    |
| G-11 | Confirmación. Se rechaza si la cotización venció, no coincide con la búsqueda o no quedan unidades.                        |
| G-12 | Reservas: lista, detalle y cancelación, que libera el cupo.                                                                |
| G-13 | Ayuda: preguntas frecuentes, contacto y textos legales.                                                                    |
| G-14 | Cuenta: ingresar, registrarse, cerrar sesión y modo oscuro.                                                                |

### Catálogo

| Auto                             | Grupo          | Transmisión | Precio por día | Unidades |
| -------------------------------- | -------------- | ----------- | -------------- | -------- |
| Fiat Cronos Drive 1.3            | Sedán          | Manual      | $ 45.000       | 3        |
| Volkswagen Taos Highline         | SUV Volkswagen | Automática  | $ 62.000       | 2        |
| Toyota SW4 4x4                   | SUV Premium    | Automática  | $ 78.000       | 2        |
| Volkswagen Amarok Comfortline V6 | Pickup         | Automática  | $ 80.000       | 1        |
| Ford Ranger XLS V6 4x4           | Pickup         | Automática  | $ 84.000       | 2        |

| Cobertura | Cargo por día | Deducible |
| --------- | ------------- | --------- |
| Base      | Sin cargo     | $ 800.000 |
| Plus      | $ 4.500       | $ 200.000 |
| Premium   | $ 9.000       | $ 0       |

Adicionales por día: conductor $ 3.500, silla $ 1.500, mascota sin cargo. Puntos: Punto Norte, Paseo Centro, Punto Sur y Punto Oeste, en Buenos Aires.

## Criterios de aceptación

- Drive entra con Mora, rechaza a Inés y un pago exitoso descuenta una sola vez.
- El laboratorio marca Cumple y Por debajo en los casos de referencia, y cambia con la página sin tocar el código.
- El viaje de ejemplo usa el cálculo neto y no lee la página.
- Go no confirma con cotización vencida ni sin unidades, y cancelar libera el cupo.
- Las tres apps se ven bien en claro y en oscuro.
- Drive y Go no piden los permisos de captura de Smart.

## Pendientes y límites

- El icono de cada app y la pantalla de arranque siguen en azul `#1F4E9A`, anterior a la marca actual.
- La ficha flotante de Android usa los colores anteriores (papel y azul).
- La ficha y la captura no se ajustan al rotar el teléfono.
- El fondo del ingreso de Drive es una foto remota.
- Celular, DNI y género del alta de Smart no se guardan.
- El perfil de Go es aparte de las reservas: reservar no exige sesión.
- Las fechas iniciales de búsqueda en Go son fijas (10 y 11 de diciembre de 2026) y hay que cambiarlas si ya pasaron.
- En Go, las rutas `categoria`, `historial` y `sucursales` existen pero la navegación no las enlaza.
- El tema oscuro de Drive no tiene un diseño de referencia aprobado.

## Fuera de este corte

Servidor, identidad en la nube, biometría real, pagos reales, descarga de documentos, flota en vivo, captura en iOS, Live Activity, analítica, notificaciones push y publicación en las tiendas.
