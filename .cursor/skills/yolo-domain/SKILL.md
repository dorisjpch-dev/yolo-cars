---
name: yolo-domain
description: >-
  Implements Yolo Cars money, quotes, the in-memory store, and the gross and
  net trip formulas. Use when editing packages/mock-client, evaluateGross,
  evaluateTrip, createStore, quotes, reservations, or Drive, Smart, or Go
  session data.
---

# Dominio Yolo

La especificación está en `docs/rfc.md`, sección Fórmulas, y las semillas en `docs/prd.md`. Este skill fija lo que suele implementarse mal.

## Dinero

Todo monto persistido o comparado es un entero de centavos de ARS. Mostrar pesos es dividir por 100 al renderizar. $ 450 por km = `45_000` centavos por km. $ 15.000 por hora = `1_500_000` centavos por hora.

## Bruto y neto

`evaluateGross` decide sin redondear:

- por km: `fareCents * 1000 >= targetCents * metros`
- por hora: `fareCents * 3600 >= targetCents * segundos`

La cifra visible sí usa redondeo. Igualdad es Cumple.

`evaluateTrip` resta combustible, mantenimiento y comisión, y redondea la tasa antes de comparar. No lo uses en el laboratorio.

La recogida del bruto se suma una vez. Si el texto ya es un total de viaje, la recogida queda en 0.

## Parser

Asociá etiqueta y valor por solape vertical de al menos 0,45 o por la caja de debajo, con hueco máximo `max(80, 2,5 * alto)`. Ignorá “viaje de prueba” y “ganancia del día”. Un guion no es un cero.

Emití Cumple o Por debajo solo tras dos lecturas con la misma clave `tarifa:metros:segundos`. Incompleta y oculta salen enseguida y borran esa clave.

## Store

Un solo `createStore()` por app. Clave de Drive y Go: `papel-123`. Inés está bloqueada. El código de alta de Smart es `4821`.

`startPayment` con la misma clave de idempotencia devuelve el mismo intento. `completePayment` solo resta el saldo en `succeeded`.

`issueQuote` vence a los 15 minutos. `createReservation` rechaza cotización vencida, datos distintos y stock agotado de la categoría.

## Catálogo de Go

La lógica usa el `id` de la categoría (`compacto`, `familiar`, `suv`, `unico`, `ranger`). `name` es el modelo visible y `group` el filtro. `unico` tiene una sola unidad y sirve para probar el stock agotado. La tabla está en `docs/prd.md`.

## Pruebas

Cubrí las ofertas A–G, el cambio de tarifa a $ 7.200, el total que no re-suma la recogida, el cero distinto del guion, y las dos lecturas estables. Los números esperados viven en los tests, no como constantes dentro del motor.
