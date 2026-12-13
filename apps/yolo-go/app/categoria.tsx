import { router } from "expo-router";
import { Text, View } from "react-native";
import { Button, EmptyState, Money, useColors } from "@yolo/ui";
import { space, type as typeScale } from "@yolo/tokens";
import { useGoBooking } from "@/components/booking";

export default function Categoria() {
  const color = useColors();
  const { categories, categoryId } = useGoBooking();
  const category = categories.find((item) => item.id === categoryId);

  if (!category) {
    return (
      <View style={{ flex: 1, backgroundColor: color.bg }}>
        <EmptyState
          title="Falta la categoría"
          body="Elegí una categoría con cupo en los resultados."
        />
        <View style={{ padding: space[4] }}>
          <Button label="Ver resultados" onPress={() => router.replace("/resultados")} />
        </View>
      </View>
    );
  }

  const transmission = category.transmission === "automatic" ? "Automática" : "Manual";

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, padding: space[4], gap: space[4] }}>
      <Text style={{ color: color.text, fontSize: typeScale.lg.size, fontWeight: "600" }}>
        {category.name}
      </Text>
      <Text style={{ color: color.textMuted, fontSize: typeScale.sm.size }}>
        {category.seats} asientos · {transmission} · {category.available} libres
      </Text>
      <Text style={{ color: color.textMuted, fontSize: typeScale.sm.size }}>Tarifa diaria</Text>
      <Money cents={category.dailyRateCents} kind="saldo" />
      <Button label="Elegir cobertura" onPress={() => router.push("/cobertura")} />
    </View>
  );
}
