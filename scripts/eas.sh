#!/usr/bin/env bash
# Opera EAS para una app del monorepo.
# Uso: scripts/eas.sh <yolo-drive|yolo-smart|yolo-go> <init|build|update|submit> [development|preview|production] [all|android|ios]
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
APP="${1:-}"
ACTION="${2:-}"
PROFILE="${3:-preview}"
PLATFORM="${4:-all}"

case "$APP" in
  yolo-drive | yolo-smart | yolo-go) ;;
  *)
    echo "Uso: scripts/eas.sh <yolo-drive|yolo-smart|yolo-go> <init|build|update|submit> [development|preview|production] [all|android|ios]"
    exit 1
    ;;
esac

case "$ACTION" in
  init | build | update | submit) ;;
  *)
    echo "Acción desconocida: $ACTION"
    exit 1
    ;;
esac

case "$PROFILE" in
  development | preview | production) ;;
  *)
    echo "Perfil desconocido: $PROFILE"
    exit 1
    ;;
esac

if [ "$ACTION" = "submit" ] && [ "$PROFILE" = "development" ]; then
  echo "El perfil development no se envía a las tiendas. Usá preview o production."
  exit 1
fi

if ! git -C "$ROOT" rev-parse --show-toplevel >/dev/null 2>&1; then
  echo "yolo-cars no es un repositorio git. EAS empaqueta la raíz git que encuentra."
  echo "La raíz del repo tiene que ser $ROOT para que el build incluya packages/."
  exit 1
fi

TOP="$(git -C "$ROOT" rev-parse --show-toplevel)"
if [ "$TOP" != "$ROOT" ]; then
  echo "La raíz git es $TOP. Tiene que ser $ROOT para que el build lleve ui, tokens y mock-client."
  exit 1
fi

cd "$ROOT/apps/$APP"

ARGS=(npx --yes eas-cli@28.2.0)
NON=()
if [ -n "${EXPO_TOKEN:-}" ] || [ -n "${CI:-}" ]; then
  NON=(--non-interactive)
fi

case "$ACTION" in
  init)
    "${ARGS[@]}" init "${NON[@]}"
    "${ARGS[@]}" update:configure "${NON[@]}"
    ;;
  build)
    "${ARGS[@]}" build --profile "$PROFILE" --platform "$PLATFORM" "${NON[@]}"
    ;;
  update)
    UPDATE=(update --channel "$PROFILE" "${NON[@]}")
    if [ "$PLATFORM" != "all" ]; then
      UPDATE+=(--platform "$PLATFORM")
    fi
    "${ARGS[@]}" "${UPDATE[@]}"
    ;;
  submit)
    "${ARGS[@]}" submit --profile "$PROFILE" --platform "$PLATFORM" --latest "${NON[@]}"
    ;;
esac
