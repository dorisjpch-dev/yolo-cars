---
name: yolo-rebuild
description: >-
  Rebuilds the Yolo Cars monorepo (Yolo Drive, Yolo Smart, Yolo Go) from
  docs/prd.md, docs/rfc.md and docs/plan.md. Use when the user asks to rebuild, recreate, or
  implement Yolo Cars, yolo-drive, yolo-smart, yolo-go, or ticket YC-1.
---

# Reconstruir Yolo Cars

Leé `docs/prd.md`, `docs/rfc.md` y `docs/plan.md` antes de escribir código. El PRD y el RFC son la especificación. El plan es el trabajo. `docs/ticket.md` solo nombra ese plan como YC-1.

## Orden

Seguí las fases de `docs/plan.md` y no pases a la siguiente si falla su comprobación.

1. Workspace y apps. Un solo git en la raíz. Instalación aislada de pnpm, sin `.npmrc`.
2. Dominio en `mock-client`, con sus tests. Skill `yolo-domain`.
3. Tokens, `@yolo/ui` y fotos. Skill `yolo-ui`.
4. Drive, Go y Smart, con pantallas en español.
5. Módulo `apps/yolo-smart/native-assistant`. Skill `yolo-smart-capture`.
6. Contratos OpenAPI del mock, sin servidor.

## Reglas

- Marca Yolo: amarillo y negro, con naranja en Go. Sin logotipo.
- Centavos enteros. $ 450/km son 45.000 centavos por kilómetro.
- El laboratorio bruto y el viaje neto son cálculos y pantallas distintas.
- Drive y Go no importan `native-assistant`.
- No inventes pagos reales, biometría, flota ni captura de iOS.
- Las fotos tienen licencia libre y crédito. No uses logotipos, textos ni imágenes de otra empresa de alquiler.
- No hagas commits sin que te los pidan.

## Cierre

Corré `pnpm check` y `pnpm format:check` desde la raíz. Si tocaste Kotlin, corré los tests de `OfferEngine`. Comprobá el caso de $ 6.000 y el de $ 7.200.
