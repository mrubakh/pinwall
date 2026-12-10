import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SpotMap } from '../components/SpotMap';
import { Button, Card, Chip, StatusPill } from '../components/ui';
import { distance, formatDist, LatLng, timeAgo } from '../lib/geo';
import { openDirections } from '../lib/links';
import { getMyLocation } from '../lib/location';
import { addCheck, lastSeen, setOnboarded, useLocal, useSpots } from '../lib/store';
import { SpotType, STATUS_META, TYPE_META } from '../lib/types';
import { colors, radius, shadow, type } from '../theme';

const FILTERS: { key: 'all' | 'allowed' | SpotType; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'allowed', label: '✓ Allowed' },
  { key: 'library', label: '📚 Libraries' },
  { key: 'laundromat', label: '🧺 Laundromats' },
  { key: 'cafe', label: '☕ Cafés' },
  { key: 'community', label: '🏘️ Community' },
  { key: 'campus', label: '🎓 Campus' },
  { key: 'street', label: '🪧 Street' },
];

export default function MapHome() {
  const spots = useSpots();
  const local = useLocal();
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['key']>('all');
  const [selectedId, setSelectedId] = useState<string>();
  const [me, setMe] = useState<LatLng>();
  const [center, setCenter] = useState<LatLng>({ lat: 40.7306, lng: -73.9352 });
  const [focus, setFocus] = useState<{ center: LatLng; zoom: number; key: number }>();
  const [locating, setLocating] = useState(false);

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    return spots.filter((s) => {
      if (filter === 'allowed' && s.status !== 'allowed') return false;
      if (filter !== 'all' && filter !== 'allowed' && s.type !== filter) return false;
      if (term && !`${s.name} ${s.address ?? ''} ${s.borough ?? ''}`.toLowerCase().includes(term)) return false;
      return true;
    });
  }, [spots, q, filter]);

  const origin = me ?? center;
  const nearest = useMemo(
    () => [...visible].sort((a, b) => distance(origin, a) - distance(origin, b)).slice(0, 12),
    [visible, origin],
  );
  const selected = spots.find((s) => s.id === selectedId);

  const select = (id: string) => {
    setSelectedId(id);
    const s = spots.find((x) => x.id === id);
    if (s) setFocus({ center: s, zoom: 15, key: Date.now() });
  };

  const locate = async () => {
    setLocating(true);
    const loc = await getMyLocation();
    setLocating(false);
    if (loc) {
      setMe(loc);
      setFocus({ center: loc, zoom: 15, key: Date.now() });
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <SpotMap spots={visible} selectedId={selectedId} onSelect={select} user={me} focus={focus} onMoveEnd={setCenter} />

      {/* Top: brand, search, filters */}
      <View style={[styles.top, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
        <View style={styles.brandRow}>
          <View style={styles.brand}>
            <Text style={{ fontSize: 18 }}>📌</Text>
            <Text style={{ fontSize: 20, fontWeight: '900', color: colors.ink, letterSpacing: -0.3 }}>Pinwall</Text>
            <Text style={{ fontSize: 12, fontWeight: '800', color: colors.pin }}>NYC</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Your activity and about Pinwall" onPress={() => router.push('/me')} style={styles.meBtn}>
            <Text style={{ fontSize: 16 }}>👤</Text>
          </Pressable>
        </View>
        <View style={styles.search}>
          <Text style={{ fontSize: 16, color: colors.inkFaint }}>⌕</Text>
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Search a place or neighborhood"
            placeholderTextColor={colors.inkFaint}
            style={styles.searchInput}
            accessibilityLabel="Search spots"
            returnKeyType="search"
          />
          {!!q && (
            <Pressable accessibilityLabel="Clear search" onPress={() => setQ('')} hitSlop={10}>
              <Text style={{ color: colors.inkFaint, fontSize: 16 }}>✕</Text>
            </Pressable>
          )}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingVertical: 10 }}>
          {FILTERS.map((f) => (
            <Chip key={f.key} label={f.label} selected={filter === f.key} onPress={() => setFilter(f.key)} />
          ))}
        </ScrollView>
      </View>

      {/* Bottom */}
      <View style={[styles.bottom, { paddingBottom: insets.bottom + 12 }]} pointerEvents="box-none">
        <View style={styles.fabRow} pointerEvents="box-none">
          <Pressable accessibilityRole="button" accessibilityLabel="Show spots near me" onPress={locate} style={styles.fab}>
            <Text style={{ fontSize: 15, fontWeight: '800', color: colors.blue }}>{locating ? '…' : '◎ Near me'}</Text>
          </Pressable>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable accessibilityRole="button" accessibilityLabel="Plan a flyer route" onPress={() => router.push('/route')} style={[styles.fab, { backgroundColor: colors.ink }]}>
              <Text style={{ fontSize: 15, fontWeight: '800', color: '#fff' }}>🗺 Flyer route</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Add a spot" onPress={() => router.push({ pathname: '/add', params: { lat: String(center.lat), lng: String(center.lng) } })} style={[styles.fab, { backgroundColor: colors.pin }]}>
              <Text style={{ fontSize: 15, fontWeight: '800', color: '#fff' }}>＋ Add</Text>
            </Pressable>
          </View>
        </View>

        {!local.onboarded ? (
          <Card style={{ marginHorizontal: 16 }}>
            <Text style={type.h2}>Find where your flyer will actually be seen.</Text>
            <Text style={[type.dim, { marginTop: 6 }]}>
              Pinwall maps the public bulletin boards of New York. Tap a pin to see the rules, when it was last checked, and how to get there. Lampposts and utility poles are off limits in NYC (fines start at $75 a flyer), so Pinwall only maps real boards.
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 }}>
              {(['allowed', 'ask', 'no', 'unknown'] as const).map((s) => (
                <StatusPill key={s} status={s} />
              ))}
            </View>
            <Button label="Start exploring" style={{ marginTop: 14 }} onPress={() => setOnboarded()} />
          </Card>
        ) : selected ? (
          <Card style={{ marginHorizontal: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={type.label}>
                  {TYPE_META[selected.type].emoji} {TYPE_META[selected.type].label}
                  {me ? ` · ${formatDist(distance(me, selected))}` : ''}
                </Text>
                <Text style={[type.h2, { marginTop: 4 }]} numberOfLines={2}>
                  {selected.name}
                </Text>
              </View>
              <Pressable accessibilityLabel="Close" onPress={() => setSelectedId(undefined)} hitSlop={12}>
                <Text style={{ fontSize: 18, color: colors.inkFaint }}>✕</Text>
              </Pressable>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 }}>
              <StatusPill status={selected.status} />
              <Text style={[type.dim, { fontSize: 13 }]}>{lastSeen(selected) ? `Checked ${timeAgo(lastSeen(selected)!)}` : 'Not checked yet'}</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
              <Button small label="Details" kind="dark" style={{ flex: 1 }} onPress={() => router.push({ pathname: '/spot/[id]', params: { id: selected.id } })} />
              <Button small label="Directions" kind="secondary" style={{ flex: 1 }} onPress={() => openDirections(selected, selected.name)} />
              <Button small label="Still there ✓" kind="secondary" style={{ flex: 1 }} onPress={() => addCheck(selected.id, 'there')} />
            </View>
          </Card>
        ) : (
          <View>
            <Text style={[type.label, { marginLeft: 20, marginBottom: 8, color: colors.ink }]}>
              {visible.length} spots{me ? ' · closest to you' : ' · closest to map center'}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingHorizontal: 16 }}>
              {nearest.map((s) => (
                <Pressable key={s.id} accessibilityRole="button" accessibilityLabel={`${s.name}, ${STATUS_META[s.status].label}`} onPress={() => select(s.id)} style={styles.mini}>
                  <Text style={{ fontSize: 22 }}>{TYPE_META[s.type].emoji}</Text>
                  <Text style={{ fontWeight: '800', color: colors.ink, marginTop: 6 }} numberOfLines={2}>
                    {s.name}
                  </Text>
                  <View style={{ marginTop: 'auto', paddingTop: 8 }}>
                    <StatusPill status={s.status} />
                    <Text style={{ color: colors.inkFaint, fontSize: 12, marginTop: 6 }}>{formatDist(distance(origin, s))}</Text>
                  </View>
                </Pressable>
              ))}
              {nearest.length === 0 && (
                <Card style={{ width: 280 }}>
                  <Text style={type.h2}>Nothing here yet</Text>
                  <Text style={[type.dim, { marginTop: 4 }]}>Know a board nearby? Add it in 20 seconds.</Text>
                </Card>
              )}
            </ScrollView>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { position: 'absolute', left: 0, right: 0, top: 0 },
  brandRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.paper, borderRadius: radius.pill, paddingVertical: 8, paddingHorizontal: 14, ...shadow },
  meBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', ...shadow },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 16, marginTop: 10, backgroundColor: colors.paper, borderRadius: radius.md, paddingHorizontal: 14, ...shadow },
  searchInput: { flex: 1, paddingVertical: 13, fontSize: 16, color: colors.ink },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  fabRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, marginBottom: 12 },
  fab: { backgroundColor: colors.paper, borderRadius: radius.pill, paddingVertical: 12, paddingHorizontal: 16, ...shadow },
  mini: { width: 150, height: 150, backgroundColor: colors.paper, borderRadius: radius.lg, padding: 14, ...shadow },
});
