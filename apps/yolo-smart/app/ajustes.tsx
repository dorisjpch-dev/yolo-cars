import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Platform, Pressable, Switch, Text, View, type ViewStyle } from "react-native";
import { Button } from "@yolo/ui";
import { radius, shadow, space, type as typeScale } from "@yolo/tokens";
import { useSmartSession } from "@/components/session";
import { useSmartTheme } from "@/components/theme";

export default function Ajustes() {
  const { signOut } = useSmartSession();
  const { mode, setMode, palette } = useSmartTheme();
  const group: ViewStyle = {
    backgroundColor: palette.surface,
    borderRadius: radius.lg,
    overflow: "hidden",
    ...shadow.card,
  };
  const row: ViewStyle = {
    minHeight: 64,
    paddingHorizontal: space[4],
    flexDirection: "row",
    alignItems: "center",
    gap: space[3],
  };

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg, padding: space[4], gap: space[5] }}>
      <View style={group}>
        <View style={row}>
          <Ionicons name="moon-outline" size={22} color={palette.text} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: palette.text, fontSize: typeScale.base.size, fontWeight: "600" }}>
              Tema oscuro
            </Text>
            <Text style={{ color: palette.textMuted, fontSize: typeScale.sm.size }}>
              Se mantiene hasta recargar la app.
            </Text>
          </View>
          <Switch
            accessibilityLabel="Tema oscuro"
            value={mode === "dark"}
            onValueChange={(on) => setMode(on ? "dark" : "light")}
            trackColor={{ true: palette.accentSmart }}
            thumbColor={palette.text}
          />
        </View>
        <View style={{ height: 1, backgroundColor: palette.border }} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Laboratorio: leer la oferta"
          onPress={() => router.push("/laboratorio")}
          style={row}
        >
          <Ionicons name="flask-outline" size={22} color={palette.text} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: palette.text, fontSize: typeScale.base.size, fontWeight: "600" }}>
              Laboratorio
            </Text>
            <Text style={{ color: palette.textMuted, fontSize: typeScale.sm.size }}>
              Leer una oferta y calcular el veredicto.
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={palette.textMuted} />
        </Pressable>
      </View>
      {__DEV__ && Platform.OS === "ios" ? (
        <Text style={{ color: palette.textMuted, fontSize: typeScale.sm.size, lineHeight: 20 }}>
          En iOS el laboratorio calcula a mano. No captura la pantalla de otra app.
        </Text>
      ) : null}
      <Button
        label="Cerrar sesión"
        variant="ghost"
        onPress={() => {
          signOut();
          router.replace("/");
        }}
      />
    </View>
  );
}
