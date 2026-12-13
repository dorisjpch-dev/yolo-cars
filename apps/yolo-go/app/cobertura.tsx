import { useEffect } from "react";
import { router } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { quoteStay, rentalDays } from "@yolo/mock-client";
import { EmptyState, useColors, type Palette } from "@yolo/ui";
import { space, type as typeScale } from "@yolo/tokens";
import { pesos, useGoBooking } from "@/components/booking";
import { GoHeader } from "@/components/chrome";
import { displayFont } from "@/components/font";

export default function Cobertura() {
  const color = useColors();
  const insets = useSafeAreaInsets();
  const { categoryId, categories, coverages, coverageId, selectCoverage, search } = useGoBooking();
  const category = categories.find((item) => item.id === categoryId);
  const chosen = coverages.find((item) => item.id === coverageId);

  useEffect(() => {
    if (!coverageId && coverages[0]) selectCoverage(coverages[0].id);
  }, [coverageId, coverages, selectCoverage]);

  if (!categoryId || !category || !search) {
    return (
      <View style={{ flex: 1, backgroundColor: color.bg }}>
        <GoHeader title="Cobertura" />
        <EmptyState
          title="Falta la categoría"
          body="Volvé a los resultados y elegí un auto con cupo."
        />
      </View>
    );
  }

  const days = rentalDays(search.pickupAt, search.returnAt);
  const stay = chosen
    ? quoteStay({
        pickupAt: search.pickupAt,
        returnAt: search.returnAt,
        dailyRateCents: category.dailyRateCents,
        coverageDailyCents: chosen.dailyFeeCents,
        extrasDailyCents: 0,
      })
    : null;

  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <GoHeader title="" />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: space[4], paddingBottom: 120, gap: space[4] }}
      >
        <Text style={{ color: color.text, fontSize: 32, ...displayFont, lineHeight: 38 }}>
          Elegí tu nivel de{"\n"}
          <Text style={{ color: color.accentGo }}>tranquilidad.</Text>
        </Text>
        <Text style={{ color: color.textMuted, fontSize: typeScale.base.size, lineHeight: 22 }}>
          La que elijas se suma al total y se cobra al confirmar.
        </Text>
        {coverages.map((coverage) => {
          const selected = coverage.id === coverageId;
          const tier = tierOf(coverage.id, color);
          const included = coverage.dailyFeeCents === 0;
          return (
            <Pressable
              key={coverage.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              onPress={() => selectCoverage(coverage.id)}
              style={[plan(color), selected && { borderColor: color.text, borderWidth: 2 }]}
            >
              <View style={{ backgroundColor: tier.wash, padding: space[4], gap: space[4] }}>
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <View
                    style={{
                      backgroundColor: color.ink,
                      borderRadius: 999,
                      paddingHorizontal: 12,
                      paddingVertical: 5,
                    }}
                  >
                    <Text style={{ color: color.onInk, fontSize: 11, fontWeight: "800" }}>
                      {tier.badge}
                    </Text>
                  </View>
                  <View
                    style={[
                      check,
                      {
                        borderColor: selected ? color.ink : color.border,
                        backgroundColor: selected ? color.ink : "transparent",
                      },
                    ]}
                  >
                    {selected ? (
                      <Text style={{ color: color.onInk, fontWeight: "800" }}>✓</Text>
                    ) : null}
                  </View>
                </View>
                <Text style={{ color: color.text, fontSize: 28, ...displayFont }}>
                  {tier.title}
                </Text>
              </View>
              <View style={{ padding: space[4], gap: space[2] }}>
                <Text style={{ color: color.text, fontSize: typeScale.lg.size, ...displayFont }}>
                  {included
                    ? "Incluido en tu alquiler"
                    : `${pesos(coverage.dailyFeeCents)} /por día`}
                </Text>
                <Text style={{ color: color.textMuted }}>
                  {included
                    ? "Sin costo adicional"
                    : `= ${pesos(coverage.dailyFeeCents * days)} por ${days} ${days === 1 ? "día" : "días"}`}
                </Text>
                <View
                  style={{ height: 1, backgroundColor: color.border, marginVertical: space[2] }}
                />
                <Text style={{ color: color.text, lineHeight: 22 }}>
                  {coverage.deductibleCents > 0
                    ? `Ante daños al vehículo, abonás hasta ${pesos(coverage.deductibleCents)}. Del resto, se hace cargo la compañía.`
                    : coverage.summary}
                </Text>
                <View style={[selectedBar(color), selected && { backgroundColor: color.ink }]}>
                  <Text style={{ color: selected ? color.onInk : color.text, fontWeight: "800" }}>
                    {selected ? "✓  Seleccionada" : "Elegir esta"}
                  </Text>
                </View>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
      <View
        style={{
          position: "absolute",
          left: space[4],
          right: space[4],
          bottom: insets.bottom + space[3],
          backgroundColor: color.surface,
          borderRadius: 22,
          padding: space[3],
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          shadowColor: color.text,
          shadowOpacity: 0.08,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 4 },
        }}
      >
        <View>
          <Text style={{ color: color.textMuted, fontSize: 11, fontWeight: "700" }}>SUBTOTAL</Text>
          <Text style={{ color: color.text, fontSize: 22, ...displayFont }}>
            {stay && stay.ok ? pesos(stay.totalCents) : "—"}
          </Text>
          <Text style={{ color: color.textMuted, fontSize: typeScale.xs.size }}>
            {days} {days === 1 ? "día" : "días"}, sin adicionales
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          disabled={!coverageId}
          onPress={() => router.push("/adicionales")}
          style={{
            backgroundColor: color.accentGo,
            borderRadius: 16,
            paddingHorizontal: 18,
            paddingVertical: 14,
            opacity: coverageId ? 1 : 0.4,
          }}
        >
          <Text style={{ color: color.onGo, fontWeight: "800" }}>Continuar →</Text>
        </Pressable>
      </View>
    </View>
  );
}

function tierOf(id: string, color: Palette) {
  if (id === "premium")
    return { badge: "SIN SORPRESAS", title: "Premium", wash: color.washPremium };
  if (id === "amplia") return { badge: "RECOMENDADA", title: "Plus", wash: color.washPlus };
  return { badge: "INCLUIDA", title: "Base", wash: color.surfaceSunken };
}

const plan = (color: Palette) => ({
  borderRadius: 24,
  borderWidth: 1,
  borderColor: color.border,
  backgroundColor: color.surface,
  overflow: "hidden" as const,
});
const check = {
  width: 30,
  height: 30,
  borderRadius: 15,
  borderWidth: 2,
  alignItems: "center" as const,
  justifyContent: "center" as const,
};
const selectedBar = (color: Palette) => ({
  marginTop: space[2],
  borderRadius: 14,
  borderWidth: 1,
  borderColor: color.text,
  minHeight: 48,
  alignItems: "center" as const,
  justifyContent: "center" as const,
});
