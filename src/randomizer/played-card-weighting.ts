export interface PlayedKingdomEntry {
  timestamp: number;
  rating?: number;
  order?: number;
}

export interface NormalizedPlayedKingdomEntry extends PlayedKingdomEntry {
  order: number;
}

export type PlayedKingdomHistory = Record<string, number | PlayedKingdomEntry>;
export type NormalizedPlayedKingdomHistory = Record<string, NormalizedPlayedKingdomEntry>;

export interface PlayedCardWeightingSettings {
  usePlayedCardWeighting: boolean;
  playedCardInitialWeight: number;
  playedCardWeightIncrement: number;
}

export function normalizePlayedKingdomHistory(
  history: PlayedKingdomHistory,
): NormalizedPlayedKingdomHistory {
  const entries = Object.entries(history)
    .map(([hash, value]) => {
      const entry = typeof value === 'number' ? { timestamp: value } : value;
      if (!entry || !Number.isFinite(entry.timestamp)) {
        return null;
      }
      return { hash, entry };
    })
    .filter((value): value is { hash: string; entry: PlayedKingdomEntry } => value !== null)
    .sort((a, b) => {
      const orderDifference = (a.entry.order ?? 0) - (b.entry.order ?? 0);
      if (a.entry.order !== undefined && b.entry.order !== undefined && orderDifference) {
        return orderDifference;
      }
      return a.entry.timestamp - b.entry.timestamp || orderDifference;
    });

  const normalized: NormalizedPlayedKingdomHistory = {};
  entries.forEach(({ hash, entry }, index) => {
    normalized[hash] = {
      timestamp: entry.timestamp,
      order: index + 1,
      ...(typeof entry.rating === 'number' ? { rating: entry.rating } : {}),
    };
  });
  return normalized;
}

export function mergePlayedKingdomHistories(
  localHistory: PlayedKingdomHistory,
  remoteHistory: PlayedKingdomHistory,
): NormalizedPlayedKingdomHistory {
  return normalizePlayedKingdomHistory({ ...remoteHistory, ...localHistory });
}

export function getLastPlayedCardOrders(
  history: PlayedKingdomHistory,
  getCardIds: (hash: string) => string[],
): Map<string, number> {
  const normalized = normalizePlayedKingdomHistory(history);
  const lastPlayedOrders = new Map<string, number>();
  const entries = Object.entries(normalized).sort((a, b) => a[1].order - b[1].order);
  for (const [hash, entry] of entries) {
    for (const cardId of new Set(getCardIds(hash))) {
      lastPlayedOrders.set(cardId, entry.order);
    }
  }
  return lastPlayedOrders;
}

export function getPlayedCardWeight(
  cardId: string,
  lastPlayedOrders: ReadonlyMap<string, number>,
  latestPlayedOrder: number,
  settings: PlayedCardWeightingSettings,
): number {
  if (!settings.usePlayedCardWeighting) {
    return 100;
  }
  const lastPlayedOrder = lastPlayedOrders.get(cardId);
  if (lastPlayedOrder === undefined) {
    return 100;
  }
  const subsequentGames = Math.max(0, latestPlayedOrder - lastPlayedOrder);
  const weight = settings.playedCardInitialWeight
    + subsequentGames * settings.playedCardWeightIncrement;
  return Math.min(100, Math.max(0, weight));
}
