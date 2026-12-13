import { useState } from "react";
import { router } from "expo-router";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { quoteInstallments } from "@yolo/mock-client";
import {
  Button,
  EmptyState,
  ErrorState,
  QuoteBreakdown,
  StatusBadge,
  useColors,
  type Palette,
} from "@yolo/ui";
import { radius, space, type as typeScale } from "@yolo/tokens";
import { useDriveSession } from "@/components/session";
import { ScreenHeader, pesos, surfaceCard } from "@/components/chrome";

type Attempt = {
  id: string;
  amountCents: number;
  surchargeCents: number;
  installments: number;
  status: "redirecting" | "succeeded" | "cancelled" | "failed";
};

function centsToInput(cents: number) {
  return new Intl.NumberFormat("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

function parsePesos(value: string) {
  const clean = value.trim().replace(/\s/g, "");
  if (!clean) return null;
  let normalized = clean;
  if (clean.includes(",")) normalized = clean.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(clean)) normalized = clean.replace(/\./g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  return Math.round(Number(normalized) * 100);
}

export default function Pago() {
  const color = useColors();
  const { driver, startPayment, completePayment, pause } = useDriveSession();
  const [email, setEmail] = useState(driver?.email ?? "");
  const [amountText, setAmountText] = useState(driver ? centsToInput(driver.balanceCents) : "");
  const [amountCents, setAmountCents] = useState(driver?.balanceCents ?? 0);
  const [step, setStep] = useState<"monto" | "cuotas">("monto");
  const [payKey, setPayKey] = useState("");
  const [installments, setInstallments] = useState(1);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [fieldError, setFieldError] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (!driver) {
    return (
      <View style={{ flex: 1, backgroundColor: color.bg }}>
        <ScreenHeader title="Pagar saldo" />
        <EmptyState title="Todavía no hay sesión" body="Entrá con tu correo para pagar el saldo." />
      </View>
    );
  }

  if (driver.balanceCents <= 0 && !attempt) {
    return (
      <View style={{ flex: 1, backgroundColor: color.bg }}>
        <ScreenHeader title="Pagar saldo" />
        <EmptyState
          title="No hay saldo pendiente"
          body="Cuando la cuenta tenga un importe, vas a poder elegir cuánto pagar."
        />
      </View>
    );
  }

  const account = driver;
  const plans = amountCents > 0 ? quoteInstallments(amountCents) : [];
  const selected = plans.find((plan) => plan.installments === installments) ?? plans[0];

  function continueToPlans() {
    setFieldError("");
    if (!email.includes("@")) {
      setFieldError("Ingresá un correo válido.");
      return;
    }
    const cents = parsePesos(amountText);
    if (cents === null) {
      setFieldError("Usá hasta 2 decimales.");
      return;
    }
    if (cents < 10_000) {
      setFieldError("El mínimo es $ 100,00.");
      return;
    }
    if (cents > account.balanceCents) {
      setFieldError("El monto no puede pasar la deuda.");
      return;
    }
    setAmountCents(cents);
    setInstallments(1);
    setPayKey(`${account.id}-${cents}-${Date.now()}`);
    setStep("cuotas");
  }

  async function begin() {
    setError("");
    setLoading(true);
    const gate = await pause();
    if (!gate.ok) {
      setLoading(false);
      setError("No hubo conexión. El pago no se inició.");
      return;
    }
    const result = startPayment(installments, amountCents, payKey);
    setLoading(false);
    if (!result.ok) {
      setError(
        result.error === "bloqueada"
          ? "Esta cuenta está bloqueada."
          : result.error === "monto"
            ? "Revisá el monto."
            : "No hay saldo para iniciar el pago.",
      );
      return;
    }
    setAttempt(result.payment);
  }

  async function finish(outcome: "succeeded" | "cancelled" | "failed") {
    if (!attempt) return;
    setLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 400));
    const payment = completePayment(attempt.id, outcome);
    setAttempt(payment);
    setLoading(false);
  }

  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <ScreenHeader
        title="Pagar saldo"
        onBack={step === "cuotas" && !attempt ? () => setStep("monto") : undefined}
      />
      <ScrollView
        contentContainerStyle={{ padding: space[4], gap: space[4] }}
        keyboardShouldPersistTaps="handled"
      >
        {step === "monto" && !attempt ? (
          <View style={[surfaceCard(color), { gap: space[4] }]}>
            <View style={{ gap: space[2] }}>
              <Text
                style={{
                  color: color.text,
                  fontSize: typeScale.lg.size,
                  fontWeight: "800",
                  textAlign: "center",
                }}
              >
                ¡Hola {driver.name}! 👋
              </Text>
              <Text
                style={{
                  color: color.text,
                  fontSize: typeScale.base.size,
                  textAlign: "center",
                  lineHeight: 22,
                }}
              >
                Tenés una deuda de{" "}
                <Text style={{ fontWeight: "800" }}>{pesos(driver.balanceCents)}</Text>.{"\n"}
                ¿Cuánto querés pagar hoy?
              </Text>
            </View>
            <View style={{ gap: space[2] }}>
              <Text style={{ color: color.text, fontWeight: "700" }}>Email</Text>
              <View style={field(color)}>
                <Ionicons name="mail-outline" size={16} color={color.textMuted} />
                <TextInput
                  accessibilityLabel="Email"
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  style={input(color)}
                />
              </View>
            </View>
            <View style={{ gap: space[2] }}>
              <Text style={{ color: color.text, fontWeight: "700" }}>Monto a pagar</Text>
              <View style={field(color)}>
                <View style={pesoBadge(color)}>
                  <Text style={{ color: color.text, fontWeight: "800" }}>$</Text>
                </View>
                <TextInput
                  accessibilityLabel="Monto a pagar"
                  value={amountText}
                  onChangeText={setAmountText}
                  keyboardType="decimal-pad"
                  style={input(color)}
                />
              </View>
              <Text
                style={{
                  color: fieldError ? color.danger : color.textMuted,
                  fontSize: typeScale.sm.size,
                }}
              >
                {fieldError || "Podés ingresar hasta 2 decimales. Mínimo: $100"}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={continueToPlans}
              style={continueButton(color)}
            >
              <Text style={{ color: color.onInk, fontWeight: "700", fontSize: 16 }}>
                Continuar al pago
              </Text>
              <Ionicons name="arrow-forward" size={16} color={color.accent} />
            </Pressable>
          </View>
        ) : null}

        {error ? <ErrorState title="No se pudo iniciar" body={error} /> : null}
        {attempt?.status === "succeeded" ? (
          <View style={{ gap: space[4] }}>
            <StatusBadge label="Pago acreditado" tone="success" />
            <Text style={{ color: color.text }}>El saldo ya se descontó una sola vez.</Text>
            <Button label="Volver al inicio" onPress={() => router.replace("/home")} />
          </View>
        ) : null}
        {attempt?.status === "cancelled" ? (
          <StatusBadge label="Pago cancelado" tone="warning" />
        ) : null}
        {attempt?.status === "failed" ? <StatusBadge label="Pago rechazado" tone="danger" /> : null}
        {attempt && attempt.status !== "succeeded" ? (
          <QuoteBreakdown
            rows={[
              { label: "Monto", cents: attempt.amountCents },
              { label: "Recargo", cents: attempt.surchargeCents },
            ]}
            totalCents={attempt.amountCents + attempt.surchargeCents}
          />
        ) : null}
        {step === "cuotas" && !attempt && selected ? (
          <View style={{ gap: space[3] }}>
            <Text style={{ color: color.textMuted }}>
              Elegí de 1 a 6 cuotas. Cada cuota extra suma un 5 %. Esto simula la vuelta del pago.
            </Text>
            {plans.map((plan) => {
              const selectedPlan = installments === plan.installments;
              return (
                <Pressable
                  key={plan.installments}
                  onPress={() => setInstallments(plan.installments)}
                  style={[
                    surfaceCard(color),
                    { borderWidth: 1, borderColor: selectedPlan ? color.accent : "transparent" },
                  ]}
                >
                  <Text style={{ color: color.text, fontWeight: "700" }}>
                    {plan.installments === 1 ? "1 cuota" : `${plan.installments} cuotas`}
                  </Text>
                  <Text style={{ color: color.textMuted }}>
                    {plan.surchargeCents === 0 ? "Sin recargo" : pesos(plan.totalCents)}
                  </Text>
                </Pressable>
              );
            })}
            <QuoteBreakdown
              rows={[
                { label: "Monto", cents: amountCents },
                { label: "Recargo", cents: selected.surchargeCents },
              ]}
              totalCents={selected.totalCents}
            />
            <Button label="Iniciar pago" loading={loading} onPress={() => void begin()} />
          </View>
        ) : null}
        {attempt?.status === "redirecting" ? (
          <View style={{ gap: space[3] }}>
            <Button
              label="El pago resultó"
              loading={loading}
              onPress={() => void finish("succeeded")}
            />
            <Button
              label="Cancelar el pago"
              variant="secondary"
              loading={loading}
              onPress={() => void finish("cancelled")}
            />
            <Button
              label="El pago falló"
              variant="danger"
              loading={loading}
              onPress={() => void finish("failed")}
            />
          </View>
        ) : null}
        {attempt && attempt.status !== "succeeded" && attempt.status !== "redirecting" ? (
          <Button
            label="Volver al inicio"
            variant="secondary"
            onPress={() => router.replace("/home")}
          />
        ) : null}
      </ScrollView>
    </View>
  );
}

const field = (color: Palette) => ({
  flexDirection: "row" as const,
  alignItems: "center" as const,
  gap: space[2],
  borderWidth: 1,
  borderColor: color.border,
  borderRadius: 16,
  backgroundColor: color.bg,
  paddingHorizontal: space[3],
  minHeight: 52,
});

const input = (color: Palette) => ({
  flex: 1,
  color: color.text,
  fontSize: 16,
  paddingVertical: 12,
});

const pesoBadge = (color: Palette) => ({
  width: 28,
  height: 28,
  borderRadius: radius.pill,
  backgroundColor: color.accentSoft,
  alignItems: "center" as const,
  justifyContent: "center" as const,
});

const continueButton = (color: Palette) => ({
  flexDirection: "row" as const,
  alignItems: "center" as const,
  justifyContent: "center" as const,
  gap: 8,
  backgroundColor: color.ink,
  borderRadius: 16,
  minHeight: 54,
});
