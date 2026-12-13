import { Link } from "expo-router";
import { Text, View } from "react-native";
import { Button, ListRow, StatusBadge, useColors } from "@yolo/ui";
import { space, type as typeScale } from "@yolo/tokens";
import { useDriveSession } from "@/components/session";

export default function Demo() {
  const color = useColors();
  const { pace, setPace, armed, armFailure } = useDriveSession();

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, padding: space[4], gap: space[4] }}>
      <Text style={{ color: color.text, fontSize: typeScale.lg.size, fontWeight: "600" }}>
        Demo
      </Text>
      <Text style={{ color: color.textMuted, fontSize: typeScale.sm.size }}>
        Estas opciones cambian el ingreso, la cuenta, los viajes y el pago. No hay un servidor
        detrás.
      </Text>
      <ListRow
        title="Respuesta normal"
        detail="400 ms"
        selected={pace === "normal"}
        onPress={() => setPace("normal")}
      />
      <ListRow
        title="Respuesta lenta"
        detail="1,4 s"
        selected={pace === "lenta"}
        onPress={() => setPace("lenta")}
      />
      <Button label="Fallar la próxima acción" variant="secondary" onPress={armFailure} />
      {armed ? <StatusBadge label="La próxima acción va a fallar" tone="warning" /> : null}
      <Link href="/vehiculo" style={{ color: color.accentDrive, fontSize: typeScale.base.size }}>
        Abrir vehículo
      </Link>
      <Text style={{ color: color.textMuted, fontSize: typeScale.xs.size }}>
        El esquema yolo-drive abre la misma sección, por ejemplo yolo-drive://vehiculo.
      </Text>
    </View>
  );
}
