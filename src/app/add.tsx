import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Field } from '../components/forms';
import { BackButton, Button, Card, Chip } from '../components/ui';
import { LatLng } from '../lib/geo';
import { geocodeNYC } from '../lib/geocode';
import { getMyLocation } from '../lib/location';
import { addSpot } from '../lib/store';
import { SpotType, Status, STATUS_META, TYPE_META } from '../lib/types';
import { colors, radius, type } from '../theme';

const TYPES: SpotType[] = ['library', 'laundromat', 'cafe', 'community', 'campus', 'grocery', 'street', 'other'];

export default function AddSpot() {
  const params = useLocalSearchParams<{ lat?: string; lng?: string }>();
  const insets = useSafeAreaInsets();
  const [where, setWhere] = useState<LatLng | undefined>(
    params.lat ? { lat: Number(params.lat), lng: Number(params.lng) } : { lat: 40.7306, lng: -73.9352 },
  );
  const [exact, setExact] = useState(false);
  const [whereLabel, setWhereLabel] = useState(params.lat ? 'Where your map was centered. Add the address for an exact pin.' : 'Add the address below so we can pin it.');
  const [err, setErr] = useState<string>();
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [kind, setKind] = useState<SpotType>('cafe');
  const [status, setStatus] = useState<Status>('allowed');
  const [notes, setNotes] = useState('');
  const [photo, setPhoto] = useState<string>();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getMyLocation().then((loc) => {
      if (loc) {
        setWhere(loc);
        setExact(true);
        setWhereLabel('Right where you are now');
      }
    });
  }, []);

  const pick = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync().catch(() => ({ granted: false }));
    const res = perm.granted ? await ImagePicker.launchCameraAsync({ quality: 0.6 }) : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6 });
    if (!res.canceled && res.assets[0]) setPhoto(res.assets[0].uri);
  };

  const needsAddress = !exact && !params.lat;
  const canSave = name.trim().length > 1 && !!where && !saving && (!needsAddress || address.trim().length > 4);
  const save = async () => {
    if (!where) return;
    setSaving(true);
    setErr(undefined);
    let at = where;
    if (!exact && address.trim()) {
      const found = await geocodeNYC(address.trim());
      if (found) at = found;
      else if (needsAddress) {
        setSaving(false);
        setErr("We couldn't find that address. Try adding the street number and borough, like 123 Bedford Ave, Brooklyn.");
        return;
      }
    }
    const s = await addSpot({ name: name.trim(), type: kind, lat: at.lat, lng: at.lng, address: address.trim() || undefined, status, rules: { notes: notes.trim() || undefined }, photo });
    router.replace({ pathname: '/spot/[id]', params: { id: s.id } });
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 40, alignItems: 'center' }} keyboardShouldPersistTaps="handled">
      <View style={{ width: '100%', maxWidth: 640, paddingHorizontal: 20 }}>
        <BackButton onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        <Text style={[type.h1, { marginTop: 16 }]} accessibilityRole="header">
          Add a spot
        </Text>
        <Text style={[type.dim, { marginTop: 4 }]}>Found a board people can read? Pin it for everyone.</Text>

        <Card style={{ marginTop: 18 }}>
          <Text style={type.label}>Location</Text>
          <Text style={[type.body, { marginTop: 4, fontWeight: '700' }]}>{where ? `📍 ${whereLabel}` : 'Finding you…'}</Text>
          <Field label="Name" value={name} onChange={setName} placeholder="e.g. Sunshine Laundromat" />
          <Field label={needsAddress ? 'Address' : 'Address (optional)'} value={address} onChange={setAddress} placeholder="e.g. 123 Bedford Ave, Brooklyn" />
        </Card>

        <Card style={{ marginTop: 14 }}>
          <Text style={type.label}>What kind of place?</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
            {TYPES.map((t) => (
              <Chip key={t} label={`${TYPE_META[t].emoji} ${TYPE_META[t].label}`} selected={kind === t} onPress={() => setKind(t)} />
            ))}
          </View>
          <Text style={[type.label, { marginTop: 18 }]}>Can people post here?</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
            {(['allowed', 'ask', 'no', 'unknown'] as const).map((s) => (
              <Chip key={s} label={STATUS_META[s].short} selected={status === s} color={STATUS_META[s].color} onPress={() => setStatus(s)} />
            ))}
          </View>
          <Field label="Tips (optional)" value={notes} onChange={setNotes} placeholder="e.g. Ask the barista. Clears out every Monday." multiline />
        </Card>

        <Card style={{ marginTop: 14 }}>
          <Text style={type.label}>Photo of the board (optional)</Text>
          {photo ? (
            <Pressable onPress={pick} accessibilityLabel="Change photo">
              <Image source={{ uri: photo }} style={{ width: '100%', height: 220, borderRadius: radius.md, marginTop: 10 }} />
            </Pressable>
          ) : (
            <Button label="📷 Add a photo" kind="secondary" style={{ marginTop: 10 }} onPress={pick} />
          )}
        </Card>

        {!!err && <Text style={[type.dim, { color: colors.pin, marginTop: 14 }]}>{err}</Text>}
        {!canSave && !saving && (
          <Text style={[type.dim, { marginTop: 14, textAlign: 'center' }]}>{name.trim().length < 2 ? 'Add a name to pin it.' : needsAddress ? 'Add the address to pin it.' : ''}</Text>
        )}
        <Button label={saving ? 'Saving…' : 'Pin it'} style={{ marginTop: 12 }} disabled={!canSave} onPress={save} />
      </View>
    </ScrollView>
  );
}
