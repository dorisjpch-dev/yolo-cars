import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";
import { Button, EmptyState, Money, StatusBadge, useColors } from "@yolo/ui";
import { space, type as typeScale } from "@yolo/tokens";
import { formatWhen, useGoBooking } from "@/components/booking";

export default function Reserva() {
  const color = useColors();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { reservations, catalog, cancel } = useGoBooking();
  const reservation = reservations.find((item) => item.id === id);
  const [busy, setBusy] = useState(false);

  if (!reservation) {
    return (
      <View style={{ flex: 1, backgroundColor: color.bg }}>
        <EmptyState title="No está esta reserva" body="Elegila desde el historial." />
      </View>
    );
  }

  const current = reservation;
  const category =
    catalog.find((item) => item.id === current.categoryId)?.name ?? current.categoryId;

  async function cancelThis() {
    setBusy(true);
    await new Promise((resolve) => setTimeout(resolve, 400));
    cancel(current.id);
    setBusy(false);
  }

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, padding: space[4], gap: space[4] }}>
      <StatusBadge
        label={current.status === "confirmed" ? "Confirmada" : "Cancelada"}
        tone={current.status === "confirmed" ? "success" : "warning"}
      />
      <Text style={{ color: color.text, fontSize: typeScale.lg.size, fontWeight: "600" }}>
        {category}
      </Text>
      <Text style={{ color: color.text, fontSize: typeScale.base.size }}>{current.holderName}</Text>
      <Text style={{ color: color.textMuted, fontSize: typeScale.sm.size }}>
        {formatWhen(current.pickupAt)} a {formatWhen(current.returnAt)}
      </Text>
      <Money cents={current.totalCents} kind="total" />
      {current.status === "confirmed" ? (
        <>
          <Text style={{ color: color.textMuted, fontSize: typeScale.sm.size }}>
            Cancelar libera el cupo. Si no retirás el auto, la reserva no se usa.
          </Text>
          <Button
            label="Cancelar reserva"
            variant="danger"
            loading={busy}
            onPress={() => void cancelThis()}
          />
        </>
      ) : (
        <Text style={{ color: color.textMuted, fontSize: typeScale.sm.size }}>
          Esta reserva ya está cancelada y liberó el cupo.
        </Text>
      )}
      <Button label="Volver al historial" variant="secondary" onPress={() => router.back()} />
    </View>
  );
}
