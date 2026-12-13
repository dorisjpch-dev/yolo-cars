import { useState } from "react";
import { Link, router } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { Button, TextField } from "@yolo/ui";
import { radius, shadow, space, type as typeScale } from "@yolo/tokens";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSmartSession } from "@/components/session";
import { Wordmark } from "@/components/chrome";
import { useSmartTheme } from "@/components/theme";

export default function Ingreso() {
  const { signIn } = useSmartSession();
  const { palette } = useSmartTheme();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [biometric, setBiometric] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);

  async function enter() {
    setError("");
    if (!email.trim() || !password) {
      setError("Completá el correo y la clave.");
      return;
    }
    setLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 400));
    const result = signIn(email, password);
    setLoading(false);
    if (!result.ok) {
      setError(
        result.error === "pendiente"
          ? "Esta cuenta todavía no verificó el correo."
          : "El correo o la clave no coinciden.",
      );
      return;
    }
    router.replace("/meta");
  }

  function acceptBiometric() {
    const result = signIn("nora@yolo.dev", "papel-123");
    if (result.ok) router.replace("/meta");
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.bg }}
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: "center",
        padding: space[4],
        paddingTop: insets.top + space[6],
        paddingBottom: insets.bottom + space[5],
        gap: space[5],
      }}
      keyboardShouldPersistTaps="handled"
    >
      <View style={{ gap: space[2], alignItems: "center" }}>
        <Wordmark size={36} />
        <Text
          style={{
            color: palette.textMuted,
            fontSize: typeScale.base.size,
            lineHeight: 22,
            textAlign: "center",
          }}
        >
          Compará cada oferta contra la ganancia mínima que definiste.
        </Text>
      </View>
      <View
        style={{
          backgroundColor: palette.surface,
          borderRadius: radius.lg,
          padding: space[4],
          gap: space[3],
          ...shadow.card,
        }}
      >
        <TextField
          label="Correo"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          error={error || undefined}
        />
        <TextField label="Clave" value={password} onChangeText={setPassword} secureTextEntry />
        <Button label="Entrar" loading={loading} onPress={() => void enter()} />
        <Button
          label="Simular biometría"
          variant="secondary"
          onPress={() => {
            setError("");
            setBiometric(true);
          }}
        />
        {biometric ? (
          <View style={{ gap: space[2] }}>
            <Text style={{ color: palette.textMuted, fontSize: typeScale.sm.size }}>
              Esto no lee la huella ni la cara del dispositivo. Aceptar entra como Nora. Cancelar no
              abre sesión.
            </Text>
            <Button label="Aceptar biometría" onPress={acceptBiometric} />
            <Button
              label="Cancelar biometría"
              variant="ghost"
              onPress={() => {
                setBiometric(false);
                setError("Biometría cancelada.");
              }}
            />
          </View>
        ) : null}
      </View>
      <View style={{ alignItems: "center", gap: space[1] }}>
        <Text style={{ color: palette.textMuted }}>¿Todavía no tenés cuenta?</Text>
        <Link
          href="/registro"
          style={{ color: palette.accentSmart, fontWeight: "700", paddingVertical: space[2] }}
        >
          Crear cuenta
        </Link>
      </View>
      <View style={{ alignItems: "center", gap: space[2] }}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: demoOpen }}
          onPress={() => setDemoOpen((open) => !open)}
          style={{ minHeight: 44, justifyContent: "center" }}
        >
          <Text style={{ color: palette.textMuted, fontSize: typeScale.sm.size }}>
            Panel de demo
          </Text>
        </Pressable>
        {demoOpen ? (
          <View style={{ alignSelf: "stretch", gap: space[2] }}>
            <Button
              label="Laboratorio: leer la oferta"
              variant="secondary"
              onPress={() => router.push("/laboratorio")}
            />
            <Button label="Ajustes" variant="secondary" onPress={() => router.push("/ajustes")} />
            <Text style={{ color: palette.textMuted, fontSize: typeScale.xs.size }}>
              Semillas: lina@yolo.dev sin historial, nora@yolo.dev con una decisión. Clave
              papel-123.
            </Text>
          </View>
        ) : null}
      </View>
    </ScrollView>
  );
}
