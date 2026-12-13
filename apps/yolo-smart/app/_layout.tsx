import { Stack } from "expo-router";
import { SmartSession } from "@/components/session";
import { AppBar } from "@/components/chrome";
import { SmartTheme, useSmartTheme } from "@/components/theme";

export { ErrorBoundary } from "expo-router";

export default function RootLayout() {
  return (
    <SmartTheme>
      <SmartStack />
    </SmartTheme>
  );
}

function SmartStack() {
  const { palette } = useSmartTheme();
  return (
    <SmartSession>
      <Stack
        screenOptions={{
          header: ({ options, route, back }) => (
            <AppBar
              title={options.title ?? ""}
              home={route.name === "meta"}
              canGoBack={Boolean(back)}
            />
          ),
          contentStyle: { backgroundColor: palette.bg },
        }}
      >
        <Stack.Screen name="index" options={{ title: "Ingreso", headerShown: false }} />
        <Stack.Screen name="registro" options={{ title: "Cuenta nueva", headerShown: false }} />
        <Stack.Screen name="meta" options={{ title: "Meta" }} />
        <Stack.Screen name="viaje" options={{ title: "Viaje de ejemplo" }} />
        <Stack.Screen name="oferta" options={{ title: "Oferta" }} />
        <Stack.Screen name="veredicto" options={{ title: "Veredicto" }} />
        <Stack.Screen name="historial" options={{ title: "Historial" }} />
        <Stack.Screen name="ajustes" options={{ title: "Ajustes" }} />
        <Stack.Screen name="laboratorio" options={{ title: "Laboratorio Smart" }} />
      </Stack>
    </SmartSession>
  );
}
