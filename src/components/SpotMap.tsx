import { useEffect, useRef } from 'react';
import { StyleSheet } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';

import { STATUS_META } from '../lib/types';
import { colors } from '../theme';
import type { SpotMapProps } from './SpotMap.types';

const NYC = { latitude: 40.7306, longitude: -73.9352, latitudeDelta: 0.35, longitudeDelta: 0.35 };

function zoomToDelta(zoom: number) {
  return 360 / Math.pow(2, zoom);
}

export function SpotMap({ spots, selectedId, onSelect, user, focus, route, onMoveEnd }: SpotMapProps) {
  const ref = useRef<MapView>(null);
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
      onRegionChangeComplete={(r) => onMoveEnd?.({ lat: r.latitude, lng: r.longitude })}
    >
      {spots.map((s) => (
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
