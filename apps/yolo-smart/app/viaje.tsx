import { useState } from "react";
import { router } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { Button, EmptyState } from "@yolo/ui";
import { shadow, space, type as typeScale } from "@yolo/tokens";
import { useSmartSession } from "@/components/session";
import { useSmartTheme } from "@/components/theme";

const offerLines = ["Tarifa $ 8.500", "Viaje 12 km", "Tiempo 30 min", "Recogida 3 km"];

export default function Viaje() {
  const { user, target, costs, decide } = useSmartSession();
  const { palette } = useSmartTheme();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (!user) {
    return (
      <View style={{ flex: 1, backgroundColor: palette.bg }}>
        <EmptyState title="Todavía no hay sesión" body="Entrá para valorar este viaje." />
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

  async function readAndCalculate() {
    const read = readOffer(offerLines);
    if (!read) {
      setError("No pude leer la tarifa, los kilómetros o el tiempo de la tarjeta.");
      return;
    }
    setError("");
    setLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 400));
    const result = decide({
      minutes: read.minutes,
      kilometers: read.kilometers,
      fareCents: read.fareCents,
      costs: { ...costs, pickupKm: read.pickupKm },
    });
    setLoading(false);
    if (!result.ok) {
      setError("Con estos números no se puede calcular.");
      return;
    }
    router.push("/veredicto");
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.bg }}
      contentContainerStyle={{ padding: space[4], gap: space[4] }}
    >
      <Text style={{ color: palette.textMuted, fontSize: typeScale.sm.size, lineHeight: 20 }}>
        Una oferta como la que vería quien maneja. Smart lee el texto de esta tarjeta y lo compara
        con tu meta. No abre ni mira otra aplicación.
      </Text>
      <View
        style={{
          backgroundColor: palette.surface,
          borderRadius: 22,
          padding: space[4],
          gap: space[3],
          ...shadow.card,
        }}
      >
        <Text
          style={{
            color: palette.textMuted,
            fontSize: typeScale.xs.size,
            fontWeight: "700",
            letterSpacing: 0.6,
          }}
        >
          OFERTA
        </Text>
        <Text style={{ color: palette.text, fontSize: typeScale.lg.size, fontWeight: "800" }}>
          Palermo → Puerto Madero
        </Text>
        {offerLines.map((line) => (
          <Text key={line} style={{ color: palette.text, fontSize: typeScale.base.size }}>
            {line}
          </Text>
        ))}
        <Text style={{ color: palette.textMuted, fontSize: typeScale.sm.size }}>
          Nafta, mantenimiento y comisión salen de tu configuración: {costs.litersPer100Km} L/100
          km, comisión {costs.commissionPercent} %.
        </Text>
      </View>
      {error ? <Text style={{ color: palette.danger }}>{error}</Text> : null}
      <Button label="Leer y calcular" loading={loading} onPress={() => void readAndCalculate()} />
      <Button
        label="Cargar otra a mano"
        variant="secondary"
        onPress={() => router.push("/oferta")}
      />
    </ScrollView>
  );
}

function readOffer(lines: string[]) {
  const fare = amountAfter(lines, "Tarifa");
  const kilometers = amountAfter(lines, "Viaje");
  const minutes = amountAfter(lines, "Tiempo");
  const pickup = amountAfter(lines, "Recogida");
  if (fare === null || kilometers === null || minutes === null || pickup === null) return null;
  if (fare <= 0 || kilometers <= 0 || minutes <= 0 || pickup < 0) return null;
  return { fareCents: Math.round(fare * 100), kilometers, minutes, pickupKm: pickup };
}

function amountAfter(lines: string[], label: string) {
  const line = lines.find((item) => item.startsWith(label));
  if (!line) return null;
  const match = line.replace(label, "").match(/[\d.]+(?:,\d+)?/);
  if (!match) return null;
  const normalized = match[0].includes(",")
    ? match[0].replace(/\./g, "").replace(",", ".")
    : match[0].replace(/\./g, "");
  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}
