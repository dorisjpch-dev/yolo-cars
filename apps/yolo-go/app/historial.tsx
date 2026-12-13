import { router } from "expo-router";
import { ScrollView } from "react-native";
import { EmptyState, ListRow, useColors } from "@yolo/ui";

import { formatWhen, useGoBooking } from "@/components/booking";

export default function Historial() {
  const color = useColors();
  const { reservations, catalog } = useGoBooking();

  if (reservations.length === 0) {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: color.bg }}>
        <EmptyState title="Sin reservas" body="Cuando confirmes una, va a aparecer acá." />
      </ScrollView>
    );
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.bg }}>
      {reservations.map((reservation) => {
        const category = catalog.find((item) => item.id === reservation.categoryId);
        const name = category?.name ?? reservation.categoryId;
        return (
          <ListRow
            key={reservation.id}
            title={`${name} · ${reservation.status === "confirmed" ? "Confirmada" : "Cancelada"}`}
            detail={`${reservation.holderName}. ${formatWhen(reservation.pickupAt)}`}
            onPress={() => router.push({ pathname: "/reserva", params: { id: reservation.id } })}
          />
        );
      })}
    </ScrollView>
  );
}
