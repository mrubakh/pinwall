import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RulesForm } from '../../components/forms';
import { BackButton, Button, Card, StatusPill } from '../../components/ui';
import { timeAgo } from '../../lib/geo';
import { openDirections } from '../../lib/links';
import { addCheck, addPhoto, deleteMySpot, lastSeen, setRules, useSpots } from '../../lib/store';
import { CheckResult, STATUS_META, TYPE_META } from '../../lib/types';
import { colors, radius, type } from '../../theme';

const CHECK_LABEL: Record<CheckResult, string> = { there: 'Board is there', full: 'Board is full', gone: 'Board is gone' };

export default function SpotDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const spots = useSpots();
  const spot = spots.find((s) => s.id === id);
  const insets = useSafeAreaInsets();
  const [editing, setEditing] = useState(false);
  const [thanks, setThanks] = useState<string>();

  if (!spot) {
    return (
      <View style={[styles.page, { paddingTop: insets.top + 12, paddingHorizontal: 20 }]}>
        <BackButton onPress={() => router.back()} />
        <Text style={[type.h2, { marginTop: 20 }]}>This spot isn't here anymore.</Text>
      </View>
    );
  }

  const seen = lastSeen(spot);
  const fresh = seen && Date.now() - new Date(seen).getTime() < 14 * 86400000;
  const check = async (r: CheckResult) => {
    await addCheck(spot.id, r);
    setThanks(r === 'there' ? 'Thanks! The board is marked as checked today.' : r === 'full' ? 'Thanks. Others will know it is full.' : 'Thanks. Others will know it is gone.');
  };
  const photo = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6, base64: false });
    if (!res.canceled && res.assets[0]) {
      await addPhoto(spot.id, res.assets[0].uri);
      setThanks('Photo added. Thanks for keeping Pinwall fresh!');
    }
  };
  const camera = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return photo();
    const res = await ImagePicker.launchCameraAsync({ quality: 0.6 });
    if (!res.canceled && res.assets[0]) {
      await addPhoto(spot.id, res.assets[0].uri);
      setThanks('Photo added. Thanks for keeping Pinwall fresh!');
    }
  };

  return (
    <ScrollView style={styles.page} contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 40, alignItems: 'center' }}>
      <View style={{ width: '100%', maxWidth: 640, paddingHorizontal: 20 }}>
        <BackButton onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        <Text style={[type.label, { marginTop: 18 }]}>
          {TYPE_META[spot.type].emoji} {TYPE_META[spot.type].label}
          {spot.borough ? ` · ${spot.borough}` : ''}
        </Text>
        <Text style={[type.h1, { marginTop: 4 }]} accessibilityRole="header">
          {spot.name}
        </Text>
        {!!spot.address && <Text style={[type.dim, { marginTop: 4 }]}>{spot.address}</Text>}
        {!!spot.source && <Text style={[type.dim, { marginTop: 2, fontSize: 12 }]}>Location from {spot.source}</Text>}

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 14, flexWrap: 'wrap', alignItems: 'center' }}>
          <StatusPill status={spot.status} big />
          <View style={[styles.fresh, { backgroundColor: fresh ? '#2E9A5B22' : colors.line }]}>
            <Text style={{ fontWeight: '800', fontSize: 13, color: fresh ? '#2E9A5B' : colors.inkDim }}>{seen ? `Checked ${timeAgo(seen)}` : 'Never checked'}</Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
          <Button label="Directions" icon="🧭" kind="dark" style={{ flex: 1 }} onPress={() => openDirections(spot, spot.name)} />
          {!!spot.url && <Button label="Website" kind="secondary" style={{ flex: 1 }} onPress={() => Linking.openURL(spot.url!)} />}
        </View>

        {/* Rules */}
        <Card style={{ marginTop: 20 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={type.h2}>Posting rules</Text>
            <Pressable accessibilityRole="button" onPress={() => setEditing((e) => !e)} hitSlop={8}>
              <Text style={{ color: colors.blue, fontWeight: '800' }}>{editing ? 'Cancel' : 'Update'}</Text>
            </Pressable>
          </View>
          {editing ? (
            <RulesForm
              initialStatus={spot.status}
              initial={spot.rules}
              onSave={async (s, r) => {
                await setRules(spot.id, s, r);
                setEditing(false);
                setThanks('Rules updated. You just saved someone a wasted trip.');
              }}
            />
          ) : (
            <>
              <Text style={[type.dim, { marginTop: 6 }]}>{STATUS_META[spot.status].help}</Text>
              <Rule label="Who approves" value={spot.rules.approval} />
              <Rule label="Max size" value={spot.rules.maxSize} />
              <Rule label="Stays up for" value={spot.rules.duration} />
              {!!spot.rules.notes && (
                <View style={{ marginTop: 12 }}>
                  <Text style={type.label}>{spot.statusBy === 'seed' ? 'General tip' : 'Notes'}</Text>
                  <Text style={[type.body, { marginTop: 4 }]}>{spot.rules.notes}</Text>
                </View>
              )}
              <Text style={{ color: colors.inkFaint, fontSize: 12, marginTop: 12 }}>
                {spot.statusBy === 'seed'
                  ? 'Not confirmed for this spot yet. Been there? Tap Update.'
                  : spot.statusBy === 'you'
                    ? 'Reported by you.'
                    : 'Reported by the community.'}
              </Text>
            </>
          )}
        </Card>

        {/* Check in */}
        <Card style={{ marginTop: 14 }}>
          <Text style={type.h2}>Were you just here?</Text>
          <Text style={[type.dim, { marginTop: 4 }]}>One tap helps the next person.</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
            <Button small label="✓ Still there" kind="secondary" onPress={() => check('there')} />
            <Button small label="Full" kind="secondary" onPress={() => check('full')} />
            <Button small label="Gone" kind="secondary" onPress={() => check('gone')} />
          </View>
          {!!thanks && <Text style={{ color: colors.green, fontWeight: '700', marginTop: 12 }}>{thanks}</Text>}
        </Card>

        {/* Photos */}
        <Card style={{ marginTop: 14 }}>
          <Text style={type.h2}>Board photos</Text>
          {spot.photos.length === 0 ? (
            <Text style={[type.dim, { marginTop: 4 }]}>No photos yet. A photo shows how busy the board is and what gets posted.</Text>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, marginTop: 12 }}>
              {spot.photos.map((p, i) => (
                <View key={i}>
                  <Image source={{ uri: p.uri }} style={styles.photo} accessibilityLabel={`Photo of the board, ${timeAgo(p.at)}`} />
                  <Text style={{ color: colors.inkFaint, fontSize: 12, marginTop: 4 }}>{timeAgo(p.at)}</Text>
                </View>
              ))}
            </ScrollView>
          )}
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            <Button small label="📷 Take photo" kind="dark" style={{ flex: 1 }} onPress={camera} />
            <Button small label="Choose photo" kind="secondary" style={{ flex: 1 }} onPress={photo} />
          </View>
        </Card>

        {/* History */}
        {spot.checks.length > 0 && (
          <Card style={{ marginTop: 14 }}>
            <Text style={type.h2}>Recent check-ins</Text>
            {spot.checks.slice(0, 8).map((c, i) => (
              <View key={i} style={styles.row}>
                <Text style={type.body}>{CHECK_LABEL[c.result]}</Text>
                <Text style={type.dim}>
                  {c.by === 'you' ? 'You · ' : ''}
                  {timeAgo(c.at)}
                </Text>
              </View>
            ))}
          </Card>
        )}

        {spot.addedBy === 'you' && (
          <Button
            label="Delete this spot"
            kind="ghost"
            style={{ marginTop: 18 }}
            onPress={async () => {
              await deleteMySpot(spot.id);
              router.replace('/');
            }}
          />
        )}
      </View>
    </ScrollView>
  );
}

function Rule({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <View style={styles.row}>
      <Text style={type.dim}>{label}</Text>
      <Text style={[type.body, { fontWeight: '700', flexShrink: 1, textAlign: 'right' }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  fresh: { borderRadius: radius.pill, paddingVertical: 7, paddingHorizontal: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.line },
  photo: { width: 140, height: 180, borderRadius: radius.md, backgroundColor: colors.line },
});
