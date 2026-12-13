import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type LayoutChangeEvent,
  type PressableProps,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import {
  accentByApp,
  color,
  colorDark,
  colorGoDark,
  radius,
  shadow,
  space,
  type as typeScale,
  type Palette,
} from "@yolo/tokens";
import { useColorScheme } from "react-native";

export type { Palette };
export { CarPhoto } from "./cars";

const PaletteContext = createContext<Palette>(color);
const AccentContext = createContext<string>(color.accent);
const AppContext = createContext<keyof typeof accentByApp>("drive");

export function AppTheme({
  app,
  mode = "light",
  children,
}: {
  app: keyof typeof accentByApp;
  mode?: "light" | "dark";
  children: ReactNode;
}) {
  const palette = mode !== "dark" ? color : app === "go" ? colorGoDark : colorDark;
  return (
    <AppContext.Provider value={app}>
      <PaletteContext.Provider value={palette}>
        <AccentContext.Provider
          value={
            mode === "dark"
              ? colorDark[
                  app === "drive" ? "accentDrive" : app === "smart" ? "accentSmart" : "accentGo"
                ]
              : accentByApp[app]
          }
        >
          {children}
        </AccentContext.Provider>
      </PaletteContext.Provider>
    </AppContext.Provider>
  );
}

const ModeContext = createContext<{ mode: "light" | "dark"; toggle: () => void } | null>(null);

// Arranca con el tema del teléfono (o claro) y se puede cambiar a mano mientras la app sigue abierta.
export function ThemeRoot({
  app,
  followSystem = false,
  children,
}: {
  app: keyof typeof accentByApp;
  followSystem?: boolean;
  children: ReactNode;
}) {
  const system = useColorScheme();
  const [chosen, setChosen] = useState<"light" | "dark" | null>(null);
  const mode = chosen ?? (followSystem && system === "dark" ? "dark" : "light");
  return (
    <ModeContext.Provider
      value={{ mode, toggle: () => setChosen(mode === "dark" ? "light" : "dark") }}
    >
      <AppTheme app={app} mode={mode}>
        {children}
      </AppTheme>
    </ModeContext.Provider>
  );
}

export function useThemeMode() {
  const value = useContext(ModeContext);
  if (!value) throw new Error("Falta ThemeRoot");
  return value;
}

export function useColors() {
  return useContext(PaletteContext);
}

function useAccent() {
  return useContext(AccentContext);
}

export function Button({
  label,
  variant = "primary",
  loading = false,
  disabled,
  onPress,
}: {
  label: string;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  loading?: boolean;
  disabled?: boolean;
  onPress?: PressableProps["onPress"];
}) {
  const palette = useColors();
  const accent = useAccent();
  const app = useContext(AppContext);
  const fill = app === "drive" ? palette.ink : accent;
  const onFill = app === "drive" ? palette.onInk : app === "go" ? palette.onTone : palette.onAccent;
  const background =
    variant === "primary" ? fill : variant === "danger" ? palette.danger : "transparent";
  const textColor =
    variant === "secondary" || variant === "ghost"
      ? palette.text
      : variant === "danger"
        ? palette.onTone
        : onFill;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled || loading}
      onPress={onPress}
      style={[
        styles.button,
        { backgroundColor: background },
        variant === "primary" && shadow.card,
        variant === "secondary" && [
          styles.secondary,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ],
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <Text
          style={[styles.buttonLabel, { color: variant === "ghost" ? palette.text : textColor }]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

export function TextField({
  label,
  error,
  ...input
}: { label: string; error?: string } & TextInputProps) {
  const palette = useColors();
  return (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: palette.text }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={palette.textMuted}
        style={[
          styles.input,
          {
            borderColor: error ? palette.danger : palette.borderInput,
            backgroundColor: palette.surface,
            color: palette.text,
          },
        ]}
        {...input}
      />
      {error ? <Text style={[styles.errorText, { color: palette.danger }]}>{error}</Text> : null}
    </View>
  );
}

export function Money({
  cents,
  kind = "saldo",
}: {
  cents: number;
  kind?: "saldo" | "linea" | "total";
}) {
  const pesos = new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    minimumFractionDigits: 2,
  }).format(cents / 100);
  const palette = useColors();
  const tone =
    kind === "linea" && cents < 0 ? palette.danger : cents === 0 ? palette.textMuted : palette.text;
  const size =
    kind === "saldo" ? typeScale.xl.size : kind === "total" ? typeScale.lg.size : typeScale.sm.size;
  return (
    <Text style={{ color: tone, fontSize: size, fontWeight: kind === "linea" ? "400" : "700" }}>
      {pesos}
    </Text>
  );
}

