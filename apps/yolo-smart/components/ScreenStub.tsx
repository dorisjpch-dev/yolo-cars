import { Link, type Href } from "expo-router";
import { Text, View } from "react-native";
import { color, space, type as typeScale } from "@yolo/tokens";

export function ScreenStub({
  title,
  links,
}: {
  title: string;
  links: { href: Href; label: string }[];
}) {
  return (
    <View style={{ flex: 1, backgroundColor: color.bg, padding: space[4], gap: space[3] }}>
      <Text style={{ color: color.text, fontSize: typeScale.lg.size, fontWeight: "600" }}>
        {title}
      </Text>
      {links.map((link) => (
        <Link
          key={link.label}
          href={link.href}
          style={{ color: color.accentSmart, fontSize: typeScale.base.size }}
        >
          {link.label}
        </Link>
      ))}
    </View>
  );
}
