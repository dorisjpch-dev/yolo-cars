import { ScrollView, View } from "react-native";
import { EmptyState, ListRow, StatusBadge, useColors } from "@yolo/ui";
import { space } from "@yolo/tokens";
import { useDriveSession } from "@/components/session";

function pesos(cents: number) {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" }).format(cents / 100);
}

export default function Actividad() {
  const color = useColors();
  const { driver, ledger } = useDriveSession();
  const entries = ledger();

  if (!driver || entries.length === 0) {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: color.bg }}>
        <EmptyState
          title="Sin actividad"
          body="Los movimientos recientes de la cuenta van a aparecer acá."
        />
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: color.bg }}
      contentContainerStyle={{ paddingVertical: space[4], gap: space[3] }}
    >
      {entries.map((entry) => (
        <View key={entry.id} style={{ gap: space[2] }}>
          <ListRow
            title={entry.concept}
            detail={`${pesos(entry.amountCents)}${entry.dueOn ? ` · vence ${entry.dueOn}` : ""}`}
          />
          {entry.dueSoon ? (
            <View style={{ paddingHorizontal: space[4] }}>
              <StatusBadge label="Vence pronto" tone="warning" />
            </View>
          ) : null}
        </View>
      ))}
    </ScrollView>
  );
}
