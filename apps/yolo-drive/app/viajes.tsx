import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { CarPhoto, EmptyState, ErrorState, Skeleton, useColors } from "@yolo/ui";
import { radius, space, type as typeScale } from "@yolo/tokens";
import { KmRing, ScreenHeader, surfaceCard } from "@/components/chrome";
import { useDriveSession } from "@/components/session";

export default function Viajes() {
  const color = useColors();
  const { driver, pause, vehicle } = useDriveSession();
  const [ready, setReady] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);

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
        <EmptyState
          title="Todavía no hay sesión"
          body="Entrá con tu correo para ver los kilómetros."
        />
      </View>
    );
  }

  if (ready === "error") {
    return (
      <View style={{ flex: 1, backgroundColor: color.bg }}>
        <ErrorState
          title="No se pudieron leer los kilómetros"
          body="Reintentá cuando la demo no esté forzando un fallo."
          onRetry={() => setAttempt((current) => current + 1)}
        />
      </View>
    );
  }

  if (ready === "loading") {
    return (
      <View style={{ flex: 1, backgroundColor: color.bg, padding: space[4] }}>
        <Skeleton style={{ height: 72 }} />
      </View>
    );
  }

  const km = driver.mileageKm;
  const kmLeft = km === null ? null : Math.max(driver.weekKmLimit - km, 0);
  const kmShare = km === null || driver.weekKmLimit === 0 ? 0 : km / driver.weekKmLimit;
  const tripShare = driver.weekTripGoal === 0 ? 0 : driver.weekTrips / driver.weekTripGoal;
  const tripsLeft = Math.max(driver.weekTripGoal - driver.weekTrips, 0);
  const percent = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 }).format(
    kmShare * 100,
  );
  const tripPercent = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 }).format(
    tripShare * 100,
  );

  const assigned = vehicle();

  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <ScreenHeader title="Kilómetros y viajes" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: space[4], paddingBottom: space[6] }}>
        <View
          style={{
            height: 280,
            borderRadius: 28,
            overflow: "hidden",
            backgroundColor: color.accent,
          }}
        >
          {assigned?.imageUrl ? (
            <CarPhoto
              uri={assigned.imageUrl}
              label={assigned.label}
              style={{ position: "absolute", top: 8, left: 0, right: 0, height: 104 }}
            />
          ) : null}
          <View
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              height: 140,
              backgroundColor: "rgba(244,241,234,0.55)",
            }}
          />
        </View>
        <View style={{ marginTop: -168, gap: space[3] }}>
          <View style={surfaceCard(color)}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text
                style={{
                  color: color.textMuted,
                  fontSize: typeScale.xs.size,
                  fontWeight: "700",
                  letterSpacing: 0.6,
                }}
              >
                VIAJES ESTA SEMANA
              </Text>
              <Text style={{ color: color.textMuted, fontSize: typeScale.xs.size }}>
                Meta · {driver.weekTripGoal}
              </Text>
            </View>
            <Text
              style={{ color: color.text, fontSize: 32, fontWeight: "800", marginTop: space[2] }}
            >
              {driver.weekTrips}
              <Text
                style={{ fontSize: typeScale.lg.size, fontWeight: "600", color: color.textMuted }}
              >
                {" "}
                / {driver.weekTripGoal} viajes
              </Text>
            </Text>
            <View
              style={{
                height: 8,
                borderRadius: radius.pill,
                backgroundColor: color.surfaceSunken,
                overflow: "hidden",
                marginTop: space[3],
              }}
            >
              <View
                style={{
                  width: `${Math.min(tripShare, 1) * 100}%`,
                  height: 8,
                  backgroundColor: color.accent,
                }}
              />
            </View>
            <View
              style={{ flexDirection: "row", justifyContent: "space-between", marginTop: space[2] }}
            >
              <Text style={{ color: color.textMuted, fontSize: typeScale.sm.size }}>
                {tripsLeft === 0 ? "Llegó a la meta" : `Faltan ${tripsLeft} para la meta`}
              </Text>
              <Text style={{ color: color.textMuted, fontSize: typeScale.sm.size }}>
                {tripPercent}%
              </Text>
            </View>
          </View>
          <View
            style={[
              surfaceCard(color),
              { flexDirection: "row", alignItems: "center", gap: space[3] },
            ]}
          >
            <KmRing progress={kmShare} label={km === null ? "—" : String(km)} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text
                style={{
                  color: color.textMuted,
                  fontSize: typeScale.xs.size,
                  fontWeight: "700",
                  letterSpacing: 0.6,
                }}
              >
                KM SEMANA
              </Text>
              {km === null ? (
                <Text style={{ color: color.text }}>Esta semana no tiene kilómetros.</Text>
              ) : (
                <>
                  <Text style={{ color: color.text, fontWeight: "700" }}>
                    {km} de {driver.weekKmLimit}
                  </Text>
                  <Text style={{ color: color.textMuted, fontSize: typeScale.sm.size }}>
                    {kmLeft} disp.
                  </Text>
                  <Text style={{ color: color.textMuted, fontSize: typeScale.sm.size }}>
                    {percent}% del límite semanal
                  </Text>
                </>
              )}
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
