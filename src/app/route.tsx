import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SpotMap } from '../components/SpotMap';
import { BackButton, Button, Card, Chip, StatusPill } from '../components/ui';
import { distance, formatDist, LatLng, orderStops, routeLength, walkMinutes } from '../lib/geo';
import { openRouteInMaps } from '../lib/links';
import { getMyLocation } from '../lib/location';
import { clearRouteDone, markRouteDone, useLocal, useSpots } from '../lib/store';
import { TYPE_META } from '../lib/types';
import { colors, radius, shadow, type } from '../theme';

const STARTS: { label: string; at: LatLng }[] = [
  { label: 'Union Square', at: { lat: 40.7359, lng: -73.9911 } },
  { label: 'Williamsburg', at: { lat: 40.7142, lng: -73.9614 } },
  { label: 'Upper West Side', at: { lat: 40.787, lng: -73.9754 } },
  { label: 'Astoria', at: { lat: 40.7644, lng: -73.9235 } },
  { label: 'Park Slope', at: { lat: 40.671, lng: -73.9814 } },
  { label: 'Harlem', at: { lat: 40.8116, lng: -73.9465 } },
];

export default function FlyerRoute() {
  const spots = useSpots();
  const local = useLocal();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [start, setStart] = useState<{ label: string; at: LatLng }>(STARTS[0]);
  const [count, setCount] = useState(6);
  const [skipNo, setSkipNo] = useState(true);

  useEffect(() => {
    getMyLocation().then((loc) => loc && setStart({ label: 'Your location', at: loc }));
  }, []);

  const stops = useMemo(() => {
    const pool = spots.filter((s) => (skipNo ? s.status !== 'no' : true) && !s.checks.some((c) => c.result === 'gone' && Date.now() - new Date(c.at).getTime() < 30 * 86400000));
    const near = pool.sort((a, b) => distance(start.at, a) - distance(start.at, b)).slice(0, count);
    return orderStops(start.at, near);
  }, [spots, start, count, skipNo]);

  const total = routeLength(start.at, stops);
  const done = stops.filter((s) => local.routeDone[s.id]).length;
  const routeProp = useMemo(() => ({ start: start.at, stops }), [start, stops]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ height: Math.max(260, height * 0.38) }}>
        <SpotMap spots={stops} route={routeProp} user={start.label === 'Your location' ? start.at : undefined} onSelect={(id) => router.push({ pathname: '/spot/[id]', params: { id } })} />
        <View style={{ position: 'absolute', top: insets.top + 12, left: 16 }}>
          <BackButton onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        </View>
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 120, alignItems: 'center' }}>
        <View style={{ width: '100%', maxWidth: 640, paddingHorizontal: 20, paddingTop: 18 }}>
          <Text style={type.h1} accessibilityRole="header">
            Flyer route
          </Text>
          <Text style={[type.dim, { marginTop: 4 }]}>The shortest walk past the boards nearest you.</Text>

          <Text style={[type.label, { marginTop: 18 }]}>Start from</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 8 }}>
            <Chip
              label="◎ My location"
              selected={start.label === 'Your location'}
              onPress={() => getMyLocation().then((loc) => loc && setStart({ label: 'Your location', at: loc }))}
            />
            {STARTS.map((s) => (
              <Chip key={s.label} label={s.label} selected={start.label === s.label} onPress={() => setStart(s)} />
            ))}
          </ScrollView>

          <Text style={[type.label, { marginTop: 10 }]}>How many boards</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
            {[4, 6, 8, 10].map((n) => (
              <Chip key={n} label={String(n)} selected={count === n} onPress={() => setCount(n)} />
            ))}
            <Chip label="Skip no-posting" selected={skipNo} onPress={() => setSkipNo((v) => !v)} />
          </View>

          <Card style={{ marginTop: 18, flexDirection: 'row' }}>
            <Stat value={String(stops.length)} label="Boards" />
            <Stat value={formatDist(total)} label="Walk" />
            <Stat value={`${walkMinutes(total)} min`} label="About" />
            <Stat value={`${done}/${stops.length}`} label="Posted" />
          </Card>

          {stops.map((s, i) => {
            const isDone = !!local.routeDone[s.id];
            return (
              <View key={s.id} style={styles.stop}>
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: isDone }}
                  accessibilityLabel={`Mark ${s.name} as posted`}
                  onPress={() => markRouteDone(s.id, !isDone)}
                  style={[styles.check, isDone && { backgroundColor: colors.green, borderColor: colors.green }]}
                >
                  <Text style={{ color: '#fff', fontWeight: '900' }}>{isDone ? '✓' : i + 1}</Text>
                </Pressable>
                <Pressable style={{ flex: 1 }} onPress={() => router.push({ pathname: '/spot/[id]', params: { id: s.id } })} accessibilityRole="button">
                  <Text style={[type.body, { fontWeight: '800', textDecorationLine: isDone ? 'line-through' : 'none' }]} numberOfLines={1}>
                    {TYPE_META[s.type].emoji} {s.name}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
                    <StatusPill status={s.status} />
                    <Text style={{ color: colors.inkFaint, fontSize: 13 }}>{formatDist(distance(i === 0 ? start.at : stops[i - 1], s))} from {i === 0 ? 'start' : 'last stop'}</Text>
                  </View>
                </Pressable>
              </View>
            );
          })}
          {done > 0 && <Button small kind="ghost" label="Reset progress" style={{ marginTop: 10 }} onPress={clearRouteDone} />}
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <View style={{ width: '100%', maxWidth: 640, paddingHorizontal: 20 }}>
          <Button label="Open walking route in Maps" icon="🧭" disabled={!stops.length} onPress={() => openRouteInMaps(start.at, stops)} />
        </View>
      </View>
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={{ fontSize: 20, fontWeight: '900', color: colors.ink }}>{value}</Text>
      <Text style={type.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stop: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
  check: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.ink, borderWidth: 2, borderColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 12, backgroundColor: 'rgba(251,246,236,0.97)', borderTopWidth: 1, borderTopColor: colors.line, alignItems: 'center', ...shadow, borderRadius: radius.sm },
});
