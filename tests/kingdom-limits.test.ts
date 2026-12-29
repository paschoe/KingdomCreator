import { describe, expect, it } from 'bun:test';
import { Cost } from '../src/dominion/cost';
import { SetId } from '../src/dominion/set-id';
import { SupplyCard } from '../src/dominion/supply-card';
import {
  countPromoCards,
  selectKingdomSetIds,
  selectPromoCardIds,
} from '../src/randomizer/kingdom-limits';

function card(id: string, setId: SetId) {
  return SupplyCard.from({
    id,
    shortId: id,
    setId,
    name: id,
    cost: new Cost(3, 0, 0),
    isAction: true,
  });
}

describe('kingdom set limits', () => {
  const setIds = [
    SetId.BASE_SET,
    SetId.INTRIGUE,
    SetId.SEASIDE,
    SetId.ALCHEMY,
    SetId.PROSPERITY,
    SetId.PROMOS,
  ];

  it('uses at most three non-promo sets by default and keeps promos separate', () => {
    const selected = selectKingdomSetIds(setIds, undefined, [], () => 0.5);
    expect(selected.filter((setId) => setId !== SetId.PROMOS)).toHaveLength(3);
    expect(selected).toContain(SetId.PROMOS);
    expect(selected.every((setId) => setIds.includes(setId))).toBeTrue();
  });

  it('keeps required sets and supports an unlimited setting', () => {
    const selected = selectKingdomSetIds(setIds, 2, [SetId.INTRIGUE], () => 0);
    expect(selected).toContain(SetId.INTRIGUE);
    expect(selected.filter((setId) => setId !== SetId.PROMOS)).toHaveLength(2);
    expect(selectKingdomSetIds(setIds, 0)).toEqual(setIds);
    expect(() => selectKingdomSetIds(setIds, 1, [SetId.BASE_SET, SetId.INTRIGUE])).toThrow('set limit');
  });
});

describe('kingdom promo card limits', () => {
  const cards = [
    card('baseset_cellar', SetId.BASE_SET),
    card('promos_envoy', SetId.PROMOS),
    card('promos_stash', SetId.PROMOS),
    card('promos_governor', SetId.PROMOS),
  ];

  it('allows at most one promo card by default', () => {
    const selected = selectPromoCardIds(cards, undefined);
    expect(selected?.size).toBe(1);
    expect(countPromoCards(cards.filter((item) => selected?.has(item.id)))).toBe(1);
  });

  it('supports zero, unlimited, and required promo cards', () => {
    expect(selectPromoCardIds(cards, 0)?.size).toBe(0);
    expect(selectPromoCardIds(cards, null)).toBeNull();
    const selected = selectPromoCardIds(cards, 1, ['promos_envoy']);
    expect([...selected!]).toEqual(['promos_envoy']);
    expect(() => selectPromoCardIds(cards, 1, ['promos_envoy', 'promos_stash'])).toThrow('promo card limit');
  });

  it('counts unique promo cards', () => {
    expect(countPromoCards([cards[1]!, cards[1]!, cards[2]!, cards[0]!])).toBe(2);
  });
});
