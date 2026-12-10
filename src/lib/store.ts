import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

import { SEED_LIBRARIES } from '../data/libraries';
import OPEN_SPOTS from '../data/spots.json';
import { remote } from './remote';
import type { Check, CheckResult, Photo, Rules, Spot, SpotType, Status } from './types';

const KEY = 'pinwall.local.v1';

type Overlay = { status?: Status; rules?: Rules; checks: Check[]; photos: Photo[] };
type Local = {
  added: Spot[];
  overlays: Record<string, Overlay>;
  routeDone: Record<string, string>;
  onboarded: boolean;
};

// Honest starting tips per kind of place. Real rules come from people checking the spot.
const TIPS: Record<SpotType, string> = {
  library:
    'Most library branches have a community bulletin board near the entrance. Ask staff at the front desk before posting. Some branches only accept flyers for free or nonprofit events.',
  community:
    'Community and recreation centers often have a lobby board for local events. Ask at the front desk, and expect free or nonprofit events to get priority.',
  laundromat:
    'Many laundromats have a corkboard by the machines or the door. Ask the attendant or owner before posting.',
  cafe: 'Independent cafés often keep a community board by the door or the restrooms. Ask the staff first, and buy something.',
  campus:
    'Campus boards usually need approval from student life or the building office, and some are students only. Check the school rules before posting.',
  grocery: 'Food co-ops usually have a member board. Ask at the service desk, some are members only.',
  street:
    'This is a mapped public notice board. Check what it is for before posting. Never post on lampposts, utility poles, trees or mailboxes in NYC: it is illegal and fines start at $75 per flyer.',
  other: 'Ask before posting.',
};

type OpenRow = [string, string, SpotType, number, number, string, string, string, string];

const SEED: Spot[] = [
  ...SEED_LIBRARIES.map((l) => ({
    id: l.id,
    name: l.name,
    type: 'library' as SpotType,
    lat: l.lat,
    lng: l.lng,
    address: l.address,
    borough: l.borough,
    url: l.url,
    source: 'NYC Open Data',
  })),
  ...(OPEN_SPOTS as unknown as OpenRow[]).map(([id, name, t, lat, lng, address, borough, url, src]) => ({
    id,
    name,
    type: t,
    lat,
    lng,
    address: address || undefined,
    borough: borough || undefined,
    url: url || undefined,
    source: src === 'nyc' ? 'NYC Open Data' : 'OpenStreetMap',
  })),
].map((s) => ({
  ...s,
  status: 'unknown' as Status,
  statusBy: 'seed' as const,
  rules: { notes: TIPS[s.type] },
  checks: [],
  photos: [],
  addedBy: 'seed' as const,
  createdAt: '2026-12-01T00:00:00.000Z',
}));

function seedSpots(): Spot[] {
  return SEED;
}

let local: Local = { added: [], overlays: {}, routeDone: {}, onboarded: false };
let remoteSpots: Spot[] = [];
let loaded = false;
let spots: Spot[] = seedSpots();
const listeners = new Set<() => void>();

function rebuild() {
  const base = new Map<string, Spot>();
  for (const s of seedSpots()) base.set(s.id, s);
  for (const s of remoteSpots) base.set(s.id, { ...base.get(s.id), ...s });
  for (const s of local.added) base.set(s.id, s);
  spots = [...base.values()].map((s) => {
    const o = local.overlays[s.id];
    if (!o) return s;
    return {
      ...s,
      status: o.status ?? s.status,
      statusBy: o.status ? 'you' : s.statusBy,
      rules: { ...s.rules, ...(o.rules ?? {}) },
      checks: [...o.checks, ...s.checks].sort((a, b) => b.at.localeCompare(a.at)),
      photos: [...o.photos, ...s.photos].sort((a, b) => b.at.localeCompare(a.at)),
    };
  });
  listeners.forEach((l) => l());
}

async function persist() {
  await AsyncStorage.setItem(KEY, JSON.stringify(local));
}

export async function init() {
  if (loaded) return;
  loaded = true;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) local = { ...local, ...JSON.parse(raw) };
  } catch {}
  rebuild();
  if (remote.enabled) {
    remote
      .fetchSpots()
      .then((r) => {
        remoteSpots = r;
        rebuild();
      })
      .catch(() => {});
  }
}

export function useSpots(): Spot[] {
  const [, force] = useState(0);
  useEffect(() => {
    init();
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  return spots;
}

export function useLocal(): Local {
  const [, force] = useState(0);
  useEffect(() => {
    init();
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  return local;
}

export function getSpot(id: string): Spot | undefined {
  return spots.find((s) => s.id === id);
}

function overlay(id: string): Overlay {
  return (local.overlays[id] ??= { checks: [], photos: [] });
}

export async function addCheck(id: string, result: CheckResult) {
  const c: Check = { at: new Date().toISOString(), result, by: 'you' };
  overlay(id).checks.unshift(c);
  rebuild();
  await persist();
  remote.enabled && remote.addCheck(id, result).catch(() => {});
}

export async function addPhoto(id: string, uri: string) {
  overlay(id).photos.unshift({ uri, at: new Date().toISOString(), by: 'you' });
  overlay(id).checks.unshift({ at: new Date().toISOString(), result: 'there', by: 'you' });
  rebuild();
  await persist();
}

export async function setRules(id: string, status: Status, rules: Rules) {
  const o = overlay(id);
  o.status = status;
  o.rules = rules;
  rebuild();
  await persist();
  remote.enabled && remote.reportRules(id, status, rules).catch(() => {});
}

export async function addSpot(input: { name: string; type: SpotType; lat: number; lng: number; address?: string; status: Status; rules: Rules; photo?: string }): Promise<Spot> {
  const now = new Date().toISOString();
  const s: Spot = {
    id: `you-${Date.now()}`,
    name: input.name,
    type: input.type,
    lat: input.lat,
    lng: input.lng,
    address: input.address,
    status: input.status,
    statusBy: 'you',
    rules: input.rules,
    checks: [{ at: now, result: 'there', by: 'you' }],
    photos: input.photo ? [{ uri: input.photo, at: now, by: 'you' }] : [],
    addedBy: 'you',
    createdAt: now,
  };
  local.added.unshift(s);
  rebuild();
  await persist();
  remote.enabled && remote.addSpot(s).catch(() => {});
  return s;
}

export async function deleteMySpot(id: string) {
  local.added = local.added.filter((s) => s.id !== id);
  rebuild();
  await persist();
}

export async function markRouteDone(id: string, done: boolean) {
  if (done) local.routeDone[id] = new Date().toISOString();
  else delete local.routeDone[id];
  rebuild();
  await persist();
}

export async function clearRouteDone() {
  local.routeDone = {};
  rebuild();
  await persist();
}

export async function setOnboarded() {
  local.onboarded = true;
  rebuild();
  await persist();
}

/** When the board was last seen by anyone, from check-ins and photos. */
export function lastSeen(s: Spot): string | undefined {
  const dates = [...s.checks.map((c) => c.at), ...s.photos.map((p) => p.at)].sort().reverse();
  return dates[0];
}

export function myStats() {
  const checks = Object.values(local.overlays).reduce((a, o) => a + o.checks.length, 0);
  const photos = Object.values(local.overlays).reduce((a, o) => a + o.photos.length, 0) + local.added.reduce((a, s) => a + s.photos.length, 0);
  const rules = Object.values(local.overlays).filter((o) => o.status).length;
  return { added: local.added.length, checks, photos, rules, points: local.added.length * 10 + checks * 2 + photos * 3 + rules * 5 };
}
