import { useEffect, useState } from "react";
import { AppState, ScrollView, Switch, Text, TextInput, View } from "react-native";
import { Button } from "@yolo/ui";
import {
  evaluateGross,
  parseOfferLines,
  type GrossMode,
  type GrossVerdict,
} from "@yolo/mock-client";
import { space, type as typeScale } from "@yolo/tokens";
import { useSmartTheme } from "@/components/theme";
import {
  addReadingListener,
  allowOverlay,
  getStatus,
  startAnalysis,
  stopAnalysis,
  type CaptureReading,
  type CaptureStatus,
} from "native-assistant";

const initialStatus: CaptureStatus = {
  captureSupported: false,
  overlayPermitted: false,
  sessionActive: false,
  ocrAvailable: false,
  limitation: null,
};

export default function Laboratorio() {
  const { palette } = useSmartTheme();
  const [status, setStatus] = useState<CaptureStatus>(initialStatus);
  const [mode, setMode] = useState<GrossMode>("per_km");
  const [target, setTarget] = useState("450");
  const [includePickup, setIncludePickup] = useState(true);
  const [ready, setReady] = useState(false);
  const [manual, setManual] = useState(false);
  const [fare, setFare] = useState("");
  const [pickupMin, setPickupMin] = useState("");
  const [pickupKm, setPickupKm] = useState("");
  const [tripMin, setTripMin] = useState("");
  const [tripKm, setTripKm] = useState("");
  const [verdict, setVerdict] = useState<GrossVerdict | null>(null);
  const [reading, setReading] = useState<CaptureReading | null>(null);
  const [error, setError] = useState("");

  async function refresh() {
    setStatus(await getStatus());
  }

  useEffect(() => {
    void refresh();
    const app = AppState.addEventListener("change", (next) => {
      if (next === "active") void refresh();
    });
    const subscription = addReadingListener((next) => {
      setReading(next);
      setVerdict(verdictFromReading(next));
    });
    return () => {
      app.remove();
      subscription.remove();
    };
  }, []);

  function targetCents() {
    const pesos = Number(target.replace(",", "."));
    if (!Number.isFinite(pesos) || pesos < 0) return null;
    return Math.round(pesos * 100);
  }

  async function begin() {
    const cents = targetCents();
    if (cents === null) {
      setError("El objetivo tiene que ser un número.");
      return;
    }
    setError("");
    const started = await startAnalysis(cents, includePickup, mode);
    if (!started.ok)
      setError(
        started.reason ?? status.limitation ?? "Esta compilación no puede iniciar la captura.",
      );
    await refresh();
  }

  function calculateManual() {
    const cents = targetCents();
    if (cents === null) {
      setError("El objetivo tiene que ser un número.");
      return;
    }
    const blank = (value: string) => (value.trim() ? value.trim() : "—");
    const offer = parseOfferLines([
      "OFERTA DEMO M",
      `Tarifa $ ${fare.trim() || "—"}`,
      `Recogida ${blank(pickupMin)} min · ${blank(pickupKm)} km`,
      `Viaje ${blank(tripMin)} min · ${blank(tripKm)} km`,
    ]);
    setError("");
    setReading(null);
    setVerdict(evaluateGross(offer, { includePickup, targetCents: cents, mode }));
  }

  const unit = mode === "per_km" ? "/km" : "/h";

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.bg }}
      contentContainerStyle={{ padding: space[4], gap: space[4], paddingBottom: space[6] }}
    >
      <Text style={{ color: palette.text, fontSize: typeScale.lg.size, fontWeight: "700" }}>
        Laboratorio Smart
      </Text>
      <Text style={{ color: palette.textMuted, fontSize: typeScale.sm.size, lineHeight: 20 }}>
        Abrí smart-ofertas.html en el navegador del teléfono antes de iniciar. Smart captura solo la
        sesión que aceptás en el diálogo del sistema, lee la tarjeta OFERTA DEMO en el aparato y no
        guarda ni envía la imagen. Detener cierra la sesión.
      </Text>
      <View
        style={{
          backgroundColor: palette.surface,
          borderRadius: 22,
          padding: space[4],
          gap: space[2],
        }}
      >
        <State
          label="Captura"
          value={status.captureSupported ? "Disponible" : "No disponible"}
          palette={palette}
        />
        <State
          label="Indicador"
          value={status.overlayPermitted ? "Permitido" : "Sin permiso"}
          palette={palette}
        />
        <State
          label="Sesión"
          value={status.sessionActive ? "Activa" : "Inactiva"}
          palette={palette}
        />
        <State
          label="OCR"
          value={status.ocrAvailable ? "Modelo latino local" : "No disponible"}
          palette={palette}
        />
        {status.limitation ? (
          <Text style={{ color: palette.textMuted, fontSize: typeScale.sm.size, lineHeight: 20 }}>
            {status.limitation}
          </Text>
        ) : null}
      </View>
      <View
        style={{
          backgroundColor: palette.surface,
          borderRadius: 22,
          padding: space[4],
          gap: space[3],
        }}
      >
        <Text style={{ color: palette.text, fontWeight: "700" }}>Objetivo bruto {unit}</Text>
        <TextInput
          accessibilityLabel="Objetivo"
          value={target}
          onChangeText={setTarget}
          keyboardType="decimal-pad"
          style={field(palette)}
        />
        <View style={{ flexDirection: "row", gap: space[2] }}>
          <Button
            label="Por km"
            variant={mode === "per_km" ? "primary" : "secondary"}
            onPress={() => setMode("per_km")}
          />
          <Button
            label="Por hora"
            variant={mode === "per_hour" ? "primary" : "secondary"}
            onPress={() => setMode("per_hour")}
          />
        </View>
        <View
          style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
        >
          <Text style={{ color: palette.text }}>Incluir la recogida una vez</Text>
          <Switch
            accessibilityLabel="Incluir la recogida"
            value={includePickup}
            onValueChange={setIncludePickup}
          />
        </View>
      </View>
      {error ? <Text style={{ color: palette.danger }}>{error}</Text> : null}
      <Button
        label="Permitir indicador"
        variant="secondary"
        onPress={() => void allowOverlay().then(refresh)}
      />
      <Button
        label={ready ? "Iniciar análisis" : "Ya abrí la página de prueba"}
        onPress={() => (ready ? void begin() : setReady(true))}
      />
      <Button
        label="Detener"
        variant="secondary"
        onPress={() => void stopAnalysis().then(refresh)}
      />
      <Button
        label="Probar manualmente"
        variant="ghost"
        onPress={() => setManual((current) => !current)}
      />
      {manual ? (
        <View style={{ gap: space[3] }}>
          <Field
            label="Tarifa"
            value={fare}
            onChangeText={setFare}
            placeholder="6.000"
            palette={palette}
          />
          <Field
            label="Recogida, minutos"
            value={pickupMin}
            onChangeText={setPickupMin}
            placeholder="5"
            palette={palette}
          />
          <Field
            label="Recogida, km"
            value={pickupKm}
            onChangeText={setPickupKm}
            placeholder="2"
            palette={palette}
          />
          <Field
            label="Viaje, minutos"
            value={tripMin}
            onChangeText={setTripMin}
            placeholder="25"
            palette={palette}
          />
          <Field
            label="Viaje, km"
            value={tripKm}
            onChangeText={setTripKm}
            placeholder="10"
            palette={palette}
          />
          <Button label="Calcular esta oferta" onPress={calculateManual} />
        </View>
      ) : null}
      {verdict ? (
        <VerdictCard verdict={verdict} target={target} unit={unit} palette={palette} />
      ) : null}
      {reading ? (
        <View style={{ gap: 4 }}>
          <Text style={{ color: palette.textMuted, fontSize: typeScale.xs.size }}>
            Tarifa {reading.fareCents === null ? "—" : pesos(reading.fareCents)} ·{" "}
            {reading.totalMeters === null ? "—" : `${reading.totalMeters / 1000} km`} ·{" "}
            {reading.totalSeconds === null ? "—" : `${reading.totalSeconds / 60} min`}
          </Text>
          <Text style={{ color: palette.textMuted, fontSize: typeScale.xs.size }}>
            Edad {reading.ageMs} ms · OCR {reading.ocrLatencyMs} ms · Indicador{" "}
            {reading.displayLatencyMs} ms
          </Text>
        </View>
      ) : null}
    </ScrollView>
  );
}

