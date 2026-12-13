import { useEffect, useState } from "react";
import { Link, router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import {
  Animated,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { space, type as typeScale } from "@yolo/tokens";
import { useDriveSession } from "@/components/session";
import { useColors, type Palette } from "@yolo/ui";

const parkingPhoto =
  "https://images.unsplash.com/photo-1506521781263-d8422e82f27a?auto=format&fit=crop&w=1200&q=70&sat=-100";

export default function Ingreso() {
  const color = useColors();
  const { signIn, pause } = useDriveSession();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [resetNote, setResetNote] = useState(false);
  const [error, setError] = useState("");
  const [offline, setOffline] = useState(false);
  const [loading, setLoading] = useState(false);
  const [rise] = useState(() => new Animated.Value(900));

  useEffect(() => {
    if (!open) return;
    rise.setValue(900);
    Animated.timing(rise, { toValue: 0, duration: 340, useNativeDriver: true }).start();
  }, [open, rise]);

  function close() {
    Animated.timing(rise, { toValue: 900, duration: 220, useNativeDriver: true }).start(
      ({ finished }) => {
        if (finished) setOpen(false);
      },
    );
  }

  async function enter() {
    setError("");
    setOffline(false);
    if (!email.trim() || !password) {
      setError("Completá el correo y la contraseña.");
      return;
    }
    setLoading(true);
    const gate = await pause();
    if (!gate.ok) {
      setLoading(false);
      setOffline(true);
      setError("No hubo conexión.");
      return;
    }
    const result = signIn(email, password);
    setLoading(false);
    if (!result.ok) {
      setError(
        result.error === "bloqueada"
          ? "Esta cuenta está bloqueada."
          : "El correo o la contraseña no coinciden.",
      );
      return;
    }
    router.replace("/home");
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#141210" }}>
      <Image
        source={{ uri: parkingPhoto }}
        style={StyleSheet.absoluteFill}
        resizeMode="cover"
        accessibilityLabel="Estacionamiento"
      />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(20,18,16,0.35)" }]} />
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          paddingHorizontal: 28,
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
        }}
      >
        <View style={card(color)}>
          <Wordmark />
          <Text style={hello(color)}>Hola</Text>
          <Text style={helloDetail(color)}>Entrá para seguir con tu cuenta.</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setOpen(true)}
            style={primaryButton(color)}
          >
            <Text style={primaryLabel(color)}>Iniciar sesión</Text>
          </Pressable>
        </View>
      </View>
      {open ? (
        <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar"
            onPress={close}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(20,18,16,0.55)",
            }}
          />
          <Animated.View
            style={[
              browserSheet(color),
              { top: insets.top + 10, transform: [{ translateY: rise }] },
            ]}
          >
            <View style={browserBar}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cerrar ingreso"
                onPress={close}
                style={browserCircle(color)}
              >
                <Ionicons name="close" size={20} color={color.text} />
              </Pressable>
              <Text
                style={{
                  flex: 1,
                  textAlign: "center",
                  color: color.textMuted,
                  fontSize: typeScale.sm.size,
                }}
                numberOfLines={1}
              >
                ingreso.yolo.dev
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Completar con una cuenta de prueba"
                onPress={() => {
                  setEmail("mora@yolo.dev");
                  setPassword("papel-123");
                  setError("");
                }}
                style={browserCircle(color)}
              >
                <Ionicons name="ellipsis-horizontal" size={18} color={color.text} />
              </Pressable>
            </View>
            <View style={{ height: 2, backgroundColor: color.accent }} />
            <KeyboardAvoidingView
              behavior={Platform.OS === "ios" ? "padding" : undefined}
              style={{ flex: 1 }}
            >
              <ScrollView
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{
                  paddingHorizontal: space[5],
                  paddingTop: space[6],
                  paddingBottom: space[5],
                  gap: space[3],
                }}
              >
                <View style={{ alignItems: "center", gap: space[3], marginBottom: space[4] }}>
                  <Wordmark />
                  <Text style={{ color: color.text, fontSize: typeScale.lg.size }}>
                    Entrá a tu cuenta
                  </Text>
                </View>
                <TextInput
                  accessibilityLabel="Correo electrónico"
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  placeholder="Correo electrónico"
                  placeholderTextColor={color.textMuted}
                  style={field(color)}
                />
                <View>
                  <TextInput
                    accessibilityLabel="Contraseña"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    placeholder="Contraseña"
                    placeholderTextColor={color.textMuted}
                    style={[field(color), { paddingRight: 48 }]}
                  />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                    onPress={() => setShowPassword((current) => !current)}
                    style={eyeButton}
                  >
                    <Ionicons
                      name={showPassword ? "eye-off-outline" : "eye-outline"}
                      size={20}
                      color={color.textMuted}
                    />
                  </Pressable>
                </View>
                <Text
                  style={{ color: color.textMuted, fontSize: typeScale.sm.size, lineHeight: 20 }}
                >
                  Para probar: mora@yolo.dev · papel-123. También teo@yolo.dev e ines@yolo.dev.
                </Text>
                <Pressable accessibilityRole="button" onPress={() => setResetNote(true)}>
                  <Text
                    style={{ color: color.text, fontWeight: "700", fontSize: typeScale.sm.size }}
                  >
                    Olvidé la contraseña
                  </Text>
                </Pressable>
                {resetNote ? (
                  <Text
                    style={{ color: color.textMuted, fontSize: typeScale.sm.size, lineHeight: 20 }}
                  >
                    En esta demo no enviamos correos. Las cuentas de prueba usan la clave papel-123.
                  </Text>
                ) : null}
                {error ? (
                  <Text style={{ color: color.danger, fontSize: typeScale.sm.size }}>{error}</Text>
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  disabled={loading}
                  onPress={() => void enter()}
                  style={[
                    primaryButton(color),
                    { marginTop: space[2], opacity: loading ? 0.7 : 1 },
                  ]}
                >
                  <Text style={primaryLabel(color)}>{loading ? "Entrando…" : "Continuar"}</Text>
                </Pressable>
                {offline ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => void enter()}
                    style={retryButton(color)}
                  >
                    <Text style={{ color: color.text, fontWeight: "700" }}>Reintentar</Text>
                  </Pressable>
                ) : null}
                <Link href="/demo" style={{ color: color.textMuted, fontSize: typeScale.sm.size }}>
                  Panel de demo
                </Link>
              </ScrollView>
            </KeyboardAvoidingView>
            <View style={[browserFooter(color), { paddingBottom: Math.max(insets.bottom, 12) }]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Volver"
                onPress={close}
                style={browserCircle(color)}
              >
                <Ionicons name="chevron-back" size={20} color={color.textMuted} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cerrar"
                onPress={close}
                style={browserCircle(color)}
              >
                <Ionicons name="close" size={18} color={color.text} />
              </Pressable>
            </View>
          </Animated.View>
        </View>
      ) : null}
    </View>
  );
}

