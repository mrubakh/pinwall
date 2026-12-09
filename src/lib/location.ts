import * as Location from 'expo-location';

import type { LatLng } from './geo';

let cached: LatLng | undefined;

/** Asks for location once and returns it, or undefined if denied or unavailable. */
export async function getMyLocation(): Promise<LatLng | undefined> {
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== 'granted') return undefined;
    const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    cached = { lat: p.coords.latitude, lng: p.coords.longitude };
    return cached;
  } catch {
    return undefined;
  }
}

export function lastKnown(): LatLng | undefined {
  return cached;
}
