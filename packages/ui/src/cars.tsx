import {
  Image,
  View,
  type ImageSourcePropType,
  type StyleProp,
  type ViewStyle,
} from "react-native";

// Los mocks guardan "car:<modelo>"; la foto recortada vive en este paquete.
const photos: Record<string, ImageSourcePropType> = {
  "car:taos": require("../assets/cars/taos.png"),
  "car:amarok": require("../assets/cars/amarok.png"),
  "car:sw4": require("../assets/cars/sw4.png"),
  "car:ranger": require("../assets/cars/ranger.png"),
  "car:cronos": require("../assets/cars/cronos.png"),
  "car:logan": require("../assets/cars/logan.png"),
};

export function CarPhoto({
  uri,
  label,
  style,
}: {
  uri: string;
  label: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={style}>
      <Image
        source={photos[uri] ?? { uri }}
        resizeMode="contain"
        accessibilityLabel={label}
        style={{ width: "100%", height: "100%" }}
      />
    </View>
  );
}
