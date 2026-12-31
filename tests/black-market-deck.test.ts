import { describe, expect, it } from 'bun:test';
import { SupplyCard } from '../src/dominion/supply-card';
import { Cost } from '../src/dominion/cost';
import { SetId } from '../src/dominion/set-id';
import type { Supply } from '../src/randomizer/supply';

const { generateBlackMarketDeck } = await import('../src/randomizer/black-market');
const { BlackMarketDeck } = await import('../src/randomizer/black-market-deck');

function card(id: string, cost = 3) {
  return SupplyCard.from({
    id,
    shortId: id,
    setId: SetId.BASE_SET,
    name: id,
    cost: new Cost(cost, 0, 0),
    isAction: true,
  });
}

function supply(cards: SupplyCard[], baneCard: SupplyCard | null = null) {
  return {
    supplyCards: cards,
    baneCard,
    ferrymanCard: null,
    obeliskCard: null,
    mouseWay: null,
    riverboatCard: null,
    approachingArmyCard: null,
    traitsSupply: [],
  } as Supply;
}

function ids(cards: SupplyCard[]) {
  return cards.map((card) => card.id);
}

const options = {
  cardCount: 20,
  onlySelectedSets: true,
  minCost: 0,
  maxCost: null,
};

describe('black market deck generation', () => {
  it('does not create cards when Black Market is not in the kingdom', () => {
    const used = card('base_cellar');
    const unused = card('base_market');
    const deck = generateBlackMarketDeck(
      supply([used]),
      [used, unused],
      options,
      new Map(),
    );
    expect(deck).toEqual([]);
  });

  it('creates a deck from different unused kingdom cards when Black Market is present', () => {
    const blackMarket = card('promos_blackmarket');
    const used = card('base_cellar');
    const unusedA = card('base_market');
    const unusedB = card('base_village');
    const deck = generateBlackMarketDeck(
      supply([blackMarket, used]),
      [blackMarket, used, unusedA, unusedB],
      options,
      new Map(),
    );
    expect(ids(deck).sort()).toEqual([unusedA.id, unusedB.id].sort());
  });

  it('recognizes Black Market in a special supply role', () => {
    const blackMarket = card('promos_blackmarket');
    const unused = card('base_market');
    const deck = generateBlackMarketDeck(
      supply([card('base_cellar')], blackMarket),
      [blackMarket, unused],
      options,
      new Map(),
    );
    expect(ids(deck)).toEqual([unused.id]);
  });
});

describe('BlackMarketDeck', () => {
  const cards = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => card(id));

  it('reveals three cards, buys at most one, and returns the rest in the chosen order', () => {
    const deck = new BlackMarketDeck(cards);
    expect(deck.remainingCount).toBe(6);
    expect(ids(deck.revealTopCards())).toEqual(['a', 'b', 'c']);
    expect(deck.remainingCount).toBe(6);

    deck.finishTurn('b', ['c', 'a']);
    expect(ids(deck.boughtCards)).toEqual(['b']);
    expect(deck.revealedCards).toEqual([]);
    expect(deck.remainingCount).toBe(5);

    expect(ids(deck.revealTopCards())).toEqual(['d', 'e', 'f']);
    deck.finishTurn(null, ['f', 'd', 'e']);
    expect(ids(deck.revealTopCards())).toEqual(['c', 'a', 'f']);
    expect(ids(deck.boughtCards)).toEqual(['b']);
  });

  it('allows finishing without a purchase', () => {
    const deck = new BlackMarketDeck(cards.slice(0, 4));
    deck.revealTopCards();
    deck.finishTurn(null, ['b', 'c', 'a']);
    expect(deck.boughtCards).toEqual([]);
    expect(deck.remainingCount).toBe(4);
    expect(ids(deck.revealTopCards())).toEqual(['d', 'b', 'c']);
  });

  it('validates purchases, bottom order, and repeated reveals', () => {
    const invalidPurchase = new BlackMarketDeck(cards);
    invalidPurchase.revealTopCards();
    expect(() => invalidPurchase.finishTurn('missing', ['a', 'b', 'c'])).toThrow('purchased card');

    const invalidOrder = new BlackMarketDeck(cards);
    invalidOrder.revealTopCards();
    expect(() => invalidOrder.finishTurn(null, ['a'])).toThrow('bottom order');

    const repeatedReveal = new BlackMarketDeck(cards);
    repeatedReveal.revealTopCards();
    expect(() => repeatedReveal.revealTopCards()).toThrow('Finish the current');
  });

  it('handles an empty deck and rejects duplicate setup cards', () => {
    const empty = new BlackMarketDeck([]);
    expect(empty.revealTopCards()).toEqual([]);
    expect(empty.remainingCount).toBe(0);
    expect(() => empty.finishTurn(null, [])).toThrow('Reveal Black Market cards');
    expect(() => new BlackMarketDeck([cards[0]!, cards[0]!])).toThrow('must be unique');
  });
});
