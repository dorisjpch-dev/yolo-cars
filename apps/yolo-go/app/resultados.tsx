import { useState } from "react";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, ScrollView, Text, View } from "react-native";
import { rentalDays } from "@yolo/mock-client";
import { Button, CarPhoto, EmptyState, useColors, type Palette } from "@yolo/ui";
import { radius, space, type as typeScale } from "@yolo/tokens";
import { pesos, useGoBooking } from "@/components/booking";
import { GoHeader } from "@/components/chrome";
import { displayFont } from "@/components/font";

export default function Resultados() {
  const color = useColors();
  const { search, categories, branches, selectCategory } = useGoBooking();
  const [filter, setFilter] = useState("todos");
  const [saved, setSaved] = useState<string[]>([]);

  if (!search) {
    return (
      <View style={{ flex: 1, backgroundColor: color.bg }}>
        <GoHeader title="Elegí tu auto" />
        <EmptyState
          title="Todavía no hay búsqueda"
          body="Elegí puntos y fechas para ver las categorías con cupo."
        />
        <View style={{ padding: space[4] }}>
          <Button label="Volver a buscar" onPress={() => router.replace("/")} />
        </View>
      </View>
    );
  }

  const days = rentalDays(search.pickupAt, search.returnAt);
  const place = branches.find((item) => item.id === search.pickupBranchId)?.name ?? "Punto";
  const groups = [...new Set(categories.map((item) => item.group))];
  const visible = categories.filter((item) => filter === "todos" || item.group === filter);
  const openCount = visible.filter((item) => item.available > 0).length;

  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <GoHeader title="Elegí tu auto" />
      <View style={{ paddingHorizontal: space[4], gap: space[2], marginBottom: space[3] }}>
        <Text style={{ color: color.textMuted }}>
          {place} · {days} {days === 1 ? "día" : "días"}
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space[2] }}>
          <Chip label="Todos" active={filter === "todos"} onPress={() => setFilter("todos")} />
          {groups.map((group) => (
            <Chip
              key={group}
              label={group}
              active={filter === group}
              onPress={() => setFilter(group)}
            />
          ))}
        </View>
        <Text style={{ color: color.text, fontWeight: "700" }}>
          {openCount} {openCount === 1 ? "auto disponible" : "autos disponibles"}
        </Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: space[4], gap: space[4] }}>
        {visible.map((category) => {
          const open = category.available > 0;
          const total = days * category.dailyRateCents;
          const liked = saved.includes(category.id);
          return (
            <View key={category.id} style={card(color)}>
              <Text style={{ color: color.text, fontSize: 26, ...displayFont }}>
                {category.name}
              </Text>
              <Text style={{ color: color.textMuted, marginTop: -8 }}>o similar</Text>
              <View style={photo(color)}>
                <CarPhoto uri={category.imageUrl} label={category.name} style={carImage} />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={liked ? "Quitar de guardados" : "Guardar"}
                  onPress={() =>
                    setSaved((current) =>
                      current.includes(category.id)
                        ? current.filter((id) => id !== category.id)
                        : [...current, category.id],
                    )
                  }
                  style={heart(color)}
                >
                  <Ionicons
                    name={liked ? "heart" : "heart-outline"}
                    size={18}
                    color={liked ? color.accentGo : color.text}
                  />
                </Pressable>
              </View>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                <Spec icon="people-outline" label={`${category.seats}`} />
                <Spec icon="briefcase-outline" label={`${category.bags}`} />
                <Spec
                  icon="git-commit-outline"
                  label={
                    category.transmission === "automatic" ? "Transmisión automática" : "Manual"
                  }
                />
                {category.features.map((feature) => (
                  <Spec
                    key={feature}
                    icon={feature === "Telepase" ? "pricetag-outline" : "tv-outline"}
                    label={feature}
                  />
                ))}
              </View>
              <View
                style={{
                  alignSelf: "flex-start",
                  backgroundColor: open ? color.successSoft : color.surfaceSunken,
                  borderRadius: radius.pill,
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                }}
              >
                <Text
                  style={{
                    color: open ? color.success : color.textMuted,
                    fontWeight: "700",
                    fontSize: typeScale.xs.size,
                  }}
                >
                  {open ? "Kilómetros ilimitados" : "Sin cupo en este rango"}
                </Text>
              </View>
              <View style={priceBar(color)}>
                <View>
                  <Text style={{ color: color.onPanelMuted, fontSize: 11, fontWeight: "700" }}>
                    {days} {days === 1 ? "DÍA" : "DÍAS"} · TOTAL
                  </Text>
                  <Text style={{ color: color.onPanel, fontSize: 26, ...displayFont }}>
                    {pesos(total)}
                  </Text>
                  <Text style={{ color: color.onPanelMuted, fontSize: typeScale.xs.size }}>
                    {pesos(category.dailyRateCents)}/ Día
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  disabled={!open}
                  onPress={() => {
                    selectCategory(category.id);
                    router.push("/cobertura");
                  }}
                  style={[selectButton(color), !open && { opacity: 0.4 }]}
                >
                  <Text style={{ color: "#111216", fontWeight: "800" }}>Seleccionar</Text>
                </Pressable>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const color = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={{
        backgroundColor: active ? color.chipOn : color.surface,
        borderRadius: radius.pill,
        paddingHorizontal: 14,
        paddingVertical: 8,
      }}
    >
      <Text style={{ color: active ? color.onChipOn : color.text, fontWeight: "700" }}>
        {label}
      </Text>
    </Pressable>
  );
}

function Spec({ icon, label }: { icon: keyof typeof Ionicons.glyphMap; label: string }) {
  const color = useColors();
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        borderWidth: 1,
        borderColor: color.border,
        borderRadius: radius.pill,
        paddingHorizontal: 12,
        paddingVertical: 8,
      }}
    >
      <Ionicons name={icon} size={13} color={color.text} />
      <Text style={{ color: color.text, fontSize: typeScale.xs.size }}>{label}</Text>
    </View>
  );
}

const card = (color: Palette) => ({
  backgroundColor: color.surface,
  borderRadius: 24,
  padding: space[4],
  gap: space[3],
});
const photo = (color: Palette) => ({
  height: 180,
  borderRadius: 18,
  backgroundColor: color.photo,
  overflow: "hidden" as const,
});
const carImage = { width: "100%" as const, height: "100%" as const, padding: 16 };
const heart = (color: Palette) => ({
  position: "absolute" as const,
  top: 10,
  right: 10,
  width: 36,
  height: 36,
  borderRadius: 18,
  backgroundColor: color.surface,
  alignItems: "center" as const,
  justifyContent: "center" as const,
});
const priceBar = (color: Palette) => ({
  backgroundColor: color.panel,
  borderRadius: 18,
  padding: space[3],
  flexDirection: "row" as const,
  alignItems: "center" as const,
  justifyContent: "space-between" as const,
  gap: space[3],
});
const selectButton = (color: Palette) => ({
  backgroundColor: "#FFFFFF",
  borderRadius: radius.pill,
  paddingHorizontal: 16,
  paddingVertical: 12,
});
