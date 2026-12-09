/**
 * Optional shared backend on Supabase's free tier. Without these two environment variables
 * Pinwall runs fully on the device. Schema: docs/supabase.sql
 */
import type { CheckResult, Rules, Spot, Status } from './types';

const URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

async function call(path: string, init?: RequestInit) {
  const res = await fetch(`${URL}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: KEY!, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json', Prefer: 'return=minimal', ...(init?.headers ?? {}) },
  });
  if (!res.ok) throw new Error(`Supabase ${res.status}`);
  return res.status === 204 || res.status === 201 ? null : res.json();
}

export const remote = {
  enabled: !!(URL && KEY),
  async fetchSpots(): Promise<Spot[]> {
    const rows: any[] = await call('spots?select=*&limit=5000');
    const checks: any[] = await call('checks?select=*&order=created_at.desc&limit=5000');
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      type: r.type,
      lat: r.lat,
      lng: r.lng,
      address: r.address ?? undefined,
      status: r.status,
      statusBy: 'community',
      rules: r.rules ?? {},
      checks: checks.filter((c) => c.spot_id === r.id).map((c) => ({ at: c.created_at, result: c.result, by: 'community' as const })),
      photos: [],
      addedBy: 'community',
      createdAt: r.created_at,
    }));
  },
  addSpot: (s: Spot) =>
    call('spots', { method: 'POST', body: JSON.stringify({ id: s.id, name: s.name, type: s.type, lat: s.lat, lng: s.lng, address: s.address, status: s.status, rules: s.rules }) }),
  addCheck: (spotId: string, result: CheckResult) => call('checks', { method: 'POST', body: JSON.stringify({ spot_id: spotId, result }) }),
  reportRules: (spotId: string, status: Status, rules: Rules) =>
    call('rule_reports', { method: 'POST', body: JSON.stringify({ spot_id: spotId, status, rules }) }),
};
