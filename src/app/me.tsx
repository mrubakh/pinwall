import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton, Card, StatusPill } from '../components/ui';
import { remote } from '../lib/remote';
import { myStats, useLocal } from '../lib/store';
import { TYPE_META } from '../lib/types';
import { colors, type } from '../theme';

function level(points: number) {
  if (points >= 200) return { name: 'Board Legend', next: undefined };
  if (points >= 80) return { name: 'Neighborhood Scout', next: 200 };
  if (points >= 20) return { name: 'Regular', next: 80 };
  return { name: 'Newcomer', next: 20 };
}

export default function Me() {
  const local = useLocal();
  const insets = useSafeAreaInsets();
  const st = myStats();
  const lv = level(st.points);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 40, alignItems: 'center' }}>
      <View style={{ width: '100%', maxWidth: 640, paddingHorizontal: 20 }}>
        <BackButton onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        <Text style={[type.h1, { marginTop: 16 }]} accessibilityRole="header">
          Your Pinwall
        </Text>
        <Card style={{ marginTop: 16, backgroundColor: colors.ink }}>
          <Text style={[type.label, { color: colors.mustard }]}>{lv.name}</Text>
          <Text style={{ color: '#fff', fontSize: 44, fontWeight: '900', marginTop: 4 }}>{st.points} pts</Text>
          <Text style={{ color: '#CFC7B8', marginTop: 4 }}>{lv.next ? `${lv.next - st.points} points to the next level` : 'Top level. Thank you!'}</Text>
          <View style={{ flexDirection: 'row', marginTop: 16 }}>
            <Mini value={st.added} label="Spots" />
            <Mini value={st.checks} label="Check-ins" />
            <Mini value={st.photos} label="Photos" />
            <Mini value={st.rules} label="Rules" />
          </View>
        </Card>
        <Text style={[type.dim, { marginTop: 8, fontSize: 13 }]}>Spots are worth 10 points, rules 5, photos 3, check-ins 2.</Text>

        {local.added.length > 0 && (
          <>
            <Text style={[type.label, { marginTop: 24, marginBottom: 8 }]}>Spots you added</Text>
            {local.added.map((s) => (
              <Pressable key={s.id} onPress={() => router.push({ pathname: '/spot/[id]', params: { id: s.id } })} style={{ paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line }}>
                <Text style={[type.body, { fontWeight: '800' }]}>
                  {TYPE_META[s.type].emoji} {s.name}
                </Text>
                <View style={{ marginTop: 4 }}>
                  <StatusPill status={s.status} />
                </View>
              </Pressable>
            ))}
          </>
        )}

        <Card style={{ marginTop: 24 }}>
          <Text style={type.h2}>How Pinwall works</Text>
          <Text style={[type.body, { marginTop: 8 }]}>
            {'1. Find a board on the map.\n2. Check the rules and when someone last saw it.\n3. Post your flyer, then tap "Still there" to keep it fresh for the next person.\n4. Have lots of flyers? Plan a flyer route and walk the shortest loop.'}
          </Text>
        </Card>
        <Card style={{ marginTop: 14 }}>
          <Text style={type.h2}>Where the data comes from</Text>
          <Text style={[type.dim, { marginTop: 8 }]}>
            Libraries, recreation and older adult centers come from NYC Open Data. Laundromats, cafés, campuses, community centers, co-ops and notice boards come from OpenStreetMap (ODbL), refreshed from the Actions tab. Rules start as unconfirmed until someone checks. Everything else is added by people like you. {remote.enabled ? 'Your updates are shared with the community.' : 'Your updates are saved on this device.'} Maps © OpenStreetMap contributors.
          </Text>
        </Card>
        <Text style={[type.dim, { marginTop: 16, fontSize: 13, textAlign: 'center' }]}>Always follow posting rules. Posting on lampposts, utility poles, trees, mailboxes or bus shelters is illegal in NYC (Admin Code 10-119), with fines of $75 to $150 per flyer for a first offense.</Text>
      </View>
    </ScrollView>
  );
}

function Mini({ value, label }: { value: number; label: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={{ color: '#fff', fontSize: 22, fontWeight: '900' }}>{value}</Text>
      <Text style={{ color: '#D9D0BF', fontSize: 12, fontWeight: '700' }}>{label}</Text>
    </View>
  );
}
