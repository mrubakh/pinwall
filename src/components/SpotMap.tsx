import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import MapView, { Marker, Polyline, Region } from 'react-native-maps';

import { STATUS_META } from '../lib/types';
import { colors } from '../theme';
import type { SpotMapProps } from './SpotMap.types';

const NYC = { latitude: 40.7306, longitude: -73.9352, latitudeDelta: 0.35, longitudeDelta: 0.35 };
// Native maps slow down with thousands of pins, so only draw the closest ones on screen.
const MAX_PINS = 250;

function zoomToDelta(zoom: number) {
  return 360 / Math.pow(2, zoom);
}

export function SpotMap({ spots, selectedId, onSelect, user, focus, route, onMoveEnd }: SpotMapProps) {
  const ref = useRef<MapView>(null);
  const [region, setRegion] = useState<Region>(NYC);
  const shown = useMemo(() => {
    const inView = spots.filter(
      (s) =>
        s.id === selectedId ||
        (Math.abs(s.lat - region.latitude) < region.latitudeDelta / 1.8 && Math.abs(s.lng - region.longitude) < region.longitudeDelta / 1.8),
    );
    if (inView.length <= MAX_PINS) return inView;
    const d = (s: { lat: number; lng: number }) => (s.lat - region.latitude) ** 2 + (s.lng - region.longitude) ** 2;
    return inView.sort((a, b) => (a.id === selectedId ? -1 : b.id === selectedId ? 1 : d(a) - d(b))).slice(0, MAX_PINS);
  }, [spots, region, selectedId]);
  useEffect(() => {
    if (!focus) return;
    const d = zoomToDelta(focus.zoom);
    ref.current?.animateToRegion({ latitude: focus.center.lat, longitude: focus.center.lng, latitudeDelta: d, longitudeDelta: d }, 450);
  }, [focus?.key]);

  return (
    <MapView
      ref={ref}
      style={StyleSheet.absoluteFill}
      initialRegion={NYC}
      showsUserLocation={!!user}
      showsPointsOfInterests={false}
      onRegionChangeComplete={(r) => {
        setRegion(r);
        onMoveEnd?.({ lat: r.latitude, lng: r.longitude });
      }}
    >
      {shown.map((s) => (
        <Marker
          key={s.id}
          coordinate={{ latitude: s.lat, longitude: s.lng }}
          pinColor={STATUS_META[s.status].color}
          onPress={() => onSelect?.(s.id)}
          opacity={selectedId && selectedId !== s.id ? 0.75 : 1}
          tracksViewChanges={false}
        />
      ))}
      {route && route.stops.length > 0 && (
        <Polyline
          coordinates={[route.start, ...route.stops].map((p) => ({ latitude: p.lat, longitude: p.lng }))}
          strokeColor={colors.blue}
          strokeWidth={4}
          lineDashPattern={[8, 6]}
        />
      )}
    </MapView>
  );
}
