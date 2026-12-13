import { router } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { radius, space, type as typeScale } from "@yolo/tokens";
import { pesos, useGoBooking } from "@/components/booking";
import { GoHeader } from "@/components/chrome";
import { displayFont } from "@/components/font";
import { useColors } from "@yolo/ui";

const methods = [
  { id: "tarjeta" as const, title: "Tarjeta", detail: "En esta demo no se guarda el número." },
  {
    id: "transferencia" as const,
    title: "Transferencia",
    detail: "Queda anotada. No hay un CBU real.",
  },
  { id: "efectivo" as const, title: "Efectivo en el retiro", detail: "Pagás al retirar el auto." },
];

export default function Pago() {
  const color = useColors();
  const { paymentMethod, setPaymentMethod, quote } = useGoBooking();
  const stay = quote();

  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <GoHeader title="Pago" />
      <ScrollView contentContainerStyle={{ padding: space[4], gap: space[3] }}>
        <Text style={{ color: color.text, fontSize: 28, ...displayFont }}>Pago</Text>
        <Text style={{ color: color.textMuted, lineHeight: 22 }}>
          Elegí cómo querés dejar asentado el pago de la reserva.
        </Text>
        {methods.map((method) => {
          const selected = paymentMethod === method.id;
          return (
            <Pressable
              key={method.id}
              onPress={() => setPaymentMethod(method.id)}
              style={{
                backgroundColor: selected ? color.goSoft : color.surface,
                borderRadius: 18,
                padding: space[4],
                borderWidth: 1,
                borderColor: selected ? color.accentGo : color.border,
                flexDirection: "row",
                alignItems: "center",
                gap: space[3],
              }}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <Text
                  style={{ color: color.text, fontWeight: "800", fontSize: typeScale.base.size }}
                >
                  {method.title}
                </Text>
                <Text style={{ color: color.textMuted, fontSize: typeScale.sm.size }}>
                  {method.detail}
                </Text>
              </View>
              <View
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 11,
                  borderWidth: 2,
                  borderColor: selected ? color.accentGo : color.border,
                  backgroundColor: selected ? color.accentGo : "transparent",
                }}
              />
            </Pressable>
          );
        })}
        <Text style={{ color: color.textMuted, fontSize: typeScale.sm.size }}>
          El cobro sigue simulado. La cotización vale 15 minutos.
        </Text>
      </ScrollView>
      <View
        style={{
          padding: space[4],
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: space[3],
        }}
      >
        <View>
          <Text style={{ color: color.textMuted, fontSize: 11, fontWeight: "700" }}>A PAGAR</Text>
          <Text style={{ color: color.text, fontSize: 22, ...displayFont }}>
            {stay?.ok ? pesos(stay.totalCents) : "—"}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/titular")}
          style={{
            backgroundColor: color.accentGo,
            borderRadius: radius.pill,
            paddingHorizontal: 18,
            paddingVertical: 14,
          }}
        >
          <Text style={{ color: color.onInk, fontWeight: "800" }}>Datos del titular</Text>
        </Pressable>
      </View>
    </View>
  );
}
