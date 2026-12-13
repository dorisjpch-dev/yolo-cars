import { useState } from "react";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, EmptyState, Slider } from "@yolo/ui";
import { radius, shadow, space, type as typeScale } from "@yolo/tokens";
import { useSmartTheme } from "@/components/theme";
import { useSmartSession } from "@/components/session";
import type { RideMode } from "@yolo/mock-client";

const hourPresets = [12000, 14000, 16000, 18000];
const kmPresets = [200, 350, 500, 800];
const ranges = {
  per_hour: { min: 6000, max: 30000, step: 500 },
  per_km: { min: 100, max: 1000, step: 50 },
} as const;

export default function Meta() {
  const { user, target, setTarget } = useSmartSession();
  const { palette } = useSmartTheme();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<RideMode>(target?.mode ?? "per_hour");
  const [pesos, setPesos] = useState(target ? target.amountCents / 100 : 15000);
  const [error, setError] = useState("");

  if (!user) {
    return (
      <View style={{ flex: 1, backgroundColor: palette.bg }}>
        <EmptyState title="Todavía no hay sesión" body="Entrá para definir cuánto querés ganar." />
        <View style={{ padding: space[4] }}>
          <Button label="Ir al ingreso" onPress={() => router.replace("/")} />
        </View>
      </View>
    );
  }

  const presets = mode === "per_hour" ? hourPresets : kmPresets;
  const unit = mode === "per_hour" ? "/h" : "/km";
  const { min, max, step } = ranges[mode];

  function apply(next: number, nextMode = mode) {
    const amount = Math.max(0, Math.round(next));
    setPesos(amount);
    setMode(nextMode);
    if (amount <= 0) {
      setError("Elegí un monto mayor a cero.");
      return;
    }
    setError("");
    setTarget({ mode: nextMode, amountCents: amount * 100 });
  }

  function switchMode(nextMode: RideMode) {
    if (nextMode === mode) return;
    // The amounts of the two modes are an order of magnitude apart, so start from the new default.
    apply(nextMode === "per_hour" ? hourPresets[2] : kmPresets[1], nextMode);
  }

  function goOffer() {
    if (pesos > 0) router.push("/oferta");
    else setError("Elegí un monto mayor a cero.");
  }

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <View style={{ flex: 1, paddingHorizontal: space[4], gap: space[5] }}>
        <View
          accessibilityRole="tablist"
          style={{
            flexDirection: "row",
            backgroundColor: palette.surface,
            borderRadius: radius.lg,
            borderWidth: 1,
            borderColor: palette.border,
            padding: 6,
            gap: 6,
          }}
        >
          <ModeTab
            label="Hora"
            selected={mode === "per_hour"}
            onPress={() => switchMode("per_hour")}
          />
          <ModeTab label="Km" selected={mode === "per_km"} onPress={() => switchMode("per_km")} />
        </View>
        <View style={{ gap: space[2] }}>
          <Text
            accessibilityRole="header"
            style={{ color: palette.text, fontSize: typeScale.xl.size, fontWeight: "800" }}
          >
            {mode === "per_hour"
              ? "¿Cuánto querés ganar por hora?"
              : "¿Cuánto querés ganar por kilómetro?"}
          </Text>
          <Text style={{ color: palette.textMuted, fontSize: typeScale.sm.size, lineHeight: 20 }}>
            Elegí cuánto querés ganar por {mode === "per_hour" ? "hora" : "kilómetro"}. Si un viaje
            rinde menos que ese monto, te vamos a avisar. Podés cambiarlo cuando quieras.
          </Text>
        </View>
        <View
          accessibilityLabel={`Meta ${miles(pesos)} ${mode === "per_hour" ? "por hora" : "por kilómetro"}`}
          style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "center", gap: 6 }}
        >
          <Text style={{ color: palette.text, fontSize: 64, fontWeight: "800", letterSpacing: -1 }}>
            {miles(pesos)}
          </Text>
          <Text
            style={{ color: palette.textMuted, fontSize: typeScale.lg.size, fontWeight: "600" }}
          >
            {unit}
          </Text>
        </View>
        <View style={{ gap: space[2] }}>
          <Slider
            label={mode === "per_hour" ? "Meta por hora" : "Meta por kilómetro"}
            value={Math.min(max, Math.max(min, pesos))}
            min={min}
            max={max}
            step={step}
            onChange={apply}
          />
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ color: palette.textMuted, fontWeight: "600" }}>{miles(min)}</Text>
            <Text style={{ color: palette.textMuted, fontWeight: "600" }}>{miles(max)}</Text>
          </View>
        </View>
        <View style={{ flexDirection: "row", gap: space[3] }}>
          <Nudge label={`−${miles(step)}`} onPress={() => apply(pesos - step)} />
          <Nudge label={`+${miles(step)}`} onPress={() => apply(pesos + step)} />
        </View>
        <View style={{ flexDirection: "row", gap: space[2] }}>
          {presets.map((value) => (
            <Preset
              key={value}
              label={short(value)}
              selected={pesos === value}
              onPress={() => apply(value)}
            />
          ))}
        </View>
        {error ? (
          <Text accessibilityRole="alert" style={{ color: palette.danger }}>
            {error}
          </Text>
        ) : null}
      </View>
      <View
        style={{
          paddingHorizontal: space[4],
          paddingTop: space[3],
          paddingBottom: Math.max(insets.bottom, space[3]),
          gap: space[2],
          borderTopWidth: 1,
          borderTopColor: palette.border,
          backgroundColor: palette.bg,
        }}
      >
        <Button label="Cargar oferta" onPress={goOffer} />
        <View style={{ flexDirection: "row", justifyContent: "center", gap: space[5] }}>
          <TextLink
            label="Ver viaje de ejemplo"
            onPress={() => (pesos > 0 ? router.push("/viaje") : goOffer())}
          />
          <TextLink label="Historial" onPress={() => router.push("/historial")} />
        </View>
      </View>
    </View>
  );
}

