import { router } from "expo-router";
import { Text, View } from "react-native";
import { Button, EmptyState, ErrorState, Money, StatusBadge, useColors } from "@yolo/ui";
import { space, type as typeScale } from "@yolo/tokens";
import { formatWhen, useGoBooking } from "@/components/booking";

export default function Confirmada() {
  const color = useColors();
  const { outcome, reservations, branches } = useGoBooking();
  const reservation = reservations.find((item) => outcome?.ok && item.id === outcome.reservationId);

  if (!outcome) {
    return (
      <View style={{ flex: 1, backgroundColor: color.bg }}>
        <EmptyState
          title="No hay una reserva nueva"
          body="Confirmá los datos del titular para ver el resultado."
        />
      </View>
    );
  }

  if (!outcome.ok) {
    return (
      <View style={{ flex: 1, backgroundColor: color.bg }}>
        <ErrorState
          title={
            outcome.error === "cotizacion"
              ? "La cotización venció"
              : "Esa categoría ya no tiene cupo"
          }
          body={
            outcome.error === "cotizacion"
              ? "Pasaron 15 minutos desde el total. Volvé a calcular para confirmar la reserva."
              : "Otra reserva confirmada ocupa las unidades de este rango. Elegí otra categoría o cambiá las fechas."
          }
          onRetry={() => router.replace(outcome.error === "cotizacion" ? "/total" : "/resultados")}
        />
      </View>
    );
  }

  if (!reservation) {
    return (
      <View style={{ flex: 1, backgroundColor: color.bg }}>
        <EmptyState
          title="No encontramos la reserva"
          body="Volvé al historial para ver las que quedaron guardadas."
        />
      </View>
    );
  }

  const pickup =
    branches.find((item) => item.id === reservation.pickupBranchId)?.name ?? "Punto de retiro";
  const dropoff =
    branches.find((item) => item.id === reservation.returnBranchId)?.name ?? "Punto de devolución";

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, padding: space[4], gap: space[4] }}>
      <StatusBadge label="Confirmada" tone="success" />
      <Text style={{ color: color.text, fontSize: typeScale.lg.size, fontWeight: "600" }}>
        {reservation.holderName}
      </Text>
      <Text style={{ color: color.textMuted, fontSize: typeScale.sm.size }}>
        {pickup} → {dropoff}. {formatWhen(reservation.pickupAt)} a{" "}
        {formatWhen(reservation.returnAt)}
      </Text>
      <Money cents={reservation.totalCents} kind="total" />
      <Button
        label="Ver en el historial"
        onPress={() => router.push({ pathname: "/reserva", params: { id: reservation.id } })}
      />
      <Button label="Nueva búsqueda" variant="secondary" onPress={() => router.replace("/")} />
    </View>
  );
}
