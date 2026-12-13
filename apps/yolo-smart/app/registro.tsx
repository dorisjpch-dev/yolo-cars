import { useState } from "react";
import { router } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { Button, TextField } from "@yolo/ui";
import { radius, space, type as typeScale } from "@yolo/tokens";
import { useSmartSession } from "@/components/session";
import { useSmartTheme } from "@/components/theme";
import { Wordmark } from "@/components/chrome";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function Registro() {
  const { signUp, verify } = useSmartSession();
  const { palette } = useSmartTheme();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<"datos" | "codigo">("datos");
  const [name, setName] = useState("");
  const [lastName, setLastName] = useState("");
  const [gender, setGender] = useState("Masculino");
  const [phone, setPhone] = useState("");
  const [dni, setDni] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function create() {
    const fullName = `${name.trim()} ${lastName.trim()}`.trim();
    if (name.trim().length < 2 || !email.includes("@") || password.length < 4) {
      setError("Escribí un nombre, un correo válido y una clave de al menos 4 caracteres.");
      return;
    }
    setError("");
    setLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 400));
    const result = signUp({ name: fullName, email, password });
    setLoading(false);
    if (!result.ok) {
      setError("Ese correo ya tiene una cuenta.");
      return;
    }
    setStep("codigo");
  }

  async function confirm() {
    setLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 400));
    const result = verify(email, code);
    setLoading(false);
    if (!result.ok) {
      setError("El código no coincide. En esta demo el código es 4821.");
      return;
    }
    router.replace("/meta");
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.bg }}
      contentContainerStyle={{
        padding: space[5],
        paddingTop: insets.top + space[5],
        gap: space[4],
      }}
    >
      <Wordmark size={28} />
      {step === "datos" ? null : (
        <Text style={{ color: palette.text, fontSize: typeScale.lg.size, fontWeight: "600" }}>
          Verificá el correo
        </Text>
      )}
      {step === "datos" ? (
        <>
          <TextField label="Nombre" placeholder="Nombre" value={name} onChangeText={setName} />
          <TextField
            label="Apellido"
            placeholder="Apellido"
            value={lastName}
            onChangeText={setLastName}
          />
          <View style={{ gap: space[1] }}>
            <Text style={{ color: palette.textMuted, fontSize: typeScale.sm.size }}>Género</Text>
            <View
              style={{
                flexDirection: "row",
                padding: 4,
                borderRadius: radius.md,
                backgroundColor: palette.surface,
              }}
            >
              {["Masculino", "Femenino", "Otros"].map((option) => {
                const selected = gender === option;
                return (
                  <Pressable
                    key={option}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    onPress={() => setGender(option)}
                    style={{
                      flex: 1,
                      minHeight: 44,
                      borderRadius: radius.sm,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: selected ? palette.accentSmart : "transparent",
                    }}
                  >
                    <Text
                      style={{
                        color: selected ? palette.onAccent : palette.textMuted,
                        fontSize: typeScale.sm.size,
                        fontWeight: "700",
                      }}
                    >
                      {option}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <TextField
            label="Número de celular"
            placeholder="11-9999-9999"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />
          <TextField
            label="Email"
            placeholder="mail@gmail.com"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <TextField
            label="DNI"
            placeholder="12.345.678"
            value={dni}
            onChangeText={setDni}
            keyboardType="number-pad"
          />
          <TextField
            label="Clave"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            error={error || undefined}
          />
          <Button label="Crear cuenta" loading={loading} onPress={() => void create()} />
          <Pressable
            accessibilityRole="link"
            onPress={() => router.back()}
            style={{ minHeight: 44, alignItems: "center", justifyContent: "center" }}
          >
            <Text style={{ color: palette.accentSmart, fontWeight: "600" }}>Ya tengo cuenta</Text>
          </Pressable>
        </>
      ) : (
        <>
          <Text style={{ color: palette.textMuted, fontSize: typeScale.sm.size }}>
            Te enviamos un código a {email}. En esta demo el código es 4821.
          </Text>
          <TextField
            label="Código"
            value={code}
            onChangeText={setCode}
            keyboardType="number-pad"
            error={error || undefined}
          />
          <Button label="Verificar" loading={loading} onPress={() => void confirm()} />
        </>
      )}
    </ScrollView>
  );
}
