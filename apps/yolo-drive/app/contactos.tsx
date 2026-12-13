import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { EmptyState, useColors, type Palette } from "@yolo/ui";
import { space, type as typeScale } from "@yolo/tokens";
import { useDriveSession } from "@/components/session";
import { ScreenHeader, surfaceCard } from "@/components/chrome";

const channels = (color: Palette) =>
  [
    {
      id: "siniestro",
      title: "Reportar siniestro",
      detail: "Lun-Dom 24/7",
      icon: "car-sport",
      tint: color.dangerSoft,
      ink: color.danger,
    },
    {
      id: "emergencia",
      title: "Línea de emergencia",
      detail: "Inmediata",
      icon: "warning",
      tint: color.amberSoft,
      ink: "#F06A23",
    },
    {
      id: "mecanica",
      title: "Asistencia mecánica",
      detail: "Grúa y reparaciones",
      icon: "speedometer-outline",
      tint: color.surfaceSunken,
      ink: color.text,
    },
  ] as const;

export default function Contactos() {
  const color = useColors();
  const { driver } = useDriveSession();
  const [open, setOpen] = useState<ReturnType<typeof channels>[number]["id"] | null>(null);
  const current = channels(color).find((item) => item.id === open);

  if (!driver) {
    return (
      <View style={{ flex: 1, backgroundColor: color.bg }}>
        <ScreenHeader title="Contactos" />
        <EmptyState
          title="Todavía no hay sesión"
          body="Entrá con tu correo para ver los contactos."
        />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <ScreenHeader title="Contactos" />
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: space[4],
          paddingBottom: space[6],
          gap: space[3],
        }}
      >
        <Text style={{ color: color.textMuted, fontSize: typeScale.base.size, lineHeight: 22 }}>
          Reportá siniestros, llamá a emergencias o consultá a tu ejecutivo de cuenta.
        </Text>
        {channels(color).map((item) => (
          <View
            key={item.id}
            style={[
              surfaceCard(color),
              { flexDirection: "row", alignItems: "center", gap: space[3] },
            ]}
          >
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: 14,
                backgroundColor: item.tint,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons name={item.icon} size={20} color={item.ink} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: color.text, fontWeight: "700" }}>{item.title}</Text>
              <Text style={{ color: color.textMuted, fontSize: typeScale.sm.size }}>
                {item.detail}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Chat de ${item.title}`}
              onPress={() => setOpen(item.id)}
              style={chatPill(color)}
            >
              <Ionicons name="logo-whatsapp" size={14} color="#FFFFFF" />
              <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>Chat</Text>
            </Pressable>
          </View>
        ))}
        {current ? (
          <View style={[surfaceCard(color), { gap: space[2] }]}>
            <Text style={{ color: color.text, fontWeight: "700" }}>{current.title}</Text>
            <Text style={{ color: color.textMuted, fontSize: typeScale.sm.size, lineHeight: 20 }}>
              Conversación de demostración con {driver.executiveName}. No se envía un mensaje ni se
              abre un número.
            </Text>
            <Pressable onPress={() => setOpen(null)}>
              <Text style={{ color: color.text, fontWeight: "700" }}>Cerrar</Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const chatPill = (color: Palette) => ({
  flexDirection: "row" as const,
  alignItems: "center" as const,
  gap: 6,
  backgroundColor: "#3F9142",
  borderRadius: 999,
  paddingHorizontal: 14,
  paddingVertical: 10,
});
