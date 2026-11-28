export const LEDGER_KEY = "demandos-demo-ledger";

export type StoredBooking = {
  id: number;
  campaign_id: number;
  guest_label: string;
  party_size: number;
  amount_usd: number;
  attribution: string;
  created_at: string;
};

export type StoredCampaign = {
  id: number;
  opportunity_key: string;
  attraction_slug: string;
  attraction_name: string;
  category: string;
  place: string;
  period_key: string;
  period_label: string;
  period_start: string;
  period_end: string;
  season_note: string;
  score: number;
  classification: string;
  intent_gap: number;
  experience_gap: number;
  saturation: number;
  booking_rate: number;
  search_interest: number;
  crowd_level: number;
  weather_score: number;
  headline_reason: string;
  typical_booking_usd: number;
  typical_party: number;
  audience_segment: string;
  channel: string;
  headline: string;
  body: string;
  call_to_action: string;
  offer: string;
  budget_usd: number;
  spend_usd: number;
  status: string;
  generator: string;
  generator_note: string;
  rationale: string;
  created_at: string;
  launched_at: string | null;
};

export type Ledger = {
  campaigns: StoredCampaign[];
  bookings: StoredBooking[];
  next_campaign_id: number;
  next_booking_id: number;
};

export type KeyValueStore = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

export function emptyLedger(): Ledger {
  return { campaigns: [], bookings: [], next_campaign_id: 1, next_booking_id: 1 };
}

export function memoryStore(): KeyValueStore {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
    removeItem: (key) => {
      data.delete(key);
    },
  };
}

function browserStore(): KeyValueStore {
  if (typeof window === "undefined") {
    throw new Error("The demo ledger is only available in the browser.");
  }
  return window.localStorage;
}

export function resetDemoLedger(store: KeyValueStore = browserStore()): void {
  store.removeItem(LEDGER_KEY);
}

function isLedger(value: unknown): value is Ledger {
  if (!value || typeof value !== "object") return false;
  const ledger = value as Ledger;
  return Array.isArray(ledger.campaigns) && Array.isArray(ledger.bookings);
}

export function loadLedger(store: KeyValueStore): Ledger {
  const raw = store.getItem(LEDGER_KEY);
  if (!raw) return emptyLedger();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isLedger(parsed)) return emptyLedger();
    return {
      campaigns: parsed.campaigns,
      bookings: parsed.bookings,
      next_campaign_id: parsed.next_campaign_id || 1,
      next_booking_id: parsed.next_booking_id || 1,
    };
  } catch {
    return emptyLedger();
  }
}

export function saveLedger(store: KeyValueStore, ledger: Ledger): void {
  store.setItem(LEDGER_KEY, JSON.stringify(ledger));
}
