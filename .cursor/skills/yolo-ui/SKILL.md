---
name: yolo-ui
description: >-
  Styles Yolo Cars screens: brand tokens, light and dark themes, shared
  components and car photos. Use when creating or changing any screen or
  component in yolo-drive, yolo-go, yolo-smart, packages/ui or
  packages/tokens, or when adding a car to the catalogue.
---

# Interfaz de Yolo

La especificación está en `docs/rfc.md`, sección Tema y componentes, y los requisitos en `docs/prd.md`, sección Marca y apariencia.

## Color

Amarillo `#F5C400` y negro `#111216`. Go suma naranja `#F04E23`. Todo color sale de `packages/tokens`.

En Drive y Go, dentro del componente: `const color = useColors();`. En Smart: `const { palette } = useSmartTheme();`.

Un estilo declarado fuera del componente que use color es una función: `const card = (color: Palette) => ({ … })`, y se llama `card(color)`. No importes `color` fijo en una pantalla ni escribas hexadecimales: rompe el tema oscuro.

Sobre amarillo, el texto usa `onAccent`, `onAccentMuted` u `onAccentDanger`, también en oscuro.

Si falta un color, agregalo en `color` y en `colorDark` a la vez.

## Componentes

Usá los de `@yolo/ui` antes de crear otro. El cromo propio de una app va en su `components/`. Radios grandes: tarjetas de 20 a 24, botones en píldora en Go. Los títulos grandes de Go usan `displayFont`.

## Autos

`CarPhoto` recibe una clave `car:<modelo>`. Para sumar uno: foto con licencia libre, fondo recortado, autor y licencia en `packages/ui/assets/cars/CREDITS.md`, clave en `packages/ui/src/cars.tsx` y dato en `mock-client`.

## Cierre

`pnpm check` y `pnpm format:check`. Mirá la pantalla en claro y en oscuro.
