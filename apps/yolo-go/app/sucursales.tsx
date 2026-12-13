import { ScrollView, Text } from "react-native";
import { ListRow, useColors } from "@yolo/ui";
import { space, type as typeScale } from "@yolo/tokens";
import { useGoBooking } from "@/components/booking";

export default function Sucursales() {
  const color = useColors();
  const { branches } = useGoBooking();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: color.bg }}
      contentContainerStyle={{ paddingVertical: space[4], gap: space[2] }}
    >
      <Text
        style={{ color: color.textMuted, fontSize: typeScale.sm.size, paddingHorizontal: space[4] }}
      >
        Puntos de retiro y devolución. Los nombres son de Yolo.
      </Text>
      {branches.map((branch) => (
        <ListRow
          key={branch.id}
          title={`${branch.name} · ${branch.city}`}
          detail={`${branch.address}. ${branch.hours}.`}
        />
      ))}
    </ScrollView>
  );
}
