import { router } from "expo-router";
import { Text, View } from "react-native";
import { Button, EmptyState, ListRow, useColors } from "@yolo/ui";
import { space, type as typeScale } from "@yolo/tokens";
import { useDriveSession } from "@/components/session";

export default function Vehiculo() {
  const color = useColors();
  const { driver, vehicle } = useDriveSession();
  const assigned = vehicle();

  if (!driver) {
    return (
      <View style={{ flex: 1, backgroundColor: color.bg }}>
        <EmptyState title="Todavía no hay sesión" body="Entrá con tu correo para ver el auto." />
      </View>
    );
  }

  if (!assigned) {
    return (
      <View style={{ flex: 1, backgroundColor: color.bg }}>
        <EmptyState
          title="Sin auto asignado"
          body="Cuando haya un vehículo en la cuenta, vas a ver la patente y los documentos."
        />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, padding: space[4], gap: space[4] }}>
      <Text style={{ color: color.text, fontSize: typeScale.lg.size, fontWeight: "600" }}>
        {assigned.label}
      </Text>
      <ListRow title="Patente" detail={assigned.plate} />
      <Button label="Ver documentos" onPress={() => router.push("/documentos")} />
    </View>
  );
}
