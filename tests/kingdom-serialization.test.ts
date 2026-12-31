import { describe, expect, it } from 'bun:test';
import { Cost } from '../src/dominion/cost';
import { SetId } from '../src/dominion/set-id';

const definitions = Array.from({ length: 13 }, (_, index) => {
  const shortId = `card${String(index + 1).padStart(2, '0')}`;
  return {
    id: `${SetId.BASE_SET}_${shortId}`,
    shortId,
    setId: SetId.BASE_SET,
    name: shortId,
    orderstring: shortId,
    cost: new Cost(index % 9, 0, 0),
    isAction: true,
  };
});

(globalThis as any).window = {
  DominionSets: {
    [SetId.BASE_SET]: {
      id: SetId.BASE_SET,
      name: 'Base set',
      cards: definitions,
    },
  },
};

function createStorage() {
  const values = new Map<string, string>();
  return {
    get length() { return values.size; },
    clear: () => values.clear(),
    getItem: (key: string) => values.get(key) ?? null,
    key: (index: number) => [...values.keys()][index] ?? null,
    removeItem: (key: string) => values.delete(key),
    setItem: (key: string, value: string) => values.set(key, String(value)),
  };
}

const localStorageMock = createStorage();
const sessionStorageMock = createStorage();
Object.defineProperties(globalThis, {
  localStorage: { value: localStorageMock, configurable: true },
  sessionStorage: { value: sessionStorageMock, configurable: true },
  location: { value: { hostname: 'localhost' }, configurable: true },
  navigator: { value: { userAgent: '', platform: '', maxTouchPoints: 0 }, configurable: true },
  document: { value: {
    createElement: () => ({}),
    querySelector: () => ({ setAttribute: () => {} }),
  }, configurable: true },
});
Object.assign((globalThis as any).window, {
  localStorage: localStorageMock,
  sessionStorage: sessionStorageMock,
});

const { DominionSets } = await import('../src/dominion/dominion-sets');
const { Kingdom, Metadata } = await import('../src/randomizer/kingdom');
const { Supply, Replacements } = await import('../src/randomizer/supply');
const { serializeKingdom, deserializeKingdom } = await import('../src/randomizer/serializer');
const {
  decodeKingdomHash,
  deserializeKingdomFromHash,
  generateKingdomHash,
} = await import('../src/randomizer/kingdom-hash');
const { RandomizerSettings } = await import('../src/settings/randomizer-settings');

const cards = definitions.map((definition) => DominionSets.getSupplyCardById(definition.id));

function kingdom(withBlackMarket: boolean) {
  const supply = new Supply(
    cards.slice(0, 10),
    null,
    null,
    null,
    null,
    null,
    null,
    [],
    Replacements.empty(),
  );
  return new Kingdom(
    1,
    supply,
    [],
    [],
    [],
    [],
    [],
    null,
    null,
    [],
    new Metadata(false, false),
    withBlackMarket ? cards.slice(10, 12) : [],
  );
}

describe('randomizer settings', () => {
  it('provides the requested defaults', () => {
    const settings = RandomizerSettings.createFromObject({});
    expect(settings.usePlayedCardWeighting).toBeTrue();
    expect(settings.playedCardInitialWeight).toBe(0);
    expect(settings.playedCardWeightIncrement).toBe(5);
    expect(settings.blackMarketCardCount).toBe(20);
    expect(settings.blackMarketOnlySelectedSets).toBeTrue();
    expect(settings.blackMarketMinCost).toBe(0);
    expect(settings.blackMarketMaxCost).toBeNull();
    expect(settings.maxSetsPerKingdom).toBe(3);
    expect(settings.maxPromoCardsPerKingdom).toBe(1);
  });

  it('updates settings and keeps the cost range valid', () => {
    const settings = RandomizerSettings.createFromObject({}).withParams({
      playedCardInitialWeight: 10,
      playedCardWeightIncrement: 10,
      blackMarketCardCount: 12,
      blackMarketOnlySelectedSets: false,
      blackMarketMinCost: 3,
      blackMarketMaxCost: 6,
      maxSetsPerKingdom: 4,
      maxPromoCardsPerKingdom: 2,
    });
    expect(settings.playedCardInitialWeight).toBe(10);
    expect(settings.playedCardWeightIncrement).toBe(10);
    expect(settings.blackMarketCardCount).toBe(12);
    expect(settings.blackMarketOnlySelectedSets).toBeFalse();
    expect(settings.blackMarketMinCost).toBe(3);
    expect(settings.blackMarketMaxCost).toBe(6);
    expect(settings.maxSetsPerKingdom).toBe(4);
    expect(settings.maxPromoCardsPerKingdom).toBe(2);
    expect(settings.withParams({ blackMarketMinCost: 8 }).blackMarketMaxCost).toBe(8);
    expect(settings.withParams({ blackMarketMaxCost: null }).blackMarketMaxCost).toBeNull();
  });
});

