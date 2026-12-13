import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { CarPhoto, EmptyState, useColors, type Palette } from "@yolo/ui";
import { radius, space, type as typeScale } from "@yolo/tokens";
import { useDriveSession } from "@/components/session";
import { IconBubble, ScreenHeader, fecha, sectionLabel, surfaceCard } from "@/components/chrome";

export default function Documentos({ embedded = false }: { embedded?: boolean }) {
  const color = useColors();
  const { driver, documents, vehicle } = useDriveSession();
  const insets = useSafeAreaInsets();
  const cards = documents();
  const assigned = vehicle();
  const [notice, setNotice] = useState("");
  const files = cards.filter((card) => card.sizeLabel);

  if (!driver || cards.length === 0) {
    return (
      <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: embedded ? insets.top : 0 }}>
        {embedded ? (
          <Text style={embeddedTitle(color)}>Documentación</Text>
        ) : (
          <ScreenHeader title="Documentación" />
        )}
        <EmptyState
          title="Sin documentos"
          body="Los vencimientos aparecen cuando hay un auto asignado."
        />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: embedded ? insets.top : 0 }}>
      {embedded ? (
        <Text style={embeddedTitle(color)}>Documentación</Text>
      ) : (
        <ScreenHeader title="Documentación" />
      )}
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: space[4],
          paddingBottom: space[6],
          gap: space[3],
        }}
      >
        <View
          style={{
            backgroundColor: color.accent,
            borderRadius: 22,
            padding: space[4],
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[sectionLabel(color), { color: color.onAccentMuted }]}>
              DOCUMENTOS DEL VEHÍCULO
            </Text>
            <Text style={{ color: color.onAccent, fontSize: 32, fontWeight: "800" }}>
              {assigned?.plate ?? "Sin patente"}
            </Text>
          </View>
          {assigned?.imageUrl ? (
            <CarPhoto
              uri={assigned.imageUrl}
              label={assigned.label}
              style={{ width: 150, height: 92, marginRight: -space[4] }}
            />
          ) : null}
        </View>
        <View style={[surfaceCard(color), { gap: space[3] }]}>
          <Text
            style={{
              color: color.textMuted,
              fontSize: typeScale.xs.size,
              fontWeight: "700",
              letterSpacing: 0.7,
            }}
          >
            VENCIMIENTOS
          </Text>
          {cards.map((card) => (
            <View
              key={card.id}
              style={{ flexDirection: "row", justifyContent: "space-between", gap: space[3] }}
            >
              <Text style={{ color: color.text, fontSize: typeScale.base.size }}>{card.title}</Text>
              <Text
                style={{
                  color:
                    card.tone === "vencido"
                      ? color.danger
                      : card.tone === "por-vencer"
                        ? color.warning
                        : color.text,
                  fontWeight: "600",
                }}
              >
                {card.expiresOn ? fecha(card.expiresOn) : "—"}
              </Text>
            </View>
          ))}
        </View>
        {files.map((file) => (
          <View
            key={`${file.id}-file`}
            style={[
              surfaceCard(color),
              { flexDirection: "row", alignItems: "center", gap: space[3] },
            ]}
          >
            <IconBubble tint={color.surfaceSunken} name="document-text-outline" />
            <View style={{ flex: 1 }}>
              <Text style={{ color: color.text, fontWeight: "700" }}>
                {file.fileTitle ?? file.title}
              </Text>
              <Text style={{ color: color.textMuted, fontSize: typeScale.sm.size }}>
                {file.expiresOn
                  ? `Vence ${fecha(file.expiresOn)} · ${file.referenceCode}`
                  : file.sizeLabel}
              </Text>
            </View>
            <Pressable
              accessibilityLabel={`Ver ${file.title}`}
              onPress={() =>
                setNotice(
                  `${file.fileTitle ?? file.title}: vista de demostración. No hay un archivo real.`,
                )
              }
              style={iconHit(color)}
            >
              <Ionicons name="eye-outline" size={20} color={color.textMuted} />
            </Pressable>
            <Pressable
              accessibilityLabel={`Descargar ${file.title}`}
              onPress={() =>
                setNotice(
                  `${file.fileTitle ?? file.title}: en esta demo no se descarga un archivo.`,
                )
              }
              style={iconHit(color)}
            >
              <Ionicons name="download-outline" size={20} color={color.textMuted} />
            </Pressable>
          </View>
        ))}
        {notice ? (
          <Text style={{ color: color.textMuted, fontSize: typeScale.sm.size }}>{notice}</Text>
        ) : null}
      </ScrollView>
    </View>
  );
}

const embeddedTitle = (color: Palette) => ({
  color: color.text,
  fontSize: typeScale.xl.size,
  fontWeight: "700" as const,
  paddingHorizontal: space[4],
  paddingBottom: space[3],
});

const iconHit = (color: Palette) => ({
  width: 36,
  height: 36,
  borderRadius: radius.md,
  backgroundColor: color.surfaceSunken,
  alignItems: "center" as const,
  justifyContent: "center" as const,
});
