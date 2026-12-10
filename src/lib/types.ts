export type SpotType = 'library' | 'laundromat' | 'cafe' | 'community' | 'campus' | 'grocery' | 'street' | 'other';
export type Status = 'allowed' | 'ask' | 'no' | 'unknown';
export type CheckResult = 'there' | 'full' | 'gone';

export type Check = { at: string; result: CheckResult; by: 'you' | 'community' };
export type Photo = { uri: string; at: string; by: 'you' | 'community' };

export type Rules = { approval?: string; maxSize?: string; duration?: string; notes?: string };

export type Spot = {
  id: string;
  name: string;
  type: SpotType;
  lat: number;
  lng: number;
  address?: string;
  borough?: string;
  url?: string;
  /** Where a starting spot's location came from. */
  source?: string;
  status: Status;
  statusBy: 'seed' | 'you' | 'community';
  rules: Rules;
  checks: Check[];
  photos: Photo[];
  addedBy: 'seed' | 'you' | 'community';
  createdAt: string;
};

export const TYPE_META: Record<SpotType, { label: string; emoji: string }> = {
  library: { label: 'Library', emoji: '📚' },
  laundromat: { label: 'Laundromat', emoji: '🧺' },
  cafe: { label: 'Café', emoji: '☕' },
  community: { label: 'Community', emoji: '🏘️' },
  campus: { label: 'Campus', emoji: '🎓' },
  grocery: { label: 'Grocery', emoji: '🥕' },
  street: { label: 'Street board', emoji: '🪧' },
  other: { label: 'Other', emoji: '📌' },
};

export const STATUS_META: Record<Status, { label: string; short: string; color: string; help: string }> = {
  allowed: { label: 'Posting allowed', short: 'Allowed', color: '#2E9A5B', help: 'Anyone can post here.' },
  ask: { label: 'Ask first', short: 'Ask first', color: '#E39B1B', help: 'Posting is possible with permission from staff.' },
  no: { label: 'Not allowed', short: 'No posting', color: '#E2483D', help: 'Flyers get removed here.' },
  unknown: { label: 'Rules not confirmed', short: 'Unconfirmed', color: '#8A8276', help: 'Nobody has confirmed the rules yet.' },
};
