# Plan de trabajo — Yolo Cars (YC-1)

El PRD dice qué es el producto. El RFC dice cómo está armado. Este plan es el orden de trabajo que lleva de una carpeta vacía a este monorepo. Cada fase termina con una comprobación. No se pasa a la siguiente si falla.

Los identificadores (D-03, L-04) son los requisitos del PRD.

## Fase 1 — Monorepo

1. Repositorio git en `yolo-cars` y workspace pnpm 10.20.0 con `apps/*` y `packages/*`.
2. `tsconfig.base.json`, ESLint, Prettier, Jest, Husky y los scripts de la raíz.
3. Paquetes vacíos `@yolo/tokens`, `@yolo/ui` y `@yolo/mock-client`.
4. Tres apps Expo con expo-router, schemes y bundles del PRD. Sin `.git` propio.

**Comprobación:** `pnpm install` y `pnpm check` terminan sin errores.

## Fase 2 — Dominio

1. Fórmulas y `createStore` con las semillas del PRD.
2. Parser y `evaluateGross`, con los siete escenarios.
3. Contratos en `contracts/` y el test que los compara con el mock.

**Comprobación:** `pnpm test` cubre cuotas, saldo una sola vez, cotización vencida, stock y los escenarios A–G.

## Fase 3 — Sistema visual

1. Tokens claros y oscuros (UI-01).
2. `ThemeRoot`, `useColors` y los componentes compartidos.
3. Fotos recortadas de autos con sus créditos (UI-08).

**Comprobación:** un componente cambia de tema sin colores fijos.

## Fase 4 — Drive

1. Ingreso y sesión (D-01, D-02).
2. Inicio y barra inferior (D-03, D-04).
3. Documentos, garantía y menú (D-05 a D-07).
4. Cuenta, actividad y contactos (D-08 a D-10).
5. Pago (D-11 a D-13) y panel de demo (D-14).

**Comprobación:** entra Mora, se rechaza a Inés, un pago exitoso descuenta una vez, y todo se ve en claro y oscuro.

## Fase 5 — Go

1. Inicio, mapa y reserva destacada (G-01 a G-04).
2. Resultados, cobertura, adicionales y total (G-05 a G-08).
3. Pago, titular, confirmación y reservas (G-09 a G-12).
4. Ayuda, cuenta y tema (G-13, G-14, UI-06).

**Comprobación:** se reserva y se cancela un auto. Sin unidades o con la cotización vencida no confirma.

## Fase 6 — Smart

1. Ingreso y alta (S-01, S-02).
2. Meta, viaje de ejemplo, oferta, veredicto e historial (S-03 a S-07).
3. Ajustes y laboratorio manual (S-08, S-09, L-01, L-10).

**Comprobación:** el viaje de ejemplo usa el cálculo neto y el laboratorio manual da los casos de referencia.

## Fase 7 — Captura en Android

1. Módulo `native-assistant` con su plugin de configuración.
2. Permisos, servicio en primer plano y consentimiento (L-02 a L-04, L-06).
3. OCR, parser en Kotlin y ficha flotante (L-05, L-07 a L-09).

**Comprobación:**

```bash
pnpm --filter yolo-smart exec expo run:android --port 8081
cd docs && python3 -m http.server 8080 --bind 127.0.0.1   # en otra terminal
adb reverse tcp:8080 tcp:8080                              # en una tercera
```

Con la página abierta en Chrome del emulador y la sesión iniciada, $ 6.000 marca Cumple, $ 4.200 Por debajo, y cambiar la tarifa cambia la ficha. Los tests de `OfferEngine` pasan. El paso a paso está en el README.

## Fase 8 — Entrega

1. `eas.json` por app, `scripts/eas.sh` y el workflow.
2. README con cómo levantar cada app en navegador, Android e iOS.

**Comprobación:** cada app abre en las plataformas del README.

## Estado

Las fases 1 a 8 están construidas, con estas salvedades:

| Qué                                | Estado                                                     |
| ---------------------------------- | ---------------------------------------------------------- |
| Primer commit del repositorio raíz | Pendiente                                                  |
| Revisión visual                    | Hecha en navegador. Falta repasarla en teléfono o emulador |
| Captura de extremo a extremo       | Hay que repetirla tras el cambio de apariencia             |
| Iconos, arranque y ficha flotante  | Siguen con los colores anteriores                          |
| Proyectos en EAS y envío a tiendas | No realizado. Pide sesión de Expo y credenciales           |

## Siguiente trabajo

1. Probar en dispositivo y hacer el primer commit.
2. Pasar iconos, arranque y ficha flotante a la marca actual.
3. Fechas iniciales de Go relativas al día de hoy.
4. Enlazar o quitar las rutas de Go sin acceso.

## Fuera de este plan

Lo que el PRD lista como fuera del corte.
