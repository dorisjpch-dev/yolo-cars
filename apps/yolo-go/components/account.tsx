import { useState, type ComponentProps, type ReactNode } from "react";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { radius, space, type as typeScale } from "@yolo/tokens";
import { displayFont } from "@/components/font";
import { useColors, useThemeMode, type Palette } from "@yolo/ui";

export type GoAccount = { name: string; email: string };

const demo = { name: "Ada Ríos", email: "ada@yolo.dev", password: "papel-123" };

export function AccountScreen({
  account,
  onSignIn,
  onSignOut,
}: {
  account: GoAccount | null;
  onSignIn: () => void;
  onSignOut: () => void;
}) {
  const color = useColors();
  const { mode, toggle } = useThemeMode();
  return (
    <View style={{ flex: 1, paddingHorizontal: space[4] }}>
      <View style={{ gap: 4, paddingTop: space[2] }}>
        <Text style={{ color: color.text, fontSize: 34, ...displayFont }}>Cuenta</Text>
        <Text style={{ color: color.textMuted, fontSize: 16 }}>
          Tu perfil y la configuración de esta demo
        </Text>
      </View>
      {account ? (
        <View
          style={{
            flex: 1,
            justifyContent: "center",
            alignItems: "center",
            gap: space[3],
            paddingBottom: space[6],
          }}
        >
          <View style={avatar(color)}>
            <Text style={{ color: color.accentGo, fontSize: 28, ...displayFont }}>
              {initials(account.name)}
            </Text>
          </View>
          <Text style={{ color: color.text, fontSize: 22, ...displayFont }}>{account.name}</Text>
          <Text style={{ color: color.textMuted }}>{account.email}</Text>
          <Text
            style={{
              color: color.textMuted,
              textAlign: "center",
              lineHeight: 22,
              paddingHorizontal: space[4],
            }}
          >
            La sesión vive en este dispositivo mientras la app sigue abierta.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={onSignOut}
            style={[
              pill,
              { backgroundColor: color.surface, borderWidth: 1, borderColor: color.border },
            ]}
          >
            <Ionicons name="log-out-outline" size={18} color={color.text} />
            <Text style={{ color: color.text, fontWeight: "800", fontSize: 16 }}>
              Cerrar sesión
            </Text>
          </Pressable>
        </View>
      ) : (
        <View
          style={{
            flex: 1,
            justifyContent: "center",
            alignItems: "center",
            gap: space[3],
            paddingBottom: space[6],
          }}
        >
          <View style={avatar(color)}>
            <Ionicons name="people-outline" size={34} color={color.textMuted} />
          </View>
          <Text style={{ color: color.text, fontSize: 22, ...displayFont, textAlign: "center" }}>
            Todavía no iniciaste sesión
          </Text>
          <Text
            style={{
              color: color.textMuted,
              fontSize: 16,
              textAlign: "center",
              lineHeight: 22,
              paddingHorizontal: space[5],
            }}
          >
            Ingresá para ver tus reservas en este dispositivo.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={onSignIn}
            style={[pill, { backgroundColor: color.accentGo, marginTop: space[2] }]}
          >
            <Ionicons name="people-outline" size={18} color={color.onGo} />
            <Text style={{ color: color.onGo, fontWeight: "800", fontSize: 16 }}>
              Iniciar sesión
            </Text>
          </Pressable>
        </View>
      )}
      <Pressable
        accessibilityRole="switch"
        accessibilityState={{ checked: mode === "dark" }}
        onPress={toggle}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: space[3],
          backgroundColor: color.surface,
          borderRadius: 18,
          padding: space[4],
          marginBottom: space[3],
        }}
      >
        <Ionicons name="moon-outline" size={20} color={color.text} />
        <Text style={{ flex: 1, color: color.text, fontWeight: "700" }}>Modo oscuro</Text>
        <Ionicons
          name={mode === "dark" ? "toggle" : "toggle-outline"}
          size={32}
          color={mode === "dark" ? color.accentGo : color.textMuted}
        />
      </Pressable>
      <Text
        style={{
          color: color.textMuted,
          textAlign: "center",
          fontSize: typeScale.sm.size,
          paddingBottom: space[3],
        }}
      >
        Yolo Go · demo
      </Text>
    </View>
  );
}

