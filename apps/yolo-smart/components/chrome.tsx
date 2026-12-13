import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { radius, space, type as typeScale } from "@yolo/tokens";
import { useSmartTheme } from "@/components/theme";

export function Wordmark({ size = 24 }: { size?: number }) {
  const { palette } = useSmartTheme();
  return (
    <Text style={{ color: palette.text, fontSize: size, letterSpacing: -0.5 }}>
      Yolo <Text style={{ fontWeight: "800" }}>Smart</Text>
    </Text>
  );
}

function SquareButton({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  const { palette } = useSmartTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 44,
        height: 44,
        borderRadius: radius.md,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: palette.surface,
        borderWidth: 1,
        borderColor: palette.border,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Ionicons name={icon} size={22} color={palette.text} />
    </Pressable>
  );
}

// Header for every screen after login. The home (meta) shows the wordmark and a menu button; the
// rest show a back button and the title.
export function AppBar({
  title,
  home,
  canGoBack,
}: {
  title: string;
  home: boolean;
  canGoBack: boolean;
}) {
  const insets = useSafeAreaInsets();
  const { palette } = useSmartTheme();
  return (
    <View
      style={{
        backgroundColor: palette.bg,
        paddingTop: insets.top + space[2],
        paddingBottom: space[3],
        paddingHorizontal: space[4],
        flexDirection: "row",
        alignItems: "center",
        gap: space[3],
      }}
    >
      {home ? (
        <>
          <View style={{ flex: 1 }}>
            <Wordmark />
          </View>
          <SquareButton icon="menu" label="Ajustes" onPress={() => router.push("/ajustes")} />
        </>
      ) : (
        <>
          {canGoBack ? (
            <SquareButton icon="arrow-back" label="Volver" onPress={() => router.back()} />
          ) : null}
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            style={{
              flex: 1,
              color: palette.text,
              fontSize: typeScale.lg.size,
              fontWeight: "700",
            }}
          >
            {title}
          </Text>
        </>
      )}
    </View>
  );
}
