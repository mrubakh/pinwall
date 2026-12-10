// Builds src/data/spots.json: NYC places where flyers can go, from open data only.
// Sources: OpenStreetMap (Overpass API, ODbL) and NYC Open Data (Facilities Database).
// Google Maps data is not used: its terms forbid storing it or showing it on a non-Google map.
// Run with: node scripts/fetch-spots.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
// NYC = OSM relation 175905 (the five boroughs).
const QUERY = `[out:json][timeout:240];
area(id:3600175905)->.nyc;
(
  nwr["amenity"~"^(community_centre|social_centre|arts_centre)$"](area.nyc);
  nwr["leisure"="sports_centre"]["operator"~"Parks",i](area.nyc);
  nwr["leisure"]["name"~"Recreation Center",i](area.nyc);
  nwr["shop"="laundry"](area.nyc);
  nwr["amenity"~"^(university|college)$"]["name"](area.nyc);
  nwr["information"="board"]["board_type"~"notice|community",i](area.nyc);
  nwr["amenity"="notice_board"](area.nyc);
  nwr["shop"~"^(supermarket|greengrocer|convenience)$"]["name"~"co-?op|food coop",i](area.nyc);
  nwr["amenity"="cafe"][!"brand"][!"brand:wikidata"]["name"](area.nyc);
);
out center tags;`;

const ZIP_BORO = (z) => {
  const p = String(z || '').slice(0, 3);
  if (['100', '101', '102'].includes(p)) return 'Manhattan';
  if (p === '103') return 'Staten Island';
  if (p === '104') return 'Bronx';
  if (p === '112') return 'Brooklyn';
  if (['110', '111', '113', '114', '116'].includes(p)) return 'Queens';
  return undefined;
};
const CITY_BORO = { brooklyn: 'Brooklyn', bronx: 'Bronx', 'the bronx': 'Bronx', 'staten island': 'Staten Island', queens: 'Queens', manhattan: 'Manhattan' };

function osmType(t) {
  if (t.information === 'board' || t.amenity === 'notice_board') return 'street';
  if (t.shop === 'laundry') return 'laundromat';
  if (t.amenity === 'university' || t.amenity === 'college') return 'campus';
  if (t.amenity === 'cafe') return 'cafe';
  if (t.shop) return 'grocery';
  return 'community';
}

async function overpass() {
  for (let round = 0; round < 4; round++) {
    for (const url of OVERPASS) {
      try {
        const r = await fetch(url, { method: 'POST', body: new URLSearchParams({ data: QUERY }), headers: { 'User-Agent': 'pinwall-data-refresh' } });
        const text = await r.text();
        if (r.ok && text.trimStart().startsWith('{')) return JSON.parse(text).elements;
        console.log('overpass', url, r.status, text.slice(0, 300).replace(/\s+/g, ' '));
      } catch (e) {
        console.log('overpass', url, String(e));
      }
    }
    await new Promise((res) => setTimeout(res, 30000 * (round + 1)));
  }
  throw new Error('Overpass failed');
}

const out = [];
const seen = new Set();
const round = (n) => Math.round(n * 1e5) / 1e5;
function push(s) {
  if (!s.name || !s.lat || !s.lng) return;
  const k = `${s.name.toLowerCase()}|${s.lat.toFixed(3)}|${s.lng.toFixed(3)}`;
  if (seen.has(k)) return;
  seen.add(k);
  out.push(s);
}
const title = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/'S\b/g, "'s")
    .replace(/\b(Ii|Iii|Iv|Vi|Vii|Xvi|Ymca|Ywca|Ymha|Nycha|Hanac|Lihfe)\b/g, (w) => w.toUpperCase());