export function StatusBadge({
  label,
  tone,
}: {
  label: string;
  tone: "info" | "success" | "warning" | "danger";
}) {
  const palette = useColors();
  const accent = useAccent();
  const dot = {
    info: accent,
    success: palette.success,
    warning: palette.warning,
    danger: palette.danger,
  }[tone];
  return (
    <View style={[styles.badge, { backgroundColor: palette.surface }]}>
      <View style={[styles.dot, { backgroundColor: dot }]} />
      <Text style={[styles.badgeText, { color: palette.text }]}>{label}</Text>
    </View>
  );
}

export function ListRow({
  title,
  detail,
  selected,
  onPress,
}: {
  title: string;
  detail?: string;
  selected?: boolean;
  onPress?: PressableProps["onPress"];
}) {
  const palette = useColors();
  const accent = useAccent();
  return (
    <Pressable
      accessibilityRole={onPress ? "button" : undefined}
      onPress={onPress}
      style={[
        styles.row,
        { backgroundColor: palette.surface, borderColor: selected ? accent : palette.border },
      ]}
    >
      <Text style={[styles.rowTitle, { color: palette.text }]}>{title}</Text>
      {detail ? (
        <Text style={[styles.rowDetail, { color: palette.textMuted }]}>{detail}</Text>
      ) : null}
    </Pressable>
  );
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  const palette = useColors();
  return (
    <View style={styles.block}>
      <Text style={[styles.blockTitle, { color: palette.text }]}>{title}</Text>
      <Text style={[styles.blockBody, { color: palette.textMuted }]}>{body}</Text>
    </View>
  );
}

export function ErrorState({
  title,
  body,
  onRetry,
}: {
  title: string;
  body: string;
  onRetry?: () => void;
}) {
  const palette = useColors();
  return (
    <View style={styles.block}>
      <Text style={[styles.blockTitle, { color: palette.text }]}>{title}</Text>
      <Text style={[styles.blockBody, { color: palette.textMuted }]}>{body}</Text>
      {onRetry ? <Button label="Reintentar" onPress={onRetry} /> : null}
    </View>
  );
}

export function Skeleton({ style }: { style?: ViewStyle }) {
  const palette = useColors();
  return <View style={[styles.skeleton, { backgroundColor: palette.surfaceSunken }, style]} />;
}

export function QuoteBreakdown({
  rows,
  totalCents,
}: {
  rows: { label: string; cents: number }[];
  totalCents: number;
}) {
  const palette = useColors();
  return (
    <View style={[styles.quote, { backgroundColor: palette.surfaceSunken }]}>
      {rows.map((row) => (
        <View key={row.label} style={styles.quoteRow}>
          <Text style={[styles.rowDetail, { color: palette.textMuted }]}>{row.label}</Text>
          <Money cents={row.cents} kind="linea" />
        </View>
      ))}
      <View style={styles.quoteRow}>
        <Text style={[styles.rowTitle, { color: palette.text }]}>Total</Text>
        <Money cents={totalCents} kind="total" />
      </View>
    </View>
  );
}

export function VerdictBanner({ meets, detail }: { meets: boolean; detail: string }) {
  const palette = useColors();
  const tone = meets ? palette.success : palette.danger;
  return (
    <View style={[styles.block, { borderColor: tone }]}>
      <Text style={[styles.blockTitle, { color: tone }]}>
        {meets ? "Alcanza la meta" : "No alcanza la meta"}
      </Text>
      <Text style={[styles.blockBody, { color: palette.textMuted }]}>{detail}</Text>
    </View>
  );
}

