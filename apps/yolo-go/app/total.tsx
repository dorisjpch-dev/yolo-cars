import { router } from "expo-router";
import { Text, View } from "react-native";
import { Button, EmptyState, QuoteBreakdown, useColors } from "@yolo/ui";
import { space, type as typeScale } from "@yolo/tokens";
import { useGoBooking } from "@/components/booking";

export default function Total() {
  const color = useColors();
  const booking = useGoBooking();
  const quote = booking.quote();
  const category = booking.categories.find((item) => item.id === booking.categoryId);
  const coverage = booking.coverages.find((item) => item.id === booking.coverageId);

  if (!quote || !quote.ok || !category || !coverage) {
    return (
      <View style={{ flex: 1, backgroundColor: color.bg }}>
        <EmptyState
          title="Falta armar la reserva"
          body="Elegí categoría y cobertura para ver el total."
        />
        <View style={{ padding: space[4] }}>
          <Button label="Elegir cobertura" onPress={() => router.replace("/cobertura")} />
        </View>
      </View>
    );
  }

  const extrasDaily = booking.extras
    .filter((item) => booking.extraIds.includes(item.id))
    .reduce((sum, item) => sum + item.dailyFeeCents, 0);

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, padding: space[4], gap: space[4] }}>
      <Text style={{ color: color.text, fontSize: typeScale.lg.size, fontWeight: "600" }}>
        {quote.days} días
      </Text>
      <Text style={{ color: color.textMuted, fontSize: typeScale.sm.size }}>
        {category.name} · {coverage.name}. Devolver en otro punto no cambia este total. Esta
        cotización vale 15 minutos.
      </Text>
      <QuoteBreakdown
        rows={[
          { label: "Alquiler", cents: quote.days * category.dailyRateCents },
          { label: "Cobertura", cents: quote.days * coverage.dailyFeeCents },
          { label: "Adicionales", cents: quote.days * extrasDaily },
        ]}
        totalCents={quote.totalCents}
      />
      <Button label="Cómo pagar" onPress={() => router.push("/pago")} />
    </View>
  );
}
