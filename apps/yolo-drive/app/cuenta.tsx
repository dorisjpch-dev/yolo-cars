import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { EmptyState, ErrorState, Skeleton, useColors } from "@yolo/ui";
import { space, type as typeScale } from "@yolo/tokens";
import { useDriveSession } from "@/components/session";
import {
  IconBubble,
  ScreenHeader,
  fecha,
  pesos,
  sectionLabel,
  surfaceCard,
} from "@/components/chrome";

export default function Cuenta() {
  const color = useColors();
  const { driver, ledger, pause } = useDriveSession();
  const [ready, setReady] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const entries = ledger();

  useFocusEffect(
    useCallback(() => {
      let live = true;
      setReady("loading");
      void attempt;
      void pause().then((result) => {
        if (live) setReady(result.ok ? "ready" : "error");
      });
      return () => {
        live = false;
      };
    }, [attempt, pause]),
  );

  if (!driver) {
    return (
      <View style={{ flex: 1, backgroundColor: color.bg }}>
        <ScreenHeader title="Cuenta corriente" />
        <EmptyState title="Todavía no hay sesión" body="Entrá con tu correo para ver la cuenta." />
      </View>
    );
  }

  if (ready === "error") {
    return (
      <View style={{ flex: 1, backgroundColor: color.bg }}>
        <ScreenHeader title="Cuenta corriente" />
        <ErrorState
          title="No se pudo cargar la cuenta"
          body="La próxima lectura puede volver a intentar."
          onRetry={() => setAttempt((current) => current + 1)}
        />
      </View>
    );
  }

  if (ready === "loading") {
    return (
      <View style={{ flex: 1, backgroundColor: color.bg }}>
        <ScreenHeader title="Cuenta corriente" />
        <View style={{ padding: space[4], gap: space[3] }}>
          <Skeleton style={{ height: 88, borderRadius: 22 }} />
          <Skeleton style={{ height: 72, borderRadius: 22 }} />
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <ScreenHeader title="Cuenta corriente" />
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: space[4],
          paddingBottom: space[6],
          gap: space[3],
        }}
      >
        <View
          style={{
            backgroundColor: color.accent,
            borderRadius: 22,
            padding: space[4],
            flexDirection: "row",
            alignItems: "flex-end",
            justifyContent: "space-between",
          }}
        >
          <View style={{ gap: 4 }}>
            <Text style={[sectionLabel(color), { color: color.onAccentDanger }]}>A PAGAR</Text>
            <Text style={{ color: color.onAccentDanger, fontSize: 28, fontWeight: "800" }}>
              {pesos(driver.balanceCents)}
            </Text>
          </View>
          <View style={{ alignItems: "flex-end", gap: 2 }}>
            <Text style={[sectionLabel(color), { color: color.onAccentMuted }]}>MOVIMIENTOS</Text>
            <Text style={{ color: color.onAccent, fontSize: 28, fontWeight: "800" }}>
              {entries.length}
            </Text>
          </View>
        </View>
        {entries.length === 0 ? (
          <EmptyState
            title="Sin movimientos"
            body="Cuando haya un alquiler o un pago, va a aparecer en esta cuenta."
          />
        ) : (
          entries.map((entry) => {
            const paid = entry.status === "pagado";
            return (
              <View
                key={entry.id}
                style={[
                  surfaceCard(color),
                  { flexDirection: "row", alignItems: "center", gap: space[3] },
                ]}
              >
                <IconBubble
                  tint={paid ? color.successSoft : color.surfaceSunken}
                  name={paid ? "checkbox-outline" : "document-text-outline"}
                />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ color: color.text, fontWeight: "700" }} numberOfLines={1}>
                    {entry.concept}
                  </Text>
                  <Text style={{ color: color.textMuted, fontSize: typeScale.sm.size }}>
                    {fecha(entry.postedOn)}
                  </Text>
                </View>
                <View style={{ alignItems: "flex-end", gap: 2 }}>
                  <Text style={{ color: paid ? color.success : color.text, fontWeight: "700" }}>
                    {pesos(Math.abs(entry.amountCents))}
                  </Text>
                  <Text
                    style={{
                      color: paid ? color.success : color.warning,
                      fontSize: 11,
                      fontWeight: "800",
                      letterSpacing: 0.4,
                    }}
                  >
                    {paid ? "PAGADO" : "PENDIENTE"}
                  </Text>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}
