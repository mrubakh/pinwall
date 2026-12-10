import type { LatLng } from './geo';

/** Turns a New York street address into coordinates with OpenStreetMap's free Nominatim service. */
export async function geocodeNYC(address: string): Promise<LatLng | undefined> {
  const q = /new york|ny\b|brooklyn|queens|bronx|staten|manhattan/i.test(address) ? address : `${address}, New York, NY`;
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=us&viewbox=-74.27,40.92,-73.68,40.48&bounded=1&q=${encodeURIComponent(q)}`;
  try {
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    const json = (await res.json()) as { lat: string; lon: string }[];
    if (!json[0]) return;
    return { lat: Number(json[0].lat), lng: Number(json[0].lon) };
  } catch {
    return;
  }
}
