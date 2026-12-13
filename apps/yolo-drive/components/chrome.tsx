import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { radius, space, type as typeScale } from "@yolo/tokens";
import { useColors, type Palette } from "@yolo/ui";

export function pesos(cents: number) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    minimumFractionDigits: 2,
  })
    .format(cents / 100)
    .replace(/\s/g, "");
}

export function fecha(iso: string) {
  const [year, month, day] = iso.split("-");
  return `${day}/${month}/${year}`;
}

export function ScreenHeader({ title, onBack }: { title: string; onBack?: () => void }) {
  const color = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        paddingTop: insets.top + space[2],
        paddingHorizontal: space[4],
        paddingBottom: space[3],
        flexDirection: "row",
        alignItems: "center",
        gap: space[3],
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Volver"
        onPress={onBack ?? (() => router.back())}
        style={{
          width: 40,
          height: 40,
          borderRadius: 14,
          backgroundColor: color.surface,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Ionicons name="arrow-back" size={20} color={color.text} />
      </Pressable>
      <Text style={{ color: color.text, fontSize: typeScale.lg.size, fontWeight: "700" }}>
        {title}
      </Text>
    </View>
  );
}

export const surfaceCard = (color: Palette) =>
  ({
    backgroundColor: color.surface,
    borderRadius: 22,
    padding: space[4],
    shadowColor: color.text,
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  }) as const;

export const sectionLabel = (color: Palette) => ({
  color: color.textMuted,
  fontSize: typeScale.xs.size,
  fontWeight: "700" as const,
  letterSpacing: 0.7,
});

export function IconBubble({ tint, name }: { tint: string; name: keyof typeof Ionicons.glyphMap }) {
  const color = useColors();
  return (
    <View
      style={{
        width: 44,
        height: 44,
        borderRadius: radius.md,
        backgroundColor: tint,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Ionicons name={name} size={20} color={color.text} />
    </View>
  );
}

export function KmRing({ progress, label }: { progress: number; label: string }) {
  const color = useColors();
  const turn = Math.max(0, Math.min(progress, 1));
  return (
    <View style={{ width: 84, height: 84, alignItems: "center", justifyContent: "center" }}>
      <View
        style={{
          position: "absolute",
          width: 84,
          height: 84,
          borderRadius: 42,
          borderWidth: 8,
          borderColor: color.surfaceSunken,
        }}
      />
      {turn > 0 ? (
        <View
          style={{
            position: "absolute",
            width: 84,
            height: 84,
            borderRadius: 42,
            borderWidth: 8,
            borderColor: color.accent,
            borderLeftColor: "transparent",
            borderBottomColor: "transparent",
            transform: [{ rotate: `${turn * 220 - 40}deg` }],
          }}
        />
      ) : null}
      <Text style={{ color: color.text, fontSize: 22, fontWeight: "800" }}>{label}</Text>
    </View>
  );
}
