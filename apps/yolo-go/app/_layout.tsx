import { Stack } from "expo-router";
import { BricolageGrotesque_800ExtraBold, useFonts } from "@expo-google-fonts/bricolage-grotesque";
import { View } from "react-native";
import { ThemeRoot, useColors, useThemeMode } from "@yolo/ui";
import { StatusBar } from "expo-status-bar";

import { GoBooking } from "@/components/booking";
import { GoHeader } from "@/components/chrome";

export { ErrorBoundary } from "expo-router";

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ BricolageGrotesque_800ExtraBold });
  if (!fontsLoaded && !fontError) return null;

  return (
    <ThemeRoot app="go" followSystem>
      <GoStack />
    </ThemeRoot>
  );
}

function GoStack() {
  const color = useColors();
  const { mode } = useThemeMode();
  return (
    <>
      <StatusBar style={mode === "dark" ? "light" : "dark"} />
      <GoBooking>
        <Stack
          screenOptions={{
            header: ({ options }) => (
              <View style={{ backgroundColor: color.bg }}>
                <GoHeader title={options.title ?? ""} />
              </View>
            ),
            contentStyle: { backgroundColor: color.bg },
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="resultados" options={{ headerShown: false }} />
          <Stack.Screen name="categoria" options={{ title: "Categoría" }} />
          <Stack.Screen name="cobertura" options={{ headerShown: false }} />
          <Stack.Screen name="adicionales" options={{ title: "Adicionales" }} />
          <Stack.Screen name="total" options={{ title: "Total" }} />
          <Stack.Screen name="pago" options={{ headerShown: false }} />
          <Stack.Screen name="titular" options={{ title: "Titular" }} />
          <Stack.Screen name="confirmada" options={{ title: "Confirmada" }} />
          <Stack.Screen name="historial" options={{ title: "Historial" }} />
          <Stack.Screen name="reserva" options={{ title: "Reserva" }} />
          <Stack.Screen name="sucursales" options={{ title: "Sucursales" }} />
        </Stack>
      </GoBooking>
    </>
  );
}