function Wordmark() {
  const color = useColors();
  return (
    <Text style={{ textAlign: "center", color: color.text, fontSize: 32, letterSpacing: -0.6 }}>
      <Text style={{ fontWeight: "500" }}>Yolo </Text>
      <Text style={{ fontWeight: "800" }}>Drive</Text>
    </Text>
  );
}

const card = (color: Palette) => ({
  backgroundColor: color.surface,
  borderRadius: 22,
  paddingHorizontal: space[5],
  paddingTop: space[6],
  paddingBottom: space[5],
  gap: space[2],
  shadowColor: "#141210",
  shadowOpacity: 0.18,
  shadowRadius: 24,
  shadowOffset: { width: 0, height: 12 },
  elevation: 8,
});

const hello = (color: Palette) => ({
  color: color.text,
  fontSize: 22,
  fontWeight: "800" as const,
  textAlign: "center" as const,
  marginTop: space[4],
});

const helloDetail = (color: Palette) => ({
  color: color.textMuted,
  fontSize: typeScale.base.size,
  textAlign: "center" as const,
  marginBottom: space[4],
});

const primaryButton = (color: Palette) => ({
  minHeight: 52,
  borderRadius: 10,
  backgroundColor: color.accent,
  alignItems: "center" as const,
  justifyContent: "center" as const,
});

const primaryLabel = (color: Palette) => ({
  color: color.onAccent,
  fontSize: 16,
  fontWeight: "700" as const,
});

const browserSheet = (color: Palette) => ({
  position: "absolute" as const,
  left: 0,
  right: 0,
  bottom: 0,
  backgroundColor: color.surface,
  borderTopLeftRadius: 22,
  borderTopRightRadius: 22,
  overflow: "hidden" as const,
});

const browserBar = {
  flexDirection: "row" as const,
  alignItems: "center" as const,
  gap: space[2],
  paddingHorizontal: space[3],
  paddingTop: space[3],
  paddingBottom: space[2],
};

const browserFooter = (color: Palette) => ({
  flexDirection: "row" as const,
  alignItems: "center" as const,
  justifyContent: "space-between" as const,
  paddingHorizontal: space[5],
  paddingTop: space[2],
  borderTopWidth: StyleSheet.hairlineWidth,
  borderTopColor: color.border,
});

const browserCircle = (color: Palette) => ({
  width: 36,
  height: 36,
  borderRadius: 18,
  backgroundColor: color.bg,
  alignItems: "center" as const,
  justifyContent: "center" as const,
});

const field = (color: Palette) => ({
  minHeight: 52,
  borderWidth: 1,
  borderColor: "#D9D4CC",
  borderRadius: 8,
  paddingHorizontal: space[3],
  color: color.text,
  fontSize: 16,
  backgroundColor: color.surface,
});

const eyeButton = {
  position: "absolute" as const,
  right: 4,
  top: 0,
  bottom: 0,
  width: 44,
  alignItems: "center" as const,
  justifyContent: "center" as const,
};

const retryButton = (color: Palette) => ({
  minHeight: 48,
  borderRadius: 10,
  borderWidth: 1,
  borderColor: color.border,
  alignItems: "center" as const,
  justifyContent: "center" as const,
});
