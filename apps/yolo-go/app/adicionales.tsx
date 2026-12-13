import { useState } from "react";
import { router } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { radius, shadow, space, type as typeScale } from "@yolo/tokens";
import { pesos, useGoBooking } from "@/components/booking";
import { Disclosure } from "@/components/chrome";
import { displayFont } from "@/components/font";
import { useColors } from "@yolo/ui";

export default function Adicionales() {
  const color = useColors();
  const booking = useGoBooking();
  const { extras, extraIds, toggleExtra } = booking;
  const insets = useSafeAreaInsets();
  const [advisor, setAdvisor] = useState(false);
  const quote = booking.quote();
  const subtotal = quote && quote.ok ? quote : null;

  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: space[4], gap: space[3] }}>
        <Text style={{ color: color.textMuted, fontSize: typeScale.sm.size }}>
          Podés seguir sin extras. Cada uno se cobra por día.
        </Text>
        {extras.map((extra) => {
          const selected = extraIds.includes(extra.id);
          const free = extra.dailyFeeCents === 0;
          return (
            <View
              key={extra.id}
              style={{
                backgroundColor: selected ? color.goSoft : color.surface,
                borderRadius: 22,
                padding: space[4],
                gap: space[3],
                borderWidth: 1,
                borderColor: selected ? color.accentGo : color.border,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: color.panel,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text style={{ color: color.onPanel, fontWeight: "800" }}>
                    {extra.name.slice(0, 1)}
                  </Text>
                </View>
                <View
                  style={{
                    backgroundColor: color.successSoft,
                    borderRadius: radius.pill,
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                  }}
                >
                  <Text style={{ color: color.success, fontSize: 11, fontWeight: "800" }}>
                    {free ? "Sin cargo" : "Por día"}
                  </Text>
                </View>
              </View>
              <Text style={{ color: color.text, fontSize: typeScale.lg.size, ...displayFont }}>
                {extra.name}
              </Text>
              <Text style={{ color: color.textMuted }}>{extra.note}</Text>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <Pressable
                  accessibilityRole="button"
                  onPress={() => toggleExtra(extra.id)}
                  style={{
                    backgroundColor: color.panel,
                    borderRadius: radius.pill,
                    paddingHorizontal: 16,
                    paddingVertical: 10,
                  }}
                >
                  <Text style={{ color: color.onPanel, fontWeight: "800" }}>
                    {selected ? "✓  Agregado" : "+  Agregar"}
                  </Text>
                </Pressable>
                <Text style={{ color: free ? color.success : color.text, fontWeight: "700" }}>
                  {free ? "Sin cargo" : pesos(extra.dailyFeeCents)}
                </Text>
              </View>
            </View>
          );
        })}
        <Text style={{ color: color.text, fontSize: 22, ...displayFont }}>
          ¿Necesitás algo más?
        </Text>
        <Disclosure
          title="Hablá con un asesor"
          detail="Sillas extra, cruce de frontera, etc."
          open={advisor}
          onPress={() => setAdvisor((open) => !open)}
        >
          <Text style={{ color: color.textMuted, lineHeight: 22 }}>
            Escribí a ayuda@yolo.dev. En esta demo no hay un WhatsApp ni un teléfono real.
          </Text>
        </Disclosure>
      </ScrollView>
      <View
        style={{
          backgroundColor: color.surface,
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          paddingHorizontal: space[4],
          paddingTop: space[3],
          paddingBottom: Math.max(insets.bottom, space[3]),
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          ...shadow.card,
        }}
      >
        <View>
          <Text style={{ color: color.textMuted, fontSize: 11, fontWeight: "700" }}>SUBTOTAL</Text>
          <Text style={{ color: color.text, fontSize: 22, ...displayFont }}>
            {subtotal ? pesos(subtotal.totalCents) : "—"}
          </Text>
          <Text style={{ color: color.textMuted, fontSize: typeScale.xs.size }}>
            {extraIds.length === 0
              ? "Sin adicionales"
              : `${extraIds.length} ${extraIds.length === 1 ? "adicional" : "adicionales"}`}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/total")}
          style={{
            backgroundColor: color.accentGo,
            borderRadius: 16,
            paddingHorizontal: 18,
            paddingVertical: 14,
          }}
        >
          <Text style={{ color: color.onPanel, fontWeight: "800" }}>Ver total →</Text>
        </Pressable>
      </View>
    </View>
  );
}
