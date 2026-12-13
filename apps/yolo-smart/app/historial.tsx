import { router } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { Button, EmptyState, StatusBadge } from "@yolo/ui";
import { radius, shadow, space, type as typeScale } from "@yolo/tokens";
import { useSmartSession } from "@/components/session";
import { useSmartTheme } from "@/components/theme";

function pesos(cents: number) {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" }).format(cents / 100);
}

export default function Historial() {
  const { user, history, closeDecision } = useSmartSession();
  const { palette } = useSmartTheme();
  const decisions = history();

  if (!user) {
    return (
      <View style={{ flex: 1, backgroundColor: palette.bg }}>
        <EmptyState
          title="Todavía no hay sesión"
          body="Entrá para ver las decisiones anteriores."
        />
        <View style={{ padding: space[4] }}>
          <Button label="Ir al ingreso" onPress={() => router.replace("/")} />
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.bg }}
      contentContainerStyle={{ padding: space[4], gap: space[3] }}
    >
      {decisions.length === 0 ? (
        <EmptyState
          title="Sin decisiones"
          body="Cuando calcules una oferta, el veredicto queda guardado acá."
        />
      ) : (
        decisions.map((item) => (
          <View
            key={item.id}
            style={{
              backgroundColor: palette.surface,
              borderRadius: radius.lg,
              padding: space[4],
              gap: space[3],
              ...shadow.card,
            }}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", gap: space[2] }}>
              <StatusBadge
                label={item.meetsTarget ? "Alcanza la meta" : "No alcanza la meta"}
                tone={item.meetsTarget ? "success" : "danger"}
              />
              {item.closedAt ? <StatusBadge label="Viaje cerrado" tone="info" /> : null}
            </View>
            <View>
              <Text style={{ color: palette.text, fontSize: typeScale.xl.size, fontWeight: "800" }}>
                {pesos(item.rateCents)}
                <Text style={{ color: palette.textMuted, fontSize: typeScale.base.size }}>
                  {item.mode === "per_hour" ? " por hora" : " por km"}
                </Text>
              </Text>
              <Text style={{ color: palette.textMuted, fontSize: typeScale.sm.size }}>
                Tarifa {pesos(item.fareCents)}
              </Text>
            </View>
            {item.closedAt ? null : (
              <Button
                label="Cerrar viaje"
                variant="secondary"
                onPress={() => closeDecision(item.id)}
              />
            )}
          </View>
        ))
      )}
    </ScrollView>
  );
}
