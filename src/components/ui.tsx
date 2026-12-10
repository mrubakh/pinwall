import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';

import { STATUS_META, Status } from '../lib/types';
import { colors, radius, shadow } from '../theme';

export function Button({ label, onPress, kind = 'primary', icon, style, small, disabled }: { label: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'dark' | 'ghost'; icon?: string; style?: ViewStyle; small?: boolean; disabled?: boolean }) {
  const bg = kind === 'primary' ? colors.pin : kind === 'dark' ? colors.ink : kind === 'secondary' ? colors.paper : 'transparent';
  const fg = kind === 'primary' || kind === 'dark' ? '#fff' : colors.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor: bg, paddingVertical: small ? 10 : 15, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 },
        kind === 'secondary' && { borderWidth: 1.5, borderColor: colors.line },
        pressed && { transform: [{ scale: 0.98 }] },
        style,
      ]}
    >
      {!!icon && <Text style={{ fontSize: small ? 14 : 17 }}>{icon}</Text>}
      <Text style={{ color: fg, fontWeight: '800', fontSize: small ? 14 : 16 }}>{label}</Text>
    </Pressable>
  );
}

export function Chip({ label, selected, onPress, color }: { label: string; selected?: boolean; onPress: () => void; color?: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected && { backgroundColor: color ?? colors.ink, borderColor: color ?? colors.ink }]}
    >
      <Text style={{ color: selected ? '#fff' : colors.ink, fontWeight: '700', fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}

export function StatusPill({ status, big }: { status: Status; big?: boolean }) {
  const m = STATUS_META[status];
  return (
    <View style={[styles.pill, { backgroundColor: m.color + '22', paddingVertical: big ? 7 : 4, paddingHorizontal: big ? 12 : 9 }]}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: m.color }} />
      <Text style={{ color: m.color, fontWeight: '800', fontSize: big ? 14 : 12 }}>{big ? m.label : m.short}</Text>
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function BackButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onPress} hitSlop={12} style={styles.back}>
      <Text style={{ fontSize: 22, color: colors.ink, marginTop: -2 }}>‹</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { borderRadius: radius.pill, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  chip: { paddingVertical: 10, minHeight: 42, justifyContent: 'center', paddingHorizontal: 15, borderRadius: radius.pill, backgroundColor: colors.paper, borderWidth: 1.5, borderColor: colors.line },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: radius.pill, alignSelf: 'flex-start' },
  card: { backgroundColor: colors.paper, borderRadius: radius.lg, padding: 16, ...shadow },
  back: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', ...shadow },
});
