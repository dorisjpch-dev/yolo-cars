import { Stack } from "expo-router";
import { ThemeRoot, useColors, useThemeMode } from "@yolo/ui";
import { StatusBar } from "expo-status-bar";

import { DriveSession } from "@/components/session";

export { ErrorBoundary } from "expo-router";

export default function RootLayout() {
  return (
    <ThemeRoot app="drive">
      <DriveStack />
    </ThemeRoot>
  );
}

function DriveStack() {
  const color = useColors();
  const { mode } = useThemeMode();
  return (
    <>
      <StatusBar style={mode === "dark" ? "light" : "dark"} />
      <DriveSession>
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: color.bg },
            headerTintColor: color.text,
            contentStyle: { backgroundColor: color.bg },
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="home" options={{ headerShown: false }} />
          <Stack.Screen name="cuenta" options={{ headerShown: false }} />
          <Stack.Screen name="actividad" options={{ title: "Actividad" }} />
          <Stack.Screen name="pago" options={{ headerShown: false }} />
          <Stack.Screen name="viajes" options={{ headerShown: false }} />
          <Stack.Screen name="vehiculo" options={{ title: "Vehículo" }} />
          <Stack.Screen name="documentos" options={{ headerShown: false }} />
          <Stack.Screen name="contactos" options={{ headerShown: false }} />
          <Stack.Screen name="demo" options={{ title: "Demo" }} />
        </Stack>
      </DriveSession>
    </>
  );
}