const THUMB = 52;
const TRACK_PAD = 4;

export function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (next: number) => void;
}) {
  const palette = useColors();
  const accent = useAccent();
  const [width, setWidth] = useState(0);
  const travel = Math.max(0, width - THUMB - TRACK_PAD * 2);
  const fraction = Math.min(1, Math.max(0, (value - min) / (max - min)));
  const drag = useRef({ x: 0, value });
  function nudge(direction: 1 | -1) {
    onChange(Math.min(max, Math.max(min, value + direction * step)));
  }
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ min, max, now: value }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(event) =>
        nudge(event.nativeEvent.actionName === "increment" ? 1 : -1)
      }
      onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}
      style={[styles.sliderTrack, { backgroundColor: palette.surfaceSunken }]}
    >
      <View
        pointerEvents="none"
        style={[styles.sliderFill, { backgroundColor: accent, width: THUMB + fraction * travel }]}
      />
      <View
        onStartShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(event) => {
          drag.current = { x: event.nativeEvent.pageX, value };
        }}
        onResponderMove={(event) => {
          if (travel <= 0) return;
          const raw =
            drag.current.value +
            ((event.nativeEvent.pageX - drag.current.x) / travel) * (max - min);
          onChange(Math.min(max, Math.max(min, Math.round(raw / step) * step)));
        }}
        style={[
          styles.sliderThumb,
          { left: TRACK_PAD + fraction * travel, backgroundColor: palette.text },
        ]}
      >
        <Text style={[styles.sliderGlyph, { color: palette.bg }]}>↔</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    alignSelf: "stretch",
    borderRadius: radius.lg,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: space[4],
  },
  secondary: { backgroundColor: color.surface, borderWidth: 1, borderColor: color.border },
  buttonLabel: { fontSize: typeScale.sm.size, fontWeight: "600" },
  field: { gap: space[1] },
  fieldLabel: { color: color.text, fontSize: typeScale.sm.size },
  input: {
    minHeight: 48,
    width: "100%",
    borderWidth: 1,
    borderColor: color.borderInput,
    borderRadius: radius.md,
    backgroundColor: color.surface,
    paddingHorizontal: space[3],
    color: color.text,
    fontSize: typeScale.base.size,
  },
  inputError: { borderColor: color.danger },
  errorText: { color: color.danger, fontSize: typeScale.xs.size },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: space[2],
    alignSelf: "flex-start",
    paddingHorizontal: space[2],
    minHeight: 24,
    borderRadius: radius.pill,
    backgroundColor: color.surface,
  },
  dot: { width: 8, height: 8, borderRadius: radius.pill },
  badgeText: { color: color.text, fontSize: typeScale.xs.size, fontWeight: "500" },
  row: {
    minHeight: 56,
    justifyContent: "center",
    paddingHorizontal: space[4],
    backgroundColor: color.surface,
    borderBottomWidth: 1,
    borderColor: color.border,
  },
  rowTitle: { color: color.text, fontSize: typeScale.base.size },
  rowDetail: { color: color.textMuted, fontSize: typeScale.sm.size },
  block: { padding: space[6], gap: space[2], alignItems: "flex-start" },
  blockTitle: { color: color.text, fontSize: typeScale.lg.size, fontWeight: "600" },
  blockBody: { color: color.textMuted, fontSize: typeScale.sm.size },
  skeleton: { backgroundColor: color.surfaceSunken, borderRadius: radius.md, minHeight: 16 },
  quote: {
    backgroundColor: color.surfaceSunken,
    borderRadius: radius.md,
    padding: space[4],
    gap: space[2],
  },
  quoteRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sliderTrack: { height: THUMB + TRACK_PAD * 2, borderRadius: radius.lg, justifyContent: "center" },
  sliderFill: {
    position: "absolute",
    left: TRACK_PAD,
    top: TRACK_PAD,
    height: THUMB,
    borderRadius: radius.md,
  },
  sliderThumb: {
    position: "absolute",
    top: TRACK_PAD,
    width: THUMB,
    height: THUMB,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    ...shadow.card,
  },
  sliderGlyph: { fontSize: 22, fontWeight: "700" },
});