function verdictFromReading(reading: CaptureReading): GrossVerdict {
  if (reading.state === "oculta" || reading.state === "incompleta") return { state: reading.state };
  return {
    state: reading.state,
    perKmCents: reading.perKmCents ?? 0,
    perHourCents: reading.perHourCents ?? 0,
    totalMeters: reading.totalMeters ?? 0,
    totalSeconds: reading.totalSeconds ?? 0,
  };
}

function VerdictCard({
  verdict,
  target,
  unit,
  palette,
}: {
  verdict: GrossVerdict;
  target: string;
  unit: string;
  palette: ReturnType<typeof useSmartTheme>["palette"];
}) {
  const title =
    verdict.state === "cumple"
      ? "Cumple"
      : verdict.state === "debajo"
        ? "Por debajo"
        : verdict.state === "incompleta"
          ? "Lectura incompleta"
          : "Sin oferta";
  const color =
    verdict.state === "cumple"
      ? palette.success
      : verdict.state === "debajo"
        ? palette.danger
        : palette.text;
  return (
    <View
      style={{
        backgroundColor: palette.surface,
        borderRadius: 22,
        padding: space[4],
        gap: space[2],
      }}
    >
      <Text style={{ color, fontSize: typeScale.lg.size, fontWeight: "800" }}>{title}</Text>
      {verdict.state === "cumple" || verdict.state === "debajo" ? (
        <Text style={{ color: palette.text }}>
          {pesos(verdict.perKmCents)}/km · {pesos(verdict.perHourCents)}/h
        </Text>
      ) : null}
      <Text style={{ color: palette.textMuted, fontSize: typeScale.sm.size }}>
        Objetivo $ {target}
        {unit}
      </Text>
    </View>
  );
}

function State({
  label,
  value,
  palette,
}: {
  label: string;
  value: string;
  palette: ReturnType<typeof useSmartTheme>["palette"];
}) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
      <Text style={{ color: palette.textMuted }}>{label}</Text>
      <Text style={{ color: palette.text, fontWeight: "700" }}>{value}</Text>
    </View>
  );
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  palette,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  palette: ReturnType<typeof useSmartTheme>["palette"];
}) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ color: palette.text, fontWeight: "700" }}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={palette.textMuted}
        keyboardType="decimal-pad"
        style={field(palette)}
      />
    </View>
  );
}

function field(palette: ReturnType<typeof useSmartTheme>["palette"]) {
  return {
    minHeight: 48,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    color: palette.text,
    backgroundColor: palette.bg,
  };
}

function pesos(cents: number) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(cents / 100);
}