function ModeTab({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { palette } = useSmartTheme();
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{
        flex: 1,
        minHeight: 48,
        borderRadius: radius.md,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: selected ? palette.accentSmart : "transparent",
      }}
    >
      <Text
        style={{
          color: selected ? palette.onAccent : palette.text,
          fontSize: typeScale.base.size,
          fontWeight: "700",
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function Nudge({ label, onPress }: { label: string; onPress: () => void }) {
  const { palette } = useSmartTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        label.startsWith("+") ? `Subir ${label.slice(1)}` : `Bajar ${label.slice(1)}`
      }
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 52,
        borderRadius: radius.md,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: palette.surface,
        borderWidth: 1,
        borderColor: palette.border,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Text style={{ color: palette.text, fontSize: typeScale.base.size, fontWeight: "700" }}>
        {label}
      </Text>
    </Pressable>
  );
}

function Preset({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { palette } = useSmartTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{
        flex: 1,
        minHeight: 48,
        borderRadius: radius.md,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: selected ? palette.accentSmart : palette.surface,
        borderWidth: 1,
        borderColor: selected ? palette.accentSmart : palette.border,
        ...(selected ? shadow.card : null),
      }}
    >
      <Text style={{ color: selected ? palette.onAccent : palette.text, fontWeight: "700" }}>
        {label}
      </Text>
    </Pressable>
  );
}

function TextLink({ label, onPress }: { label: string; onPress: () => void }) {
  const { palette } = useSmartTheme();
  return (
    <Pressable
      accessibilityRole="link"
      onPress={onPress}
      style={{ minHeight: 44, justifyContent: "center" }}
    >
      <Text style={{ color: palette.accentSmart, fontWeight: "600" }}>{label}</Text>
    </Pressable>
  );
}

function miles(value: number) {
  return `$${new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 }).format(value)}`;
}

function short(value: number) {
  if (value >= 1000) return `${Math.round(value / 1000)}K`;
  return String(value);
}
