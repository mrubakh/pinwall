import { Linking, Platform } from 'react-native';

import type { LatLng } from './geo';

export function openDirections(to: LatLng, label: string) {
  const q = encodeURIComponent(label);
  const url =
    Platform.OS === 'ios'
      ? `http://maps.apple.com/?daddr=${to.lat},${to.lng}&q=${q}&dirflg=w`
      : `https://www.google.com/maps/dir/?api=1&destination=${to.lat},${to.lng}&travelmode=walking`;
  Linking.openURL(url).catch(() => {});
}

/** Google Maps walking directions through up to 9 waypoints. */
export function openRouteInMaps(start: LatLng, stops: LatLng[]) {
  const pts = stops.slice(0, 10);
  const dest = pts[pts.length - 1];
  const way = pts.slice(0, -1).map((p) => `${p.lat},${p.lng}`).join('|');
  const url = `https://www.google.com/maps/dir/?api=1&origin=${start.lat},${start.lng}&destination=${dest.lat},${dest.lng}&travelmode=walking${way ? `&waypoints=${encodeURIComponent(way)}` : ''}`;
  Linking.openURL(url).catch(() => {});
}
