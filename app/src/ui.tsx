import type { ReactNode } from "react";
import { Pressable, Text as RNText, type TextProps, useColorScheme, View, type ViewProps } from "react-native";
import type { Level } from "./types";

const light = {
  bg: "#ffffff",
  card: "#f4f5f7",
  ink: "#141414",
  grey: "#545658",
  rule: "#dfe2e5",
  red: "#b80000",
  orange: "#b45309",
  yellow: "#8a6d00",
  green: "#0a7a3d",
  onFill: "#ffffff",
  land: "#d5dae0",
};
const dark: typeof light = {
  bg: "#0b0f16",
  card: "#161c26",
  ink: "#f2f4f7",
  grey: "#a3abb6",
  rule: "#2a323e",
  red: "#ff6b62",
  orange: "#f5a04a",
  yellow: "#e0c14a",
  green: "#4cc47f",
  onFill: "#0b0f16",
  land: "#2d3745",
};
/** The masthead looks the same in both themes. */
export const NAVY = "#081831";
export const GOLD = "#e0b033";

export const useColors = () => (useColorScheme() === "dark" ? dark : light);
export const levelColor = (c: typeof light, level: Level) => c[level];

const SIZES = {
  hero: { fontSize: 28, lineHeight: 34, fontWeight: "700" },
  title: { fontSize: 22, lineHeight: 28, fontWeight: "700" },
  head: { fontSize: 17, lineHeight: 23, fontWeight: "600" },
  body: { fontSize: 17, lineHeight: 25, fontWeight: "400" },
  small: { fontSize: 14, lineHeight: 20, fontWeight: "400" },
} as const;

export function Text({
  size = "body",
  color,
  style,
  ...rest
}: TextProps & { size?: keyof typeof SIZES; color?: string }) {
  const c = useColors();
  return <RNText {...rest} style={[SIZES[size], { color: color ?? c.ink }, style]} />;
}

export function Card({ style, ...rest }: ViewProps) {
  const c = useColors();
  return <View {...rest} style={[{ backgroundColor: c.card, borderRadius: 12, padding: 16, gap: 8 }, style]} />;
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: 12 }}>
      <Text size="title" accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

export function Button({
  label,
  onPress,
  quiet,
}: {
  label: string;
  onPress: () => void;
  quiet?: boolean;
}) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 44,
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: 18,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: quiet ? c.rule : c.ink,
        backgroundColor: quiet ? "transparent" : c.ink,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Text size="head" color={quiet ? c.ink : c.bg}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{
        minHeight: 44,
        minWidth: 44,
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: 14,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: selected ? c.ink : c.rule,
        backgroundColor: selected ? c.ink : "transparent",
      }}
    >
      <Text size="small" color={selected ? c.bg : c.ink} style={{ fontWeight: "600" }}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Joins the parts that exist with a middle dot. */
export const dots = (...parts: (string | undefined | null | false)[]) => parts.filter(Boolean).join(" · ");
