import { useState } from "react";
import { router } from "expo-router";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Button, EmptyState, TextField } from "@yolo/ui";
import { radius, shadow, space, type as typeScale } from "@yolo/tokens";
import { useSmartSession } from "@/components/session";
import { useSmartTheme } from "@/components/theme";

function pesosInput(cents: number) {
  return String(cents / 100).replace(".", ",");
}

function amount(value: string) {
  const parsed = Number(value.trim().replace(",", "."));
  return Number.isFinite(parsed) ? parsed : null;
}

export default function Oferta() {
  const { user, target, costs, decide } = useSmartSession();
  const { palette } = useSmartTheme();
  const insets = useSafeAreaInsets();
  const [minutes, setMinutes] = useState("");
  const [kilometers, setKilometers] = useState("");
  const [fare, setFare] = useState("");
  const [pickup, setPickup] = useState(String(costs.pickupKm));
  const [liters, setLiters] = useState(String(costs.litersPer100Km));
  const [fuel, setFuel] = useState(pesosInput(costs.fuelPricePerLiterCents));
  const [maintenance, setMaintenance] = useState(pesosInput(costs.maintenancePerKmCents));
  const [commission, setCommission] = useState(String(costs.commissionPercent));
  const [costsOpen, setCostsOpen] = useState(false);
  const [error, setError] = useState("");
  const [costsError, setCostsError] = useState("");
  const [loading, setLoading] = useState(false);

  if (!user) {
    return (
      <View style={{ flex: 1, backgroundColor: palette.bg }}>
        <EmptyState title="Todavía no hay sesión" body="Entrá para cargar una oferta." />
        <View style={{ padding: space[4] }}>
          <Button label="Ir al ingreso" onPress={() => router.replace("/")} />
        </View>
      </View>
    );
  }

  if (!target) {
    return (
      <View style={{ flex: 1, backgroundColor: palette.bg }}>
        <EmptyState
          title="Falta la meta"
          body="Primero elegí cuánto querés ganar por hora o por kilómetro."
        />
        <View style={{ padding: space[4] }}>
          <Button label="Definir meta" onPress={() => router.replace("/meta")} />
        </View>
      </View>
    );
  }

  async function calculate() {
    const mins = amount(minutes);
    const km = amount(kilometers);
    const pesos = amount(fare);
    const pickupKm = amount(pickup);
    const litersPer100Km = amount(liters);
    const fuelPesos = amount(fuel);
    const maintenancePesos = amount(maintenance);
    const commissionPercent = amount(commission);
    setError("");
    setCostsError("");
    if (mins === null || km === null || pesos === null || mins <= 0 || km <= 0 || pesos <= 0) {
      setError("El tiempo, la distancia y la tarifa tienen que ser mayores a cero.");
      return;
    }
    if (
      pickupKm === null ||
      litersPer100Km === null ||
      fuelPesos === null ||
      maintenancePesos === null ||
      commissionPercent === null ||
      pickupKm < 0 ||
      litersPer100Km < 0 ||
      fuelPesos < 0 ||
      maintenancePesos < 0 ||
      commissionPercent < 0 ||
      commissionPercent > 100
    ) {
      setCostsError("Los costos no pueden ser negativos y la comisión va de 0 a 100.");
      setCostsOpen(true);
      return;
    }
    setLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 400));
    const result = decide({
      minutes: mins,
      kilometers: km,
      fareCents: Math.round(pesos * 100),
      costs: {
        pickupKm,
        litersPer100Km,
        fuelPricePerLiterCents: Math.round(fuelPesos * 100),
        maintenancePerKmCents: Math.round(maintenancePesos * 100),
        commissionPercent,
      },
    });
    setLoading(false);
    if (!result.ok) {
      setError("No se puede calcular con esos valores.");
      return;
    }
    router.push("/veredicto");
  }

  const costsSummary = `${pickup} km de recogida · ${liters} L/100 km · nafta $${fuel} · mant. $${maintenance}/km · comisión ${commission} %`;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: palette.bg }}
    >
      <ScrollView
        contentContainerStyle={{ padding: space[4], gap: space[4] }}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={{ color: palette.textMuted, fontSize: typeScale.sm.size, lineHeight: 20 }}>
          Cargá lo que ves en la oferta. Los costos ya están completos con tus valores habituales.
        </Text>
        <View
          style={{
            backgroundColor: palette.surface,
            borderRadius: radius.lg,
            padding: space[4],
            gap: space[4],
            ...shadow.card,
          }}
        >
          <View style={{ flexDirection: "row", gap: space[3] }}>
            <View style={{ flex: 1 }}>
              <TextField
                label="Minutos"
                value={minutes}
                onChangeText={setMinutes}
                keyboardType="number-pad"
              />
            </View>
            <View style={{ flex: 1 }}>
              <TextField
                label="Kilómetros del viaje"
                value={kilometers}
                onChangeText={setKilometers}
                keyboardType="decimal-pad"
              />
            </View>
          </View>
          <TextField
            label="Tarifa en pesos"
            value={fare}
            onChangeText={setFare}
            keyboardType="decimal-pad"
            error={error || undefined}
          />
        </View>
        <View
          style={{
            backgroundColor: palette.surface,
            borderRadius: radius.lg,
            overflow: "hidden",
            ...shadow.card,
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: costsOpen }}
            accessibilityLabel="Tus costos"
            onPress={() => setCostsOpen((open) => !open)}
            style={{
              padding: space[4],
              flexDirection: "row",
              alignItems: "center",
              gap: space[3],
            }}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <Text
                style={{ color: palette.text, fontSize: typeScale.base.size, fontWeight: "700" }}
              >
                Tus costos
              </Text>
              {costsOpen ? null : (
                <Text
                  numberOfLines={2}
                  style={{ color: palette.textMuted, fontSize: typeScale.sm.size }}
                >
                  {costsSummary}
                </Text>
              )}
            </View>
            <Ionicons
              name={costsOpen ? "chevron-up" : "chevron-down"}
              size={20}
              color={palette.textMuted}
            />
          </Pressable>
          {costsOpen ? (
            <View style={{ padding: space[4], paddingTop: 0, gap: space[4] }}>
              <TextField
                label="Recogida en kilómetros"
                value={pickup}
                onChangeText={setPickup}
                keyboardType="decimal-pad"
              />
              <TextField
                label="Consumo, litros cada 100 km"
                value={liters}
                onChangeText={setLiters}
                keyboardType="decimal-pad"
              />
              <TextField
                label="Nafta, pesos por litro"
                value={fuel}
                onChangeText={setFuel}
                keyboardType="decimal-pad"
              />
              <TextField
                label="Mantenimiento, pesos por km"
                value={maintenance}
                onChangeText={setMaintenance}
                keyboardType="decimal-pad"
              />
              <TextField
                label="Comisión, porcentaje"
                value={commission}
                onChangeText={setCommission}
                keyboardType="decimal-pad"
                error={costsError || undefined}
              />
            </View>
          ) : null}
        </View>
      </ScrollView>
      <View
        style={{
          paddingHorizontal: space[4],
          paddingTop: space[3],
          paddingBottom: Math.max(insets.bottom, space[3]),
          borderTopWidth: 1,
          borderTopColor: palette.border,
          backgroundColor: palette.bg,
        }}
      >
        <Button label="Calcular" loading={loading} onPress={() => void calculate()} />
      </View>
    </KeyboardAvoidingView>
  );
}
