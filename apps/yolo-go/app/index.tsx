import { useState } from "react";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { rentalDays } from "@yolo/mock-client";
import { CarPhoto, EmptyState, ListRow, useColors, type Palette } from "@yolo/ui";
import { radius, shadow, space, type as typeScale } from "@yolo/tokens";
import { argentinaIso, formatWhen, useGoBooking } from "@/components/booking";
import { AccountScreen, AuthSheet, type GoAccount } from "@/components/account";
import { BranchMap } from "@/components/chrome";
import { displayFont } from "@/components/font";

type Tab = "inicio" | "reservas" | "ayuda" | "cuenta";
type Editor = "lugar" | "fechas" | null;

const tabs: {
  id: Tab;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconOn: keyof typeof Ionicons.glyphMap;
}[] = [
  { id: "inicio", label: "Inicio", icon: "home-outline", iconOn: "home" },
  { id: "reservas", label: "Reservas", icon: "document-text-outline", iconOn: "document-text" },
  { id: "ayuda", label: "Ayuda", icon: "help-circle-outline", iconOn: "help-circle" },
  { id: "cuenta", label: "Cuenta", icon: "person-outline", iconOn: "person" },
];

export default function Busqueda() {
  const color = useColors();
  const insets = useSafeAreaInsets();
  const { branches, reservations, catalog, runSearch, selectCategory } = useGoBooking();
  const { width } = useWindowDimensions();
  const [tab, setTab] = useState<Tab>("inicio");
  const [editor, setEditor] = useState<Editor>(null);
  const [pickupBranchId, setPickupBranchId] = useState("norte");
  const [zoomRequest, setZoomRequest] = useState(0);
  const [helpScreen, setHelpScreen] = useState("lista");
  const [openFaqs, setOpenFaqs] = useState<string[]>([]);
  const [returnBranchId, setReturnBranchId] = useState("norte");
  const [pickupDate, setPickupDate] = useState("2026-12-10");
  const [pickupTime, setPickupTime] = useState("10:00");
  const [returnDate, setReturnDate] = useState("2026-12-11");
  const [returnTime, setReturnTime] = useState("10:00");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [fleet, setFleet] = useState("todos");
  const [saved, setSaved] = useState<string[]>([]);
  const [account, setAccount] = useState<GoAccount | null>(null);
  const [authOpen, setAuthOpen] = useState(false);

  const pickupAt = argentinaIso(pickupDate.trim(), pickupTime.trim());
  const returnAt = argentinaIso(returnDate.trim(), returnTime.trim());
  const pickupBranch = branches.find((item) => item.id === pickupBranchId);
  const returnBranch = branches.find((item) => item.id === returnBranchId);
  const placeLabel =
    pickupBranch && returnBranch
      ? pickupBranch.id === returnBranch.id
        ? pickupBranch.name
        : `${pickupBranch.name} → ${returnBranch.name}`
      : "Elegí un punto";
  const days = pickupAt && returnAt ? rentalDays(pickupAt, returnAt) : 0;
  const dateLabel =
    pickupAt && days > 0
      ? `${shortDay(pickupAt)} · ${days} ${days === 1 ? "día" : "días"}`
      : "Elegí las fechas";
  const upcoming = reservations.find((item) => item.status === "confirmed");
  const upcomingCar = catalog.find((item) => item.id === upcoming?.categoryId);
  const groups = [...new Set(catalog.map((item) => item.group))];
  const shown = catalog.filter((item) => fleet === "todos" || item.group === fleet);
  const firstName = account?.name.split(" ")[0];

  async function search() {
    if (!pickupBranchId || !returnBranchId || !pickupAt || !returnAt) {
      setError("Elegí el punto y un rango con fecha AAAA-MM-DD y hora HH:MM.");
      return;
    }
    setError("");
    setLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 400));
    const result = runSearch({ pickupBranchId, returnBranchId, pickupAt, returnAt });
    setLoading(false);
    if (!result.ok) {
      setError("La devolución tiene que ser posterior al retiro.");
      return;
    }
    router.push("/resultados");
  }

  function openCar(categoryId: string) {
    if (!pickupAt || !returnAt) {
      setError("Elegí las fechas antes de abrir un auto.");
      return;
    }
    const result = runSearch({ pickupBranchId, returnBranchId, pickupAt, returnAt });
    if (!result.ok) {
      setError("La devolución tiene que ser posterior al retiro.");
      return;
    }
    selectCategory(categoryId);
    router.push("/cobertura");
  }

  function chooseBranch(id: string) {
    setPickupBranchId(id);
    setReturnBranchId(id);
    setZoomRequest((value) => value + 1);
  }

  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      {tab === "inicio" ? (
        <ScrollView contentContainerStyle={{ paddingBottom: space[6] }}>
          <View
            style={{
              backgroundColor: color.hero,
              paddingTop: insets.top + 8,
              paddingBottom: 18,
              borderBottomLeftRadius: 28,
              borderBottomRightRadius: 28,
              gap: 14,
            }}
          >
            <View
              style={{
                paddingHorizontal: space[4],
                flexDirection: "row",
                alignItems: "center",
                gap: 10,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ color: color.onHeroMuted, fontSize: 16, fontWeight: "700" }}>
                  {firstName ? `Hola, ${firstName}!` : "Hola!"} 👋
                </Text>
                <Text
                  style={{
                    color: color.onHero,
                    fontSize: 28,
                    ...displayFont,
                    letterSpacing: -0.5,
                  }}
                >
                  ¿A dónde vamos?
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Avisos"
                onPress={() => setTab("ayuda")}
                style={heroCircle(color)}
              >
                <Ionicons name="notifications-outline" size={22} color={color.onHero} />
                <View style={bellDot(color)} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cuenta"
                onPress={() => setTab("cuenta")}
                style={heroCircle(color)}
              >
                {account ? (
                  <Text style={{ color: color.onHero, fontWeight: "800" }}>
                    {account.name
                      .split(" ")
                      .slice(0, 2)
                      .map((part) => part[0])
                      .join("")}
                  </Text>
                ) : (
                  <Ionicons name="person-outline" size={22} color={color.onHero} />
                )}
              </Pressable>
            </View>
            <View
              style={{
                marginHorizontal: space[4],
                backgroundColor: color.heroPanel,
                borderRadius: 22,
                padding: 14,
                gap: 12,
              }}
            >
              <Pressable
                onPress={() => setEditor(editor === "lugar" ? null : "lugar")}
                style={summaryRow}
              >
                <View style={[iconTile, { backgroundColor: color.goSoft }]}>
                  <Ionicons name="location-outline" size={20} color={color.accentGo} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[kicker(color), { color: color.onHeroMuted }]}>
                    RETIRO Y DEVOLUCIÓN
                  </Text>
                  <Text style={[summaryValue(color), { color: color.onHero }]}>{placeLabel}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={color.onHeroMuted} />
              </Pressable>
              <View style={{ height: 1, backgroundColor: color.border }} />
              <Pressable
                onPress={() => setEditor(editor === "fechas" ? null : "fechas")}
                style={summaryRow}
              >
                <View style={[iconTile, { backgroundColor: color.amberSoft }]}>
                  <Ionicons name="calendar-outline" size={20} color={color.warning} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[kicker(color), { color: color.onHeroMuted }]}>FECHAS</Text>
                  <Text style={[summaryValue(color), { color: color.onHero }]}>{dateLabel}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={color.onHeroMuted} />
              </Pressable>
              {error ? <Text style={{ color: color.danger }}>{error}</Text> : null}
              <Pressable
                accessibilityRole="button"
                disabled={loading}
                onPress={() => void search()}
                style={searchButton(color)}
              >
                <Text style={{ color: color.onHeroButton, fontWeight: "800", fontSize: 16 }}>
                  {loading ? "Buscando…" : "Buscar autos"}
                </Text>
                <Ionicons name="arrow-forward" size={18} color={color.onHeroButton} />
              </Pressable>
            </View>
          </View>
          {editor === "lugar" ? (
            <View style={{ paddingHorizontal: space[4], paddingTop: space[3], gap: space[2] }}>
              <Text style={{ color: color.text, fontWeight: "700" }}>Retiro</Text>
              {branches.map((branch) => (
                <Pressable
                  key={`r-${branch.id}`}
                  onPress={() => chooseBranch(branch.id)}
                  style={[choice(color), pickupBranchId === branch.id && choiceOn(color)]}
                >
                  <Text style={{ color: color.text, fontWeight: "700" }}>{branch.name}</Text>
                  <Text style={{ color: color.textMuted, fontSize: typeScale.sm.size }}>
                    {branch.hours}
                  </Text>
                </Pressable>
              ))}
              <Text style={{ color: color.text, fontWeight: "700" }}>Devolución</Text>
              {branches.map((branch) => (
                <Pressable
                  key={`d-${branch.id}`}
                  onPress={() => setReturnBranchId(branch.id)}
                  style={[choice(color), returnBranchId === branch.id && choiceOn(color)]}
                >
                  <Text style={{ color: color.text, fontWeight: "700" }}>{branch.name}</Text>
                  <Text style={{ color: color.textMuted, fontSize: typeScale.sm.size }}>
                    Otro punto de la red no suma cargo.
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}
          {editor === "fechas" ? (
            <View style={{ paddingHorizontal: space[4], paddingTop: space[3], gap: space[2] }}>
              <Field
                label="Fecha de retiro"
                value={pickupDate}
                onChangeText={setPickupDate}
                placeholder="2026-12-10"
              />
              <Field
                label="Hora de retiro"
                value={pickupTime}
                onChangeText={setPickupTime}
                placeholder="10:00"
              />
              <Field
                label="Fecha de devolución"
                value={returnDate}
                onChangeText={setReturnDate}
                placeholder="2026-12-11"
              />
              <Field
                label="Hora de devolución"
                value={returnTime}
                onChangeText={setReturnTime}
                placeholder="10:00"
              />
            </View>
          ) : null}
          {upcoming ? (
            <View style={{ marginTop: space[4], paddingHorizontal: space[4] }}>
              <View style={reservationCard(color)}>
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <View
                    style={{
                      backgroundColor: color.accent,
                      borderRadius: radius.pill,
                      paddingHorizontal: 14,
                      paddingVertical: 8,
                    }}
                  >
                    <Text style={{ color: color.onAccent, fontSize: 12, fontWeight: "800" }}>
                      RESERVA CONFIRMADA
                    </Text>
                  </View>
                  <Text style={{ color: color.onPanelMuted, fontSize: typeScale.xs.size }}>
                    #{upcoming.id.replace("seed-", "").toUpperCase()}
                  </Text>
                </View>
                <Text style={{ color: color.onPanelMuted }}>¡Faltan pocos días!</Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: space[2] }}>
                  <Text
                    numberOfLines={2}
                    style={{ flex: 1, color: color.onPanel, fontSize: 26, ...displayFont }}
                  >
                    {upcomingCar?.name ?? "Categoría"}
                  </Text>
                  {upcomingCar ? (
                    <CarPhoto
                      uri={upcomingCar.imageUrl}
                      label={upcomingCar.name}
                      style={{ width: 140, height: 88 }}
                    />
                  ) : null}
                </View>
                <Text style={{ color: color.onPanelMuted }}>
                  {branches.find((item) => item.id === upcoming.pickupBranchId)?.name ?? "Punto"} ·{" "}
                  {formatWhen(upcoming.pickupAt)}
                </Text>
                <View style={{ flexDirection: "row", gap: space[2] }}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() =>
                      router.push({ pathname: "/reserva", params: { id: upcoming.id } })
                    }
                    style={ghostButton(color)}
                  >
                    <Ionicons name="document-text-outline" size={18} color={color.onPanel} />
                    <Text style={{ color: color.onPanel, fontWeight: "700" }}>Contrato</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() =>
                      router.push({ pathname: "/reserva", params: { id: upcoming.id } })
                    }
                    style={[
                      searchButton(color),
                      { flex: 1, backgroundColor: color.accent, borderRadius: radius.pill },
                    ]}
                  >
                    <Text style={{ color: color.onAccent, fontWeight: "800" }}>Ver reserva</Text>
                    <Ionicons name="arrow-forward" size={16} color={color.onAccent} />
                  </Pressable>
                </View>
              </View>
            </View>
          ) : null}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: space[4], gap: 8, paddingTop: space[4] }}
          >
            <Pressable
              onPress={() => setFleet("todos")}
              style={[fleetChip(color), fleet === "todos" && fleetChipOn(color)]}
            >
              <Text
                style={{
                  color: fleet === "todos" ? color.onChipOn : color.text,
                  fontWeight: "700",
                }}
              >
                Todos
              </Text>
            </Pressable>
            {groups.map((group) => {
              const on = fleet === group;
              return (
                <Pressable
                  key={group}
                  onPress={() => setFleet(group)}
                  style={[fleetChip(color), on && fleetChipOn(color)]}
                >
                  <Text style={{ color: on ? color.onChipOn : color.text, fontWeight: "700" }}>
                    {group}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <View
            style={{
              paddingHorizontal: space[4],
              paddingTop: space[4],
              paddingBottom: space[3],
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Text style={{ color: color.text, fontSize: 22, ...displayFont }}>
              Autos disponibles
            </Text>
            <Pressable accessibilityRole="button" onPress={() => void search()}>
              <Text style={{ color: color.accentGo, fontWeight: "700" }}>Ver todos →</Text>
            </Pressable>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: space[4], gap: space[3] }}
          >
            {shown.map((category) => {
              const liked = saved.includes(category.id);
              return (
                <View
                  key={category.id}
                  style={{
                    width: Math.min(300, width * 0.78),
                    backgroundColor: color.surface,
                    borderRadius: 24,
                    padding: 12,
                    position: "relative",
                    ...shadow.card,
                  }}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Elegir ${category.name}`}
                    onPress={() => openCar(category.id)}
                    style={{ gap: 10 }}
                  >
                    <CarPhoto
                      uri={category.imageUrl}
                      label={category.name}
                      style={{
                        height: 148,
                        borderRadius: 16,
                        backgroundColor: color.photo,
                        padding: 10,
                      }}
                    />
                    <Text
                      style={{
                        color: color.textMuted,
                        fontSize: 11,
                        fontWeight: "700",
                        letterSpacing: 0.4,
                      }}
                    >
                      {category.group.toUpperCase()}
                    </Text>
                    <Text style={{ color: color.text, fontSize: 22, ...displayFont }}>
                      {category.name}
                    </Text>
                    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                      <Spec icon="people-outline" label={`${category.seats}`} />
                      <Spec icon="briefcase-outline" label={`${category.bags}`} />
                      <Spec
                        icon="speedometer-outline"
                        label={category.transmission === "automatic" ? "Automática" : "Manual"}
                      />
                      {category.features.map((feature) => (
                        <Spec
                          key={feature}
                          icon={feature === "Telepase" ? "pricetag-outline" : "tv-outline"}
                          label={feature}
                        />
                      ))}
                    </View>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={liked ? "Quitar de guardados" : "Guardar"}
                    onPress={() =>
                      setSaved((current) =>
                        current.includes(category.id)
                          ? current.filter((id) => id !== category.id)
                          : [...current, category.id],
                      )
                    }
                    style={heartButton(color)}
                  >
                    <Ionicons
                      name={liked ? "heart" : "heart-outline"}
                      size={18}
                      color={liked ? color.accentGo : color.text}
                    />
                  </Pressable>
                </View>
              );
            })}
          </ScrollView>
          <View style={{ paddingHorizontal: space[4], paddingTop: space[5], gap: space[3] }}>
            <Text style={{ color: color.text, fontSize: 22, ...displayFont }}>
              Nuestros puntos de alquiler
            </Text>
            <View style={{ gap: 6 }}>
              <BranchMap
                points={branches.map((branch) => ({
                  id: branch.id,
                  name: branch.name,
                  address: branch.address,
                  latitude: branch.latitude,
                  longitude: branch.longitude,
                  selected: branch.id === pickupBranchId,
                }))}
                zoomRequest={zoomRequest}
              />
              <Text style={{ color: color.textMuted, fontSize: typeScale.sm.size }}>
                {pickupBranch ? `${pickupBranch.name} · ${pickupBranch.address}` : "Elegí un punto"}
              </Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ height: 44 }}
              contentContainerStyle={{ gap: space[2], alignItems: "center" }}
            >
              {branches.map((branch) => {
                const selected = branch.id === pickupBranchId;
                return (
                  <Pressable
                    key={branch.id}
                    onPress={() => chooseBranch(branch.id)}
                    style={{
                      backgroundColor: selected ? color.text : color.surface,
                      borderRadius: radius.pill,
                      paddingHorizontal: 14,
                      height: 36,
                      alignItems: "center",
                      justifyContent: "center",
                      borderWidth: 1,
                      borderColor: selected ? color.text : color.border,
                    }}
                  >
                    <Text style={{ color: selected ? color.onInk : color.text, fontWeight: "700" }}>
                      {branch.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </ScrollView>
      ) : null}

      {tab === "reservas" ? (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingTop: insets.top + space[4], paddingBottom: space[4] }}
        >
          <Text style={panelTitle(color)}>Reservas</Text>
          {reservations.length === 0 ? (
            <EmptyState title="Sin reservas" body="Cuando confirmes una, va a aparecer acá." />
          ) : (
            reservations.map((reservation) => {
              const name =
                catalog.find((item) => item.id === reservation.categoryId)?.name ??
                reservation.categoryId;
              return (
                <ListRow
                  key={reservation.id}
                  title={`${name} · ${reservation.status === "confirmed" ? "Confirmada" : "Cancelada"}`}
                  detail={`${reservation.holderName}. ${formatWhen(reservation.pickupAt)}`}
                  onPress={() =>
                    router.push({ pathname: "/reserva", params: { id: reservation.id } })
                  }
                />
              );
            })
          )}
        </ScrollView>
      ) : null}

      {tab === "ayuda" ? (
        <HelpPanel
          insetsTop={insets.top}
          screen={helpScreen}
          openFaqs={openFaqs}
          onScreen={setHelpScreen}
          onToggle={(id) =>
            setOpenFaqs((current) =>
              current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
            )
          }
        />
      ) : null}

      {tab === "cuenta" ? (
        <View style={{ flex: 1, paddingTop: insets.top + space[3] }}>
          <AccountScreen
            account={account}
            onSignIn={() => setAuthOpen(true)}
            onSignOut={() => setAccount(null)}
          />
        </View>
      ) : null}

      {tab === "ayuda" && helpScreen !== "lista" ? null : (
        <View
          style={{
            flexDirection: "row",
            borderTopWidth: 1,
            borderTopColor: color.border,
            backgroundColor: color.surface,
            paddingBottom: insets.bottom,
            paddingTop: space[2],
          }}
        >
          {tabs.map((item) => {
            const active = tab === item.id;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={item.label}
                onPress={() => setTab(item.id)}
                style={{ flex: 1, alignItems: "center", gap: 2 }}
              >
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: active ? color.goSoft : "transparent",
                  }}
                >
                  <Ionicons
                    name={active ? item.iconOn : item.icon}
                    size={22}
                    color={active ? color.accentGo : color.textMuted}
                  />
                </View>
                <Text
                  style={{
                    color: active ? color.text : color.textMuted,
                    fontSize: 11,
                    fontWeight: active ? "700" : "500",
                  }}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
      {authOpen ? (
        <AuthSheet
          insetsBottom={insets.bottom}
          onClose={() => setAuthOpen(false)}
          onSignedIn={(next) => {
            setAccount(next);
            setAuthOpen(false);
          }}
        />
      ) : null}
    </View>
  );
}

const faqs: {
  id: string;
  icon: keyof typeof Ionicons.glyphMap;
  question: string;
  answer: string;
}[] = [
  {
    id: "cancelar",
    icon: "close",
    question: "¿Cómo cancelo una reserva?",
    answer:
      "En Reservas, abrí la reserva y tocá Cancelar reserva. El cupo vuelve a quedar libre. En esta demo cancelar no tiene penalidad.",
  },
  {
    id: "documentos",
    icon: "document-text-outline",
    question: "¿Qué documentos necesito?",
    answer:
      "Para retirar el auto hacen falta la edad mínima para manejar, un documento vigente y la licencia de esa categoría. El nombre del titular se carga al confirmar. No guardamos el número de la tarjeta.",
  },
  {
    id: "fechas",
    icon: "calendar-outline",
    question: "¿Puedo modificar las fechas?",
    answer:
      "Las fechas se eligen antes de confirmar. Si la reserva ya está hecha, cancelala y buscá de nuevo. En esta demo ese cambio no tiene cargo.",
  },
  {
    id: "cobertura",
    icon: "shield-outline",
    question: "¿Cómo funciona la cobertura?",
    answer:
      "La base viene incluida y deja un deducible alto. Plus baja ese deducible y suma un cargo por día. Premium cuesta el doble de Plus y deja el deducible del primer evento en cero.",
  },
  {
    id: "incidente",
    icon: "notifications-outline",
    question: "Tuve un incidente con el auto",
    answer: "Escribí a ayuda@yolo.dev. En esta demo no hay un teléfono ni un WhatsApp de guardia.",
  },
  {
    id: "pago",
    icon: "card-outline",
    question: "¿Cuáles son los métodos de pago?",
    answer:
      "Tarjeta, transferencia o efectivo al retirar. El cobro está simulado: no se guarda el número ni hay un CBU real.",
  },
];

const legalPages: {
  id: string;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  body: string;
}[] = [
  {
    id: "terminos",
    icon: "document-text-outline",
    title: "Términos y condiciones",
    body: "Yolo Go es una demo. La búsqueda, la cotización de 15 minutos, la reserva y el pago ocurren en la memoria de esta sesión. No hay un contrato de alquiler real ni una flota asignada.",
  },
  {
    id: "privacidad",
    icon: "lock-closed-outline",
    title: "Política de privacidad",
    body: "El nombre y el correo de la reserva se guardan solo mientras esta sesión sigue abierta. No hay una cuenta permanente y estos datos no se envían a un servidor.",
  },
  {
    id: "alquiler",
    icon: "key-outline",
    title: "Información de alquiler",
    body: "Podés retirar y devolver en puntos distintos de la red, sin cargo. La cotización vale 15 minutos. La licencia y la edad se confirman al retirar, a nombre del titular.",
  },
];

function HelpPanel({
  insetsTop,
  screen,
  openFaqs,
  onScreen,
  onToggle,
}: {
  insetsTop: number;
  screen: string;
  openFaqs: string[];
  onScreen: (screen: string) => void;
  onToggle: (id: string) => void;
}) {
  const color = useColors();
  if (screen === "contacto") {
    return (
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: insetsTop + space[3],
          padding: space[4],
          gap: space[3],
        }}
      >
        <HelpBack title="Contacto" onPress={() => onScreen("lista")} />
        <Text style={{ color: color.textMuted, lineHeight: 22 }}>
          Escribinos y te respondemos por correo.
        </Text>
        <View style={helpCard(color)}>
          <HelpLink
            kicker="WHATSAPP"
            title="No disponible en la demo"
            detail="No hay un número real."
          />
          <View style={helpDivider(color)} />
          <HelpLink kicker="EMAIL" title="ayuda@yolo.dev" detail="Para consultas de esta demo." />
        </View>
      </ScrollView>
    );
  }

  const page = legalPages.find((item) => item.id === screen);
  if (page) {
    return (
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: insetsTop + space[3],
          padding: space[4],
          gap: space[3],
        }}
      >
        <HelpBack title={page.title} onPress={() => onScreen("lista")} />
        <Text style={{ color: color.text, lineHeight: 24 }}>{page.body}</Text>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{
        paddingTop: insetsTop + space[4],
        padding: space[4],
        gap: space[4],
        paddingBottom: space[6],
      }}
    >
      <View style={{ gap: 4 }}>
        <Text style={{ color: color.text, fontSize: 32, ...displayFont }}>Ayuda</Text>
        <Text style={{ color: color.textMuted, lineHeight: 22 }}>
          Si no está en las preguntas, escribinos.
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={() => onScreen("contacto")}
        style={{
          backgroundColor: color.panel,
          borderRadius: 20,
          padding: space[3],
          flexDirection: "row",
          alignItems: "center",
          gap: space[3],
        }}
      >
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            backgroundColor: color.accentGo,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Ionicons name="chatbubble-ellipses-outline" size={20} color={color.onGo} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: color.onPanel, fontWeight: "800" }}>Chat con un humano</Text>
          <Text style={{ color: color.onPanelMuted, fontSize: typeScale.sm.size }}>
            Te respondemos por correo
          </Text>
        </View>
        <Text style={{ color: color.onPanel, fontSize: 22 }}>›</Text>
      </Pressable>
      <Text style={{ color: color.text, fontSize: typeScale.lg.size, ...displayFont }}>
        Preguntas frecuentes
      </Text>
      <View style={helpCard(color)}>
        {faqs.map((item, index) => {
          const open = openFaqs.includes(item.id);
          return (
            <View key={item.id}>
              {index > 0 ? <View style={helpDivider(color)} /> : null}
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: open }}
                onPress={() => onToggle(item.id)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: space[3],
                  padding: space[4],
                }}
              >
                <View style={iconWell(color)}>
                  <Ionicons name={item.icon} size={16} color={color.accentGo} />
                </View>
                <Text style={{ flex: 1, color: color.text, fontWeight: "700" }}>
                  {item.question}
                </Text>
                <Text style={{ color: color.textMuted, fontSize: 18 }}>{open ? "⌄" : "›"}</Text>
              </Pressable>
              {open ? (
                <Text
                  style={{
                    color: color.textMuted,
                    lineHeight: 22,
                    paddingHorizontal: space[4],
                    paddingBottom: space[4],
                  }}
                >
                  {item.answer}
                </Text>
              ) : null}
            </View>
          );
        })}
      </View>
      <Text style={{ color: color.text, fontSize: typeScale.lg.size, ...displayFont }}>Legal</Text>
      <View style={helpCard(color)}>
        {legalPages.map((item, index) => (
          <View key={item.id}>
            {index > 0 ? <View style={helpDivider(color)} /> : null}
            <Pressable
              accessibilityRole="button"
              onPress={() => onScreen(item.id)}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: space[3],
                padding: space[4],
              }}
            >
              <View style={iconWell(color)}>
                <Ionicons name={item.icon} size={16} color={color.accentGo} />
              </View>
              <Text style={{ flex: 1, color: color.text, fontWeight: "700" }}>{item.title}</Text>
              <Text style={{ color: color.textMuted, fontSize: 18 }}>›</Text>
            </Pressable>
          </View>
        ))}
      </View>
      <Text style={{ color: color.textMuted, textAlign: "center", fontSize: typeScale.sm.size }}>
        Yolo Go
      </Text>
    </ScrollView>
  );
}

function HelpBack({ title, onPress }: { title: string; onPress: () => void }) {
  const color = useColors();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: space[3] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Volver"
        onPress={onPress}
        style={{
          width: 40,
          height: 40,
          borderRadius: 20,
          backgroundColor: color.surface,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text style={{ color: color.text, fontSize: 22 }}>‹</Text>
      </Pressable>
      <Text style={{ flex: 1, color: color.text, fontSize: 28, ...displayFont }}>{title}</Text>
    </View>
  );
}

function HelpLink({ kicker, title, detail }: { kicker: string; title: string; detail: string }) {
  const color = useColors();
  return (
    <View style={{ padding: space[4], gap: 2 }}>
      <Text style={{ color: color.textMuted, fontSize: 11, fontWeight: "800" }}>{kicker}</Text>
      <Text style={{ color: color.text, fontWeight: "800" }}>{title}</Text>
      <Text style={{ color: color.textMuted }}>{detail}</Text>
    </View>
  );
}

function Spec({ icon, label }: { icon: keyof typeof Ionicons.glyphMap; label: string }) {
  const color = useColors();
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        backgroundColor: color.surfaceSunken,
        borderRadius: radius.pill,
        paddingHorizontal: 8,
        paddingVertical: 5,
      }}
    >
      <Ionicons name={icon} size={13} color={color.text} />
      <Text style={{ color: color.text, fontSize: 12 }}>{label}</Text>
    </View>
  );
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
}) {
  const color = useColors();
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ color: color.text, fontSize: typeScale.xs.size, fontWeight: "700" }}>
        {label}
      </Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={color.textMuted}
        autoCapitalize="none"
        style={{
          backgroundColor: color.surface,
          color: color.text,
          borderRadius: 12,
          paddingHorizontal: 12,
          paddingVertical: 10,
        }}
      />
    </View>
  );
}

function shortDay(iso: string) {
  const label = new Intl.DateTimeFormat("es-AR", {
    timeZone: "America/Argentina/Buenos_Aires",
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(new Date(iso));
  return label.charAt(0).toUpperCase() + label.slice(1);
}

const bellDot = (color: Palette) => ({
  position: "absolute" as const,
  top: 9,
  right: 10,
  width: 9,
  height: 9,
  borderRadius: 5,
  backgroundColor: color.accentGo,
});
const summaryRow = { flexDirection: "row" as const, alignItems: "center" as const, gap: space[3] };
const heroCircle = (color: Palette) => ({
  width: 44,
  height: 44,
  borderRadius: 22,
  backgroundColor: color.heroCircle,
  alignItems: "center" as const,
  justifyContent: "center" as const,
});
const heartButton = (color: Palette) => ({
  position: "absolute" as const,
  top: 22,
  right: 22,
  width: 36,
  height: 36,
  borderRadius: 18,
  backgroundColor: color.surface,
  alignItems: "center" as const,
  justifyContent: "center" as const,
});
const fleetChip = (color: Palette) => ({
  borderWidth: 1,
  borderColor: color.border,
  backgroundColor: color.surface,
  borderRadius: radius.pill,
  paddingHorizontal: 16,
  paddingVertical: 10,
});
const fleetChipOn = (color: Palette) => ({ backgroundColor: color.chipOn });
const iconTile = {
  width: 40,
  height: 40,
  borderRadius: 12,
  alignItems: "center" as const,
  justifyContent: "center" as const,
};
const kicker = (color: Palette) => ({
  color: color.textMuted,
  fontSize: 11,
  fontWeight: "700" as const,
  letterSpacing: 0.6,
});
const summaryValue = (color: Palette) => ({
  color: color.text,
  fontSize: typeScale.base.size,
  fontWeight: "700" as const,
});
const searchButton = (color: Palette) => ({
  minHeight: 54,
  borderRadius: 18,
  backgroundColor: color.heroButton,
  flexDirection: "row" as const,
  alignItems: "center" as const,
  justifyContent: "center" as const,
  gap: 8,
});
const choice = (color: Palette) => ({
  backgroundColor: color.surface,
  borderRadius: 14,
  padding: space[3],
  gap: 2,
  borderWidth: 1,
  borderColor: color.border,
});
const choiceOn = (color: Palette) => ({
  borderColor: color.accentGo,
  backgroundColor: color.goSoft,
});
const reservationCard = (color: Palette) => ({
  backgroundColor: color.panel,
  borderRadius: 24,
  padding: space[4],
  gap: space[3],
});
const ghostButton = (color: Palette) => ({
  borderRadius: 999,
  flexDirection: "row" as const,
  gap: 8,
  flex: 1,
  backgroundColor: color.panelButton,
  paddingHorizontal: 16,
  minHeight: 48,
  alignItems: "center" as const,
  justifyContent: "center" as const,
});
const panelTitle = (color: Palette) => ({
  color: color.text,
  fontSize: typeScale.xl.size,
  ...displayFont,
  paddingHorizontal: space[4],
  paddingBottom: space[3],
});
const helpCard = (color: Palette) => ({
  backgroundColor: color.surface,
  borderRadius: 22,
  overflow: "hidden" as const,
  ...shadow.card,
});
const iconWell = (color: Palette) => ({
  width: 32,
  height: 32,
  borderRadius: 10,
  backgroundColor: color.goSoft,
  alignItems: "center" as const,
  justifyContent: "center" as const,
});
const helpDivider = (color: Palette) => ({
  height: 1,
  backgroundColor: color.border,
  marginLeft: 52,
});
