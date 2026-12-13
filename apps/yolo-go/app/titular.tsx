import { useState } from "react";
import { router } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { Button, TextField, useColors } from "@yolo/ui";
import { radius, space, type as typeScale } from "@yolo/tokens";
import { useGoBooking } from "@/components/booking";

export default function Titular() {
  const color = useColors();
  const { confirm } = useGoBooking();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function send() {
    if (name.trim().length < 2 || !email.includes("@")) {
      setError("Escribí el nombre y un correo válido.");
      return;
    }
    if (!accepted) {
      setError("Tenés que aceptar los requisitos para confirmar.");
      return;
    }
    setError("");
    setLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 400));
    confirm({ name: name.trim(), email: email.trim().toLowerCase() });
    setLoading(false);
    router.push("/confirmada");
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: color.bg }}
      contentContainerStyle={{ padding: space[4], gap: space[4] }}
    >
      <Text style={{ color: color.textMuted, fontSize: typeScale.sm.size }}>
        Pedimos nombre, correo y licencia vigente. No pedimos el número de tarjeta.
      </Text>
      <Text style={{ color: color.textMuted, fontSize: typeScale.sm.size }}>
        Si cancelás antes del retiro, el cupo vuelve a quedar libre. Si no retirás el auto, la
        reserva no se usa. Una demora en la devolución no genera un cargo en esta demo.
      </Text>
      <TextField label="Nombre" value={name} onChangeText={setName} />
      <TextField
        label="Correo"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        error={error || undefined}
      />
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: accepted }}
        onPress={() => setAccepted((value) => !value)}
        style={{ flexDirection: "row", gap: space[3], alignItems: "flex-start" }}
      >
        <View
          style={{
            width: 22,
            height: 22,
            borderRadius: radius.sm,
            borderWidth: 1,
            borderColor: color.borderInput,
            backgroundColor: accepted ? color.accentGo : color.surface,
          }}
        />
        <Text style={{ flex: 1, color: color.text, fontSize: typeScale.sm.size }}>
          Tengo licencia vigente y acepto las condiciones de la reserva. Un nombre largo como Teo
          Ruiz del Camino Largo de la Costa tiene que verse entero.
        </Text>
      </Pressable>
      <Button label="Confirmar reserva" loading={loading} onPress={() => void send()} />
    </ScrollView>
  );
}