export function AuthSheet({
  insetsBottom,
  onClose,
  onSignedIn,
}: {
  insetsBottom: number;
  onClose: () => void;
  onSignedIn: (account: GoAccount) => void;
}) {
  const color = useColors();
  const [mode, setMode] = useState<"ingresar" | "registrarse">("ingresar");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [remember, setRemember] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  function submit() {
    const mail = email.trim().toLowerCase();
    if (mode === "registrarse") {
      if (name.trim().length < 2 || !mail.includes("@") || password.length < 4) {
        setError("Completá nombre, un correo y una contraseña de 4 caracteres.");
        return;
      }
      onSignedIn({ name: name.trim(), email: mail });
      return;
    }
    if (mail === demo.email && password === demo.password) {
      onSignedIn({ name: demo.name, email: demo.email });
      return;
    }
    setError("Ese correo o la contraseña no coinciden.");
  }

  return (
    <View
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: "flex-end",
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Cerrar"
        onPress={onClose}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: "rgba(26,24,20,0.45)",
        }}
      />
      <View
        style={{
          backgroundColor: color.surface,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          paddingHorizontal: space[4],
          paddingTop: 10,
          paddingBottom: insetsBottom + space[4],
          gap: space[3],
          maxHeight: "88%",
        }}
      >
        <View
          style={{
            alignSelf: "center",
            width: 42,
            height: 5,
            borderRadius: 3,
            backgroundColor: color.border,
          }}
        />
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ gap: space[3], paddingBottom: space[2] }}
        >
          <Text style={{ fontSize: 28, ...displayFont }}>
            <Text style={{ color: color.text }}>Yolo </Text>
            <Text style={{ color: color.accentGo }}>Go</Text>
          </Text>
          <View style={{ flexDirection: "row", gap: space[2] }}>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setMode("ingresar");
                setError("");
              }}
              style={[segment(color), mode === "ingresar" && segmentOn(color)]}
            >
              <Text
                style={{
                  color: mode === "ingresar" ? color.accentGo : color.textMuted,
                  fontWeight: "800",
                }}
              >
                Ingresar
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setMode("registrarse");
                setError("");
                setNotice("");
              }}
              style={[segment(color), mode === "registrarse" && segmentOn(color)]}
            >
              <Text
                style={{
                  color: mode === "registrarse" ? color.accentGo : color.textMuted,
                  fontWeight: "800",
                }}
              >
                Registrarse
              </Text>
            </Pressable>
          </View>
          <View style={{ gap: 4 }}>
            <Text style={{ color: color.text, fontSize: 28, ...displayFont }}>
              {mode === "ingresar" ? "Hola de nuevo" : "Creá tu cuenta"}
            </Text>
            <Text style={{ color: color.textMuted, lineHeight: 22 }}>
              {mode === "ingresar"
                ? "Ingresá para ver tus reservas en este dispositivo."
                : "La cuenta queda en la memoria de esta sesión. No se envía a un servidor."}
            </Text>
          </View>
          {mode === "registrarse" ? (
            <AuthField
              label="NOMBRE"
              value={name}
              onChangeText={setName}
              placeholder="Ada Ríos"
              autoCapitalize="words"
            />
          ) : null}
          <AuthField
            label="EMAIL"
            value={email}
            onChangeText={setEmail}
            placeholder="ada@yolo.dev"
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <AuthField
            label="CONTRASEÑA"
            value={password}
            onChangeText={setPassword}
            placeholder="••••••"
            secureTextEntry={!visible}
            autoCapitalize="none"
            trailing={
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
                onPress={() => setVisible((value) => !value)}
              >
                <Ionicons
                  name={visible ? "eye-off-outline" : "eye-outline"}
                  size={20}
                  color={color.textMuted}
                />
              </Pressable>
            }
          />
          {mode === "ingresar" ? (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: remember }}
                onPress={() => setRemember((value) => !value)}
                style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
              >
                <Ionicons
                  name={remember ? "checkbox" : "square-outline"}
                  size={22}
                  color={remember ? color.accentGo : color.textMuted}
                />
                <Text style={{ color: color.text, fontWeight: "600" }}>Recordarme</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  setNotice(
                    "En esta demo no enviamos correos. Ada entra con ada@yolo.dev y papel-123.",
                  )
                }
              >
                <Text style={{ color: color.accentGo, fontWeight: "700" }}>
                  Olvidé mi contraseña
                </Text>
              </Pressable>
            </View>
          ) : null}
          {notice ? <Text style={{ color: color.textMuted, lineHeight: 20 }}>{notice}</Text> : null}
          {error ? <Text style={{ color: color.danger }}>{error}</Text> : null}
          <Pressable
            accessibilityRole="button"
            onPress={submit}
            style={{
              minHeight: 54,
              borderRadius: radius.pill,
              backgroundColor: color.accentGo,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ color: color.onGo, fontWeight: "800", fontSize: 16 }}>
              {mode === "ingresar" ? "Iniciar sesión" : "Crear cuenta"}
            </Text>
          </Pressable>
        </ScrollView>
      </View>
    </View>
  );
}

function AuthField({
  label,
  trailing,
  ...input
}: { label: string; trailing?: ReactNode } & ComponentProps<typeof TextInput>) {
  const color = useColors();
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ color: color.textMuted, fontSize: 11, fontWeight: "800", letterSpacing: 0.6 }}>
        {label}
      </Text>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: color.field,
          borderRadius: 14,
          paddingHorizontal: 14,
          minHeight: 52,
          gap: 8,
        }}
      >
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={color.textMuted}
          style={{ flex: 1, color: color.text, fontSize: 16, paddingVertical: 12 }}
          {...input}
        />
        {trailing}
      </View>
    </View>
  );
}

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

const avatar = (color: Palette) => ({
  width: 92,
  height: 92,
  borderRadius: 46,
  backgroundColor: color.surface,
  alignItems: "center" as const,
  justifyContent: "center" as const,
});
const pill = {
  flexDirection: "row" as const,
  alignItems: "center" as const,
  gap: 8,
  borderRadius: radius.pill,
  paddingHorizontal: 22,
  minHeight: 48,
};
const segment = (color: Palette) => ({
  flex: 1,
  minHeight: 48,
  borderRadius: 16,
  backgroundColor: color.field,
  alignItems: "center" as const,
  justifyContent: "center" as const,
});
const segmentOn = (color: Palette) => ({ backgroundColor: color.goSoft });