describe('history store integration', () => {
  it('persists played kingdoms and ratings and derives weights from play order', async () => {
    const { createPinia, setActivePinia } = await import('pinia');
    const { default: persistedState } = await import('pinia-plugin-persistedstate');
    const { createApp, nextTick } = await import('vue');
    const pinia = createPinia().use(persistedState);
    createApp({}).use(pinia);
    setActivePinia(pinia);
    const { useHistoryStore } = await import('../src/pinia/history-store');
    const historyStore = useHistoryStore();
    const settings = RandomizerSettings.createFromObject({});
    const firstKingdom = kingdom(true);
    const firstHash = generateKingdomHash(firstKingdom);

    await historyStore.addKingdomToHistory(firstKingdom);
    let weights = historyStore.getCardWeights(settings);
    expect(weights[cards[0]!.id]).toBe(0);
    expect(weights[cards[10]!.id]).toBe(0);
    expect(weights[cards[12]!.id]).toBe(100);

    const secondSupply = new Supply(
      cards.slice(1, 11),
      null,
      null,
      null,
      null,
      null,
      null,
      [],
      Replacements.empty(),
    );
    const secondKingdom = new Kingdom(
      2,
      secondSupply,
      [],
      [],
      [],
      [],
      [],
      null,
      null,
      [],
      new Metadata(false, false),
      cards.slice(11, 13),
    );
    await historyStore.addKingdomToHistory(secondKingdom);
    weights = historyStore.getCardWeights(settings);
    expect(weights[cards[0]!.id]).toBe(5);
    expect(weights[cards[1]!.id]).toBe(0);
    expect(weights[cards[12]!.id]).toBe(0);

    await historyStore.setKingdomRating(firstHash, 4);
    expect((historyStore.playedKingdoms[firstHash] as any).rating).toBe(4);
    await nextTick();
    const persisted = localStorageMock.getItem('historyStore');
    expect(persisted).toContain(firstHash);
    expect(persisted).toContain('"rating":4');

    await historyStore.setKingdomRating(firstHash, 0);
    expect((historyStore.playedKingdoms[firstHash] as any).rating).toBeUndefined();
  });
});

describe('black market serialization', () => {
  it('round-trips through shared kingdom queries', () => {
    const serialized = serializeKingdom(kingdom(true));
    const restored = deserializeKingdom(serialized, [SetId.BASE_SET])!;
    expect(serialized.blackMarket).toBe('card11,card12');
    expect(restored.blackMarketCards.map((card) => card.id)).toEqual(cards.slice(10, 12).map((card) => card.id));
  });

  it('round-trips through history hashes', () => {
    const hash = generateKingdomHash(kingdom(true));
    const restored = deserializeKingdomFromHash(hash);
    expect(decodeKingdomHash(hash)).toContain('blackMarket:');
    expect(restored.blackMarketCards.map((card) => card.id)).toEqual(cards.slice(10, 12).map((card) => card.id));
  });

  it('keeps the legacy hash shape when no black market is present', () => {
    const hash = generateKingdomHash(kingdom(false));
    const restored = deserializeKingdomFromHash(hash);
    expect(decodeKingdomHash(hash)).not.toContain('blackMarket:');
    expect(restored.blackMarketCards).toEqual([]);
  });
});