const stats = {};
for (const e of await overpass()) {
  const t = e.tags || {};
  const lat = e.lat ?? e.center?.lat;
  const lng = e.lon ?? e.center?.lon;
  const type = osmType(t);
  const name = t.name || (type === 'street' ? 'Community notice board' : undefined);
  const street = [t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' ');
  const borough = ZIP_BORO(t['addr:postcode']) || CITY_BORO[(t['addr:city'] || '').toLowerCase()];
  stats[type] = (stats[type] || 0) + 1;
  push({
    id: `osm-${e.type[0]}${e.id}`,
    name,
    type,
    lat: round(lat),
    lng: round(lng),
    address: street ? [street, borough].filter(Boolean).join(', ') : undefined,
    borough,
    url: t.website || t['contact:website'] || undefined,
    src: 'osm',
  });
}

// NYC Facilities Database: city-run recreation centers and older adult centers.
try {
  const where = encodeURIComponent("upper(factype) like '%RECREATION CENTER%' or upper(factype) like '%SENIOR CENTER%' or upper(factype) like '%OLDER ADULT%' or upper(factype) like '%COMMUNITY CENTER%' or upper(factype) like '%NEIGHBORHOOD CENTER%'");
  const r = await fetch(`https://data.cityofnewyork.us/resource/ji82-xba5.json?$where=${where}&$limit=5000`);
  const rows = r.ok ? await r.json() : [];
  console.log('facdb', r.status, rows.length);
  for (const f of rows) {
    const lat = Number(f.latitude);
    const lng = Number(f.longitude);
    if (!lat || !lng) continue;
    const kind = String(f.factype || '').toUpperCase();
    const sub = kind.replace(/^NYCHA COMMUNITY CENTER( - )?/, '');
    const isSenior = /SENIOR|SENOR|NORC/.test(kind);
    // Keep places open to the public: senior centers and NYCHA community centers, not offices, shops or storage.
    if (kind.startsWith('NYCHA') && sub && !/COMMUNITY CENTER|SENIOR|SENOR|CORNERSTONE|COMPASS|NORC|RECREATION|SPORTS/.test(sub)) continue;
    let name = title(f.facname).replace(/\bInc\b\.?|\bCorp\b\.?/g, '').replace(/[ ,]+$/, '').trim();
    if (!/center|centre/i.test(name)) name += isSenior ? ' Senior Center' : ' Community Center';
    const boro = title(f.boro) || undefined;
    stats.facdb = (stats.facdb || 0) + 1;
    push({ id: `nyc-${f.uid || f.facdb_id || `${lat},${lng}`}`, name, type: 'community', lat: round(lat), lng: round(lng), address: [title(f.address), boro].filter(Boolean).join(', '), borough: boro, src: 'nyc' });
  }
} catch (e) {
  console.log('facdb failed', String(e));
}

// Fill a missing borough from the nearest library branch (good enough for a label).
const libs = [...readFileSync('src/data/libraries.ts', 'utf8').matchAll(/"lat": ([\d.-]+),\s*"lng": ([\d.-]+),[\s\S]*?"borough": "([^"]+)"/g)].map((m) => ({ lat: +m[1], lng: +m[2], borough: m[3] }));
for (const s of out) {
  if (s.borough || !libs.length) continue;
  let best = libs[0];
  let bd = Infinity;
  for (const l of libs) {
    const d = (l.lat - s.lat) ** 2 + ((l.lng - s.lng) * 0.76) ** 2;
    if (d < bd) [bd, best] = [d, l];
  }
  s.borough = best.borough;
  if (s.address && !s.address.includes(s.borough)) s.address += `, ${s.borough}`;
}

out.sort((a, b) => a.id.localeCompare(b.id));
const rows = out.map((s) => [s.id, s.name, s.type, s.lat, s.lng, s.address ?? '', s.borough ?? '', s.url ?? '', s.src]);
writeFileSync('src/data/spots.json', JSON.stringify(rows));
const byType = {};
for (const s of out) byType[s.type] = (byType[s.type] || 0) + 1;
console.log('raw', stats, 'kept', out.length, byType);
