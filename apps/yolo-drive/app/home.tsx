import { useState } from "react";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  CarPhoto,
  EmptyState,
  ListRow,
  StatusBadge,
  useThemeMode,
  useColors,
  type Palette,
} from "@yolo/ui";
import { radius, space, type as typeScale } from "@yolo/tokens";
import { KmRing } from "@/components/chrome";
import { useDriveSession } from "@/components/session";
import Documentos from "./documentos";

type Tab = "inicio" | "documentos" | "garantia" | "menu";

const tabs: { id: Tab; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: "inicio", label: "Inicio", icon: "home-outline" },
  { id: "documentos", label: "Documentos", icon: "document-text-outline" },
  { id: "garantia", label: "Garantía", icon: "card-outline" },
  { id: "menu", label: "Menú", icon: "menu-outline" },
];

function pesos(cents: number) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    minimumFractionDigits: 2,
  })
    .format(cents / 100)
    .replace(/\s/g, "");
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase();
}

function fraction(value: number) {
  return new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 }).format(value);
}

export default function Inicio() {
  const color = useColors();
  const { driver, signOut, pause, vehicle } = useDriveSession();
  const insets = useSafeAreaInsets();
  const { mode, toggle } = useThemeMode();
  const [tab, setTab] = useState<Tab>("inicio");
  const [refreshing, setRefreshing] = useState(false);
  const [offline, setOffline] = useState(false);

  if (!driver) {
    return (
      <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
        <EmptyState title="Todavía no hay sesión" body="Entrá con tu correo para ver el saldo." />
        <View style={{ padding: space[4] }}>
          <Pressable onPress={() => router.replace("/")} style={payButton(color)}>
            <Text style={payLabel(color)}>Ir al ingreso</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  async function refresh() {
    setRefreshing(true);
    setOffline(false);
    const gate = await pause();
    setRefreshing(false);
    setOffline(!gate.ok);
  }

  const assigned = vehicle();
  const km = driver.mileageKm;
  const kmLeft = km === null ? null : Math.max(driver.weekKmLimit - km, 0);
  const kmShare = km === null || driver.weekKmLimit === 0 ? 0 : km / driver.weekKmLimit;
  const tripShare = driver.weekTripGoal === 0 ? 0 : driver.weekTrips / driver.weekTripGoal;
  const tripsLeft = Math.max(driver.weekTripGoal - driver.weekTrips, 0);

  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      {tab === "inicio" ? (
        <ScrollView contentContainerStyle={{ paddingBottom: space[6] }}>
          <View
            style={{
              backgroundColor: color.accent,
              paddingTop: insets.top + 12,
              paddingHorizontal: space[4],
              paddingBottom: 28,
              borderBottomLeftRadius: 28,
              borderBottomRightRadius: 28,
              gap: space[4],
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: space[3] }}>
              <View style={[avatar(color), { backgroundColor: "#111216" }]}>
                <Text style={{ color: color.accent, fontWeight: "800" }}>
                  {initials(driver.name)}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: color.onAccentMuted, fontSize: 11, fontWeight: "700" }}>
                  HOLA,
                </Text>
                <Text style={{ color: color.onAccent, fontSize: 18, fontWeight: "700" }}>
                  {driver.name}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={mode === "dark" ? "Modo claro" : "Modo oscuro"}
                onPress={toggle}
                style={iconButton}
              >
                <Ionicons
                  name={mode === "dark" ? "sunny-outline" : "moon-outline"}
                  size={18}
                  color={color.onAccent}
                />
              </Pressable>
              <Pressable accessibilityLabel="Actualizar" onPress={refresh} style={iconButton}>
                {refreshing ? (
                  <ActivityIndicator color={color.onAccent} />
                ) : (
                  <Ionicons name="refresh" size={18} color={color.onAccent} />
                )}
              </Pressable>
            </View>
            <View
              style={[
                statusPill(color),
                { backgroundColor: "#111216", alignSelf: "flex-end", marginTop: -space[2] },
              ]}
            >
              <View
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: driver.status === "active" ? "#3DDC84" : color.danger,
                }}
              />
              <Text style={{ color: "#FFFFFF", fontSize: typeScale.xs.size, fontWeight: "700" }}>
                {driver.status === "active" ? "Activo" : "Bloqueado"}
              </Text>
            </View>
            {offline ? <Text style={{ color: color.onAccent }}>No hubo conexión.</Text> : null}
            <View style={{ flexDirection: "row", alignItems: "center", gap: space[3] }}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text
                  style={{
                    color: color.onAccentMuted,
                    fontSize: 11,
                    fontWeight: "700",
                    letterSpacing: 0.8,
                  }}
                >
                  TU VEHÍCULO
                </Text>
                <Text
                  style={{ color: color.onAccent, fontSize: 32, lineHeight: 36, fontWeight: "800" }}
                >
                  {assigned?.plate ?? "Sin auto"}
                </Text>
                <Text style={{ color: color.onAccent, fontSize: typeScale.sm.size }}>
                  {assigned ? assigned.label : "Sin auto asignado"}
                </Text>
              </View>
              {assigned?.imageUrl ? (
                <CarPhoto uri={assigned.imageUrl} label={assigned.label} style={carPhoto} />
              ) : null}
            </View>
          </View>

          <View style={{ marginTop: space[4], paddingHorizontal: space[4], gap: space[3] }}>
            <View style={card(color)}>
              <View style={{ flex: 1, gap: space[1] }}>
                <Text
                  style={{
                    color: color.danger,
                    fontSize: typeScale.xs.size,
                    fontWeight: "700",
                    letterSpacing: 0.6,
                  }}
                >
                  A PAGAR
                </Text>
                <Text
                  style={{ color: color.danger, fontSize: typeScale.xl.size, fontWeight: "800" }}
                >
                  {pesos(driver.balanceCents)}
                </Text>
                <Pressable onPress={() => router.push("/cuenta")}>
                  <Text style={{ color: color.textMuted, fontSize: typeScale.sm.size }}>
                    ver historial →
                  </Text>
                </Pressable>
              </View>
              {driver.balanceCents > 0 ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push("/pago")}
                  style={payButton(color)}
                >
                  <Ionicons name="card-outline" size={16} color={color.onInk} />
                  <Text style={payLabel(color)}>Pagar</Text>
                </Pressable>
              ) : (
                <Text style={{ color: color.textMuted, fontSize: typeScale.sm.size }}>
                  Sin saldo
                </Text>
              )}
            </View>

            <View style={card(color)}>
              <KmRing progress={kmShare} label={km === null ? "—" : String(km)} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text
                  style={{
                    color: color.textMuted,
                    fontSize: typeScale.xs.size,
                    fontWeight: "700",
                    letterSpacing: 0.6,
                  }}
                >
                  KM SEMANA
                </Text>
                {km === null ? (
                  <Text style={{ color: color.text, fontSize: typeScale.base.size }}>
                    Esta semana no tiene kilómetros.
                  </Text>
                ) : (
                  <>
                    <Text
                      style={{
                        color: color.text,
                        fontSize: typeScale.base.size,
                        fontWeight: "700",
                      }}
                    >
                      {km} de {driver.weekKmLimit}
                    </Text>
                    <Text style={{ color: color.textMuted, fontSize: typeScale.sm.size }}>
                      {kmLeft} disp.
                    </Text>
                    <Text style={{ color: color.textMuted, fontSize: typeScale.sm.size }}>
                      {fraction(kmShare * 100)}% del límite semanal
                    </Text>
                  </>
                )}
              </View>
            </View>

            <View style={[card(color), { flexDirection: "column", alignItems: "stretch" }]}>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text
                  style={{
                    color: color.textMuted,
                    fontSize: typeScale.xs.size,
                    fontWeight: "700",
                    letterSpacing: 0.6,
                  }}
                >
                  VIAJES ESTA SEMANA
                </Text>
                <Text style={{ color: color.textMuted, fontSize: typeScale.xs.size }}>
                  Meta · {driver.weekTripGoal}
                </Text>
              </View>
              <Text style={{ color: color.text, fontSize: 32, fontWeight: "800" }}>
                {driver.weekTrips}
                <Text
                  style={{ fontSize: typeScale.lg.size, fontWeight: "600", color: color.textMuted }}
                >
                  {" "}
                  / {driver.weekTripGoal} viajes
                </Text>
              </Text>
              <View
                style={{
                  height: 8,
                  borderRadius: radius.pill,
                  backgroundColor: color.surfaceSunken,
                  overflow: "hidden",
                }}
              >
                <View
                  style={{
                    width: `${Math.min(tripShare, 1) * 100}%`,
                    height: 8,
                    backgroundColor: color.accent,
                  }}
                />
              </View>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ color: color.textMuted, fontSize: typeScale.sm.size }}>
                  {tripsLeft === 0 ? "Llegó a la meta" : `Faltan ${tripsLeft} para la meta`}
                </Text>
                <Text style={{ color: color.textMuted, fontSize: typeScale.sm.size }}>
                  {fraction(tripShare * 100)}%
                </Text>
              </View>
            </View>

            <Pressable onPress={() => router.push("/contactos")} style={card(color)}>
              <View style={[avatar(color), { backgroundColor: color.accent }]}>
                <Text style={{ color: color.onAccent, fontWeight: "700" }}>
                  {initials(driver.executiveName)}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: color.textMuted, fontSize: typeScale.sm.size }}>
                  Tu ejecutivo de cuenta
                </Text>
                <Text style={{ color: color.text, fontWeight: "700" }}>{driver.executiveName}</Text>
              </View>
              <Text style={{ color: color.textMuted, fontSize: 22 }}>›</Text>
            </Pressable>
          </View>
        </ScrollView>
      ) : null}

      {tab === "documentos" ? (
        <View style={{ flex: 1 }}>
          <Documentos embedded />
        </View>
      ) : null}

      {tab === "garantia" ? (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingTop: insets.top, padding: space[4], gap: space[3] }}
        >
          <Text style={panelTitle(color)}>Garantía</Text>
          {driver.guaranteeCents > 0 ? (
            <View style={card(color)}>
              <View style={{ flex: 1, gap: space[2] }}>
                <Text style={{ color: color.text, fontSize: typeScale.xl.size, fontWeight: "800" }}>
                  {pesos(driver.guaranteeCents)}
                </Text>
                <StatusBadge label="Registrada" tone="success" />
                <Text style={{ color: color.textMuted, fontSize: typeScale.sm.size }}>
                  Queda anotada en la cuenta. No se carga una tarjeta.
                </Text>
              </View>
            </View>
          ) : (
            <EmptyState
              title="Sin garantía"
              body="Esta cuenta no tiene un monto de garantía cargado."
            />
          )}
        </ScrollView>
      ) : null}

      {tab === "menu" ? (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingTop: insets.top, paddingBottom: space[4], gap: space[3] }}
        >
          <Text style={[panelTitle(color), { paddingHorizontal: space[4] }]}>Menú</Text>
          <ListRow
            title="Cuenta corriente"
            detail="Cargos, descuentos y pagos"
            onPress={() => router.push("/cuenta")}
          />
          <ListRow
            title="Contactos"
            detail="Siniestro, emergencia y asistencia"
            onPress={() => router.push("/contactos")}
          />
          <ListRow
            title="Actividad"
            detail="Lo último de la cuenta"
            onPress={() => router.push("/actividad")}
          />
          <ListRow
            title="Viajes"
            detail="Kilómetros de la semana"
            onPress={() => router.push("/viajes")}
          />
          <ListRow
            title="Vehículo"
            detail="Auto asignado"
            onPress={() => router.push("/vehiculo")}
          />
          <ListRow
            title="Demo"
            detail="Latencia y fallo de la próxima acción"
            onPress={() => router.push("/demo")}
          />
          <View style={{ paddingHorizontal: space[4] }}>
            <Pressable
              onPress={() => {
                signOut();
                router.replace("/");
              }}
              style={[
                payButton(color),
                {
                  alignSelf: "stretch",
                  justifyContent: "center",
                  backgroundColor: "transparent",
                  borderWidth: 1,
                  borderColor: color.border,
                },
              ]}
            >
              <Text style={{ color: color.text, fontWeight: "700" }}>Cerrar sesión</Text>
            </Pressable>
          </View>
        </ScrollView>
      ) : null}

      <View
        style={{
          flexDirection: "row",
          borderTopWidth: 1,
          borderTopColor: color.border,
          backgroundColor: color.surface,
          paddingBottom: insets.bottom,
          paddingTop: space[2],
        }}
      >
        {tabs.map((item) => {
          const active = tab === item.id;
          const tint = active ? color.text : color.textMuted;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              onPress={() => setTab(item.id)}
              style={{ flex: 1, alignItems: "center", gap: 2 }}
            >
              <View
                style={{
                  minWidth: 48,
                  height: 32,
                  borderRadius: 16,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: active ? color.accentSoft : "transparent",
                }}
              >
                <Ionicons name={item.icon} size={20} color={active ? color.accent : tint} />
              </View>
              <Text style={{ color: tint, fontSize: 11, fontWeight: active ? "700" : "500" }}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const avatar = (color: Palette) => ({
  width: 44,
  height: 44,
  borderRadius: 14,
  backgroundColor: color.ink,
  alignItems: "center" as const,
  justifyContent: "center" as const,
});

const carPhoto = {
  width: 172,
  height: 108,
  marginRight: -8,
};

const iconButton = {
  width: 36,
  height: 36,
  borderRadius: 12,
  backgroundColor: "rgba(255,255,255,0.45)",
  alignItems: "center" as const,
  justifyContent: "center" as const,
};

const statusPill = (color: Palette) => ({
  flexDirection: "row" as const,
  alignItems: "center" as const,
  gap: 6,
  backgroundColor: color.ink,
  borderRadius: radius.pill,
  paddingHorizontal: 10,
  paddingVertical: 6,
});

const card = (color: Palette) => ({
  flexDirection: "row" as const,
  alignItems: "center" as const,
  gap: space[3],
  backgroundColor: color.surface,
  borderRadius: radius.lg,
  padding: space[4],
  shadowColor: color.text,
  shadowOpacity: 0.06,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 4 },
});

const payButton = (color: Palette) => ({
  flexDirection: "row" as const,
  alignItems: "center" as const,
  gap: 8,
  backgroundColor: color.ink,
  borderRadius: 16,
  paddingHorizontal: 18,
  paddingVertical: 14,
});

const payLabel = (color: Palette) => ({
  color: color.onInk,
  fontWeight: "700" as const,
  fontSize: 16,
});

const panelTitle = (color: Palette) => ({
  color: color.text,
  fontSize: typeScale.xl.size,
  fontWeight: "700" as const,
  paddingHorizontal: space[4],
  paddingTop: space[3],
});
