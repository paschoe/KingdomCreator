import { describe, expect, it } from 'bun:test';
import { SupplyCard } from '../src/dominion/supply-card';
import { Cost } from '../src/dominion/cost';
import { SetId } from '../src/dominion/set-id';
import { selectWeightedRandom, selectWeightedRandomN } from '../src/utils/rand';
import { selectBlackMarketCards } from '../src/randomizer/black-market';
import {
  getLastPlayedCardOrders,
  getPlayedCardWeight,
  normalizePlayedKingdomHistory,
} from '../src/randomizer/played-card-weighting';

function card(id: string, cost: number, setId: SetId = SetId.BASE_SET) {
  return SupplyCard.from({
    id,
    shortId: id,
    setId,
    name: id,
    cost: new Cost(cost, 0, 0),
    isAction: true,
  });
}

const weightingSettings = {
  usePlayedCardWeighting: true,
  playedCardInitialWeight: 0,
  playedCardWeightIncrement: 5,
};

describe('played card weighting', () => {
  it('starts at zero and recovers by five percent per subsequent played game', () => {
    const history = normalizePlayedKingdomHistory({
      first: { timestamp: 1, order: 1 },
      second: { timestamp: 2, order: 2 },
    });
    const lastPlayed = getLastPlayedCardOrders(history, (hash) => hash === 'first' ? ['cellar'] : ['market']);

    expect(getPlayedCardWeight('cellar', lastPlayed, 2, weightingSettings)).toBe(5);
    expect(getPlayedCardWeight('market', lastPlayed, 2, weightingSettings)).toBe(0);
    expect(getPlayedCardWeight('cellar', lastPlayed, 21, weightingSettings)).toBe(100);
    expect(getPlayedCardWeight('cellar', lastPlayed, 100, weightingSettings)).toBe(100);
    expect(getPlayedCardWeight('unplayed', lastPlayed, 2, weightingSettings)).toBe(100);
  });

  it('uses only the most recent played kingdom for each card', () => {
    const lastPlayed = getLastPlayedCardOrders({
      first: { timestamp: 1, order: 1 },
      second: { timestamp: 2, order: 2 },
      third: { timestamp: 3, order: 3 },
    }, (hash) => hash === 'second' ? [] : ['cellar']);

    expect(lastPlayed.get('cellar')).toBe(3);
    expect(getPlayedCardWeight('cellar', lastPlayed, 3, weightingSettings)).toBe(0);
  });

  it('can be disabled and supports custom initial weights and increments', () => {
    const lastPlayed = new Map([['cellar', 2]]);
    expect(getPlayedCardWeight('cellar', lastPlayed, 2, {
      ...weightingSettings,
      usePlayedCardWeighting: false,
    })).toBe(100);
    expect(getPlayedCardWeight('cellar', lastPlayed, 4, {
      usePlayedCardWeighting: true,
      playedCardInitialWeight: 20,
      playedCardWeightIncrement: 10,
    })).toBe(40);
  });
});

describe('weighted random selection', () => {
  it('does not select zero-weight cards while positive-weight cards remain', () => {
    const cards = [card('played'), card('new')];
    const weights = new Map([['played', 0], ['new', 100]]);
    for (let index = 0; index < 20; index++) {
      expect(selectWeightedRandom(cards, (item) => weights.get(item.id) ?? 100)?.id).toBe('new');
    }
  });

  it('selects without replacement and falls back when every weight is zero', () => {
    const cards = [card('a'), card('b'), card('c')];
    const selected = selectWeightedRandomN(cards, 5, () => 0);
    expect(selected).toHaveLength(3);
    expect(new Set(selected.map((item) => item.id)).size).toBe(3);
  });
});

describe('black market', () => {
  const cards = [card('zero', 0), card('three', 3), card('five', 5), card('eight', 8)];
  const options = {
    cardCount: 20,
    onlySelectedSets: true,
    minCost: 0,
    maxCost: null,
  };

  it('uses the requested count, excludes kingdom cards and limits the available pool', () => {
    const selected = selectBlackMarketCards([...cards, cards[1]!], new Set(['zero']), options, new Map());
    expect(selected).toHaveLength(3);
    expect(selected.some((item) => item.id === 'zero')).toBeFalse();
    expect(new Set(selected.map((item) => item.id)).size).toBe(3);
  });

  it('applies minimum and maximum treasure costs', () => {
    const selected = selectBlackMarketCards(cards, new Set(), {
      ...options,
      minCost: 3,
      maxCost: 5,
    }, new Map());
    expect(selected.map((item) => item.id).sort()).toEqual(['five', 'three']);
  });

  it('supports disabling the black market and zero-weight recovery', () => {
    expect(selectBlackMarketCards(cards, new Set(), { ...options, cardCount: 0 }, new Map())).toEqual([]);
    const selected = selectBlackMarketCards(cards, new Set(), {
      ...options,
      cardCount: 1,
    }, new Map(cards.map((item) => [item.id, item.id === 'eight' ? 100 : 0])));
    expect(selected.map((item) => item.id)).toEqual(['eight']);
  });
});
