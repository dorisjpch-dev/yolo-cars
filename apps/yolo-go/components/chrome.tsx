import {
  createElement,
  useEffect,
  useMemo,
  useRef,
  type ComponentType,
  type ReactNode,
  type Ref,
} from "react";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Platform, Pressable, Text, View } from "react-native";
import { WebView, type WebViewProps } from "react-native-webview";
import { displayFont } from "@/components/font";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { color, space, type as typeScale } from "@yolo/tokens";
import { useColors } from "@yolo/ui";

const NativeMap = WebView as unknown as ComponentType<WebViewProps & { ref?: Ref<WebView> }>;

type MapPoint = {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  selected: boolean;
};

function mapDocument(points: MapPoint[]) {
  const data = JSON.stringify(points);
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<style>
  html, body, #m { height: 100%; margin: 0; background: #e7eef4; }
  .leaflet-control-attribution { font-size: 10px; }
</style>
</head>
<body>
<div id="m"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
  const points = ${data};
  const map = L.map("m", { zoomControl: true });
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap"
  }).addTo(map);
  const markers = points.map((point) => {
    const marker = L.circleMarker([point.latitude, point.longitude], {
      radius: 7,
      color: "${color.accent}",
      fillColor: "#ffffff",
      fillOpacity: 1,
      weight: 3
    }).addTo(map);
    marker.bindPopup(point.name + " · " + point.address);
    return { point, marker };
  });
  function focus(lat, lng) {
    for (const item of markers) {
      const on = item.point.latitude === lat && item.point.longitude === lng;
      item.marker.setStyle({ radius: on ? 12 : 7, fillColor: on ? "${color.accent}" : "#ffffff" });
      if (on) item.marker.openPopup();
    }
    map.flyTo([lat, lng], 16, { duration: 0.8 });
  }
  window.zoomTo = focus;
  window.addEventListener("message", (event) => {
    const data = event.data;
    if (!data || data.type !== "yolo-zoom") return;
    focus(data.latitude, data.longitude);
  });
  map.fitBounds(points.map((point) => [point.latitude, point.longitude]), { padding: [28, 28] });
</script>
</body>
</html>`;
}

export function BranchMap({ points, zoomRequest }: { points: MapPoint[]; zoomRequest: number }) {
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  const webRef = useRef<WebView>(null);
  const layout = points
    .map((point) => `${point.id}:${point.latitude}:${point.longitude}`)
    .join("|");
  const html = useMemo(() => mapDocument(points), [points]);
  const selected = points.find((point) => point.selected);
  const latitude = selected?.latitude;
  const longitude = selected?.longitude;

  useEffect(() => {
    if (zoomRequest === 0 || latitude == null || longitude == null) return;
    if (Platform.OS === "web") {
      const frame = frameRef.current;
      const send = () =>
        frame?.contentWindow?.postMessage({ type: "yolo-zoom", latitude, longitude }, "*");
      send();
      frame?.addEventListener("load", send);
      return () => frame?.removeEventListener("load", send);
    }
    webRef.current?.injectJavaScript(
      `window.zoomTo && window.zoomTo(${latitude}, ${longitude}); true;`,
    );
  }, [zoomRequest, latitude, longitude, layout]);

  const label = "Mapa de los puntos de retiro";
  if (Platform.OS === "web") {
    return (
      <View accessibilityLabel={label} style={mapFrame}>
        {createElement("iframe", {
          ref: frameRef,
          srcDoc: html,
          title: label,
          style: { width: "100%", height: "240px", border: "0" },
        })}
      </View>
    );
  }
  return (
    <View style={mapFrame}>
      <NativeMap
        ref={webRef}
        originWhitelist={["*"]}
        source={{ html, baseUrl: "https://tile.openstreetmap.org" }}
        style={{ height: 240, backgroundColor: "transparent" }}
        accessibilityLabel={label}
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
      />
    </View>
  );
}

const mapFrame = {
  height: 240,
  borderRadius: 18,
  overflow: "hidden" as const,
  backgroundColor: "#D3DEF4",
};

export function Disclosure({
  title,
  detail,
  open,
  onPress,
  children,
}: {
  title: string;
  detail: string;
  open: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  const color = useColors();
  return (
    <View
      style={{
        backgroundColor: color.surface,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: open ? color.accentGo : color.border,
        overflow: "hidden",
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={onPress}
        style={{ flexDirection: "row", alignItems: "center", gap: space[3], padding: space[4] }}
      >
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ color: color.text, fontWeight: "800", fontSize: typeScale.base.size }}>
            {title}
          </Text>
          <Text style={{ color: color.textMuted, fontSize: typeScale.sm.size }}>{detail}</Text>
        </View>
        <Text style={{ color: color.textMuted, fontSize: 20 }}>{open ? "⌃" : "›"}</Text>
      </Pressable>
      {open ? (
        <View style={{ paddingHorizontal: space[4], paddingBottom: space[4], gap: space[2] }}>
          {children}
        </View>
      ) : null}
    </View>
  );
}

export function GoHeader({ title, onBack }: { title: string; onBack?: () => void }) {
  const color = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        paddingTop: insets.top + space[2],
        paddingHorizontal: space[4],
        paddingBottom: space[3],
        flexDirection: "row",
        alignItems: "center",
        gap: space[3],
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Volver"
        onPress={onBack ?? (() => router.back())}
        style={{
          width: 40,
          height: 40,
          borderRadius: 20,
          backgroundColor: color.surface,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <SymbolView
          name="chevron.left"
          tintColor={color.text}
          size={18}
          fallback={<Text style={{ color: color.text, fontSize: 22 }}>‹</Text>}
        />
      </Pressable>
      <Text
        style={{
          flex: 1,
          textAlign: "center",
          marginRight: 40,
          color: color.text,
          fontSize: 20,
          ...displayFont,
        }}
      >
        {title}
      </Text>
    </View>
  );
}
