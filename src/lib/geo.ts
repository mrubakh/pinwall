export type LatLng = { lat: number; lng: number };

export function distance(a: LatLng, b: LatLng): number {
  const R = 6371000;
  const r = (d: number) => (d * Math.PI) / 180;
  const s = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

export function formatDist(m: number): string {
  const mi = m / 1609.344;
  if (mi < 0.1) return `${Math.round(m * 3.28084)} ft`;
  return `${mi < 10 ? mi.toFixed(1) : Math.round(mi)} mi`;
}

/** Walking minutes at about 3 mph. */
export function walkMinutes(m: number): number {
  return Math.max(1, Math.round(m / 80));
}

/** Shortest-ish walking order: nearest neighbor, then 2-opt improvement. Start is fixed. */
export function orderStops<T extends LatLng>(start: LatLng, stops: T[]): T[] {
  const rest = [...stops];
  const order: T[] = [];
  let cur: LatLng = start;
  while (rest.length) {
    let bi = 0;
    for (let i = 1; i < rest.length; i++) if (distance(cur, rest[i]) < distance(cur, rest[bi])) bi = i;
    cur = rest[bi];
    order.push(rest.splice(bi, 1)[0]);
  }
  const pts: LatLng[] = [start, ...order];
  let improved = true;
  let guard = 0;
  while (improved && guard++ < 50) {
    improved = false;
    for (let i = 1; i < pts.length - 2; i++) {
      for (let k = i + 1; k < pts.length - 1; k++) {
        const d0 = distance(pts[i - 1], pts[i]) + distance(pts[k], pts[k + 1]);
        const d1 = distance(pts[i - 1], pts[k]) + distance(pts[i], pts[k + 1]);
        if (d1 + 0.01 < d0) {
          const seg = pts.slice(i, k + 1).reverse();
          pts.splice(i, seg.length, ...seg);
          improved = true;
        }
      }
    }
  }
  return pts.slice(1) as T[];
}

export function routeLength(start: LatLng, stops: LatLng[]): number {
  let d = 0;
  let cur = start;
  for (const s of stops) {
    d += distance(cur, s);
    cur = s;
  }
  return d;
}

export function timeAgo(iso: string): string {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  const d = Math.round(s / 86400);
  if (d < 30) return `${d} day${d === 1 ? '' : 's'} ago`;
  const mo = Math.round(d / 30);
  return mo < 12 ? `${mo} month${mo === 1 ? '' : 's'} ago` : `${Math.round(mo / 12)} yr ago`;
}
