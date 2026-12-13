import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, EmptyState } from "@yolo/ui";
import { radius, shadow, space, type as typeScale } from "@yolo/tokens";
import { useSmartSession } from "@/components/session";
import { useSmartTheme } from "@/components/theme";

function pesos(cents: number) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

function km(value: number) {
  return new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 }).format(value);
}

export default function Veredicto() {
  const { decision } = useSmartSession();
  const { palette } = useSmartTheme();
  const insets = useSafeAreaInsets();

  if (!decision) {
    return (
      <View style={{ flex: 1, backgroundColor: palette.bg }}>
        <EmptyState
          title="Todavía no hay una oferta"
          body="Cargá el tiempo, los kilómetros y la tarifa para ver el veredicto."
        />
        <View style={{ padding: space[4] }}>
          <Button label="Cargar oferta" onPress={() => router.replace("/oferta")} />
        </View>
      </View>
    );
  }

  const meets = decision.meetsTarget;
  const unit = decision.mode === "per_hour" ? "/h" : "/km";
  const tone = meets ? palette.success : palette.danger;
  const ofTarget =
    decision.targetCents > 0 ? Math.round((decision.rateCents / decision.targetCents) * 100) : 0;
  const hasCosts =
    decision.fuelCents !== undefined &&
    ((decision.fuelCents ?? 0) > 0 ||
      (decision.maintenanceCents ?? 0) > 0 ||
      (decision.commissionCents ?? 0) > 0 ||
      (decision.pickupKm ?? 0) > 0);

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <ScrollView contentContainerStyle={{ padding: space[4], gap: space[4] }}>
        <View
          accessibilityRole="summary"
          style={{
            backgroundColor: tone,
            borderRadius: radius.lg,
            padding: space[5],
            gap: space[3],
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: space[2] }}>
            <Ionicons
              name={meets ? "checkmark-circle" : "close-circle"}
              size={32}
              color={palette.onTone}
            />
            <Text style={{ color: palette.onTone, fontSize: typeScale.xl.size, fontWeight: "800" }}>
              {meets ? "Conviene" : "No conviene"}
            </Text>
          </View>
          <Text
            style={{ color: palette.onTone, fontSize: 40, fontWeight: "800", letterSpacing: -1 }}
          >
            {pesos(decision.rateCents)}
            <Text style={{ fontSize: typeScale.lg.size, fontWeight: "600" }}>{unit}</Text>
          </Text>
          <View
            style={{
              height: 8,
              borderRadius: radius.pill,
              backgroundColor: "rgba(0,0,0,0.25)",
              overflow: "hidden",
            }}
          >
            <View
              style={{
                width: `${Math.min(100, Math.max(0, ofTarget))}%`,
                height: 8,
                backgroundColor: palette.onTone,
              }}
            />
          </View>
          <Text style={{ color: palette.onTone, fontSize: typeScale.sm.size }}>
            {ofTarget} % de tu meta de {pesos(decision.targetCents)}
            {unit}
          </Text>
        </View>
        <View
          style={{
            backgroundColor: palette.surface,
            borderRadius: radius.lg,
            padding: space[4],
            gap: space[1],
            ...shadow.card,
          }}
        >
          <Label>Tarifa de la oferta</Label>
          <Text style={{ color: palette.text, fontSize: 32, fontWeight: "800" }}>
            {pesos(decision.fareCents)}
          </Text>
          <Text style={{ color: palette.textMuted, fontSize: typeScale.sm.size }}>
            {decision.minutes} min · {km(decision.kilometers)} km · la oferta se carga a mano
          </Text>
        </View>
        {hasCosts ? (
          <View
            style={{
              backgroundColor: palette.surface,
              borderRadius: radius.lg,
              padding: space[4],
              gap: space[3],
              ...shadow.card,
            }}
          >
            <Label>Desglose</Label>
            <Line label="Combustible" value={`−${pesos(decision.fuelCents ?? 0)}`} />
            <Line label="Mantenimiento" value={`−${pesos(decision.maintenanceCents ?? 0)}`} />
            <Line label="Comisión" value={`−${pesos(decision.commissionCents ?? 0)}`} />
            <View style={{ height: 1, backgroundColor: palette.border }} />
            <Line strong label="Ganancia" value={pesos(decision.profitCents ?? 0)} />
            <Text style={{ color: palette.textMuted, fontSize: typeScale.sm.size }}>
              {km(decision.distanceKm ?? 0)} km con {km(decision.pickupKm ?? 0)} km de recogida ·{" "}
              {pesos(decision.hourlyCents ?? 0)}/h · {pesos(decision.perKmCents ?? 0)}/km
            </Text>
          </View>
        ) : null}
      </ScrollView>
      <View
        style={{
          paddingHorizontal: space[4],
          paddingTop: space[3],
          paddingBottom: Math.max(insets.bottom, space[3]),
          gap: space[1],
          borderTopWidth: 1,
          borderTopColor: palette.border,
          backgroundColor: palette.bg,
        }}
      >
        <Button label="Otra oferta" onPress={() => router.replace("/oferta")} />
        <Button label="Ver historial" variant="ghost" onPress={() => router.push("/historial")} />
      </View>
    </View>
  );
}

function Label({ children }: { children: string }) {
  const { palette } = useSmartTheme();
  return (
    <Text
      style={{
        color: palette.textMuted,
        fontSize: typeScale.xs.size,
        fontWeight: "700",
        letterSpacing: 0.8,
        textTransform: "uppercase",
      }}
    >
      {children}
    </Text>
  );
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  const { palette } = useSmartTheme();
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", gap: space[3] }}>
      <Text
        style={{
          color: strong ? palette.text : palette.textMuted,
          fontSize: typeScale.base.size,
          fontWeight: strong ? "700" : "400",
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          color: palette.text,
          fontSize: typeScale.base.size,
          fontWeight: strong ? "800" : "600",
        }}
      >
        {value}
      </Text>
    </View>
  );
}
