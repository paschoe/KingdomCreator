import { SetId } from '@/dominion/set-id';
import type { SupplyCard } from '@/dominion/supply-card';
import { selectWeightedRandomN } from '@/utils/rand';

export const DEFAULT_MAX_SETS_PER_KINGDOM = 3;
export const DEFAULT_MAX_PROMO_CARDS_PER_KINGDOM = 1;

export function isPromoSet(setId: SetId): boolean {
  return setId === SetId.PROMOS;
}

export function isPromoCard(card: { readonly setId: SetId }): boolean {
  return isPromoSet(card.setId);
}

export function countPromoCards(
  cards: readonly { readonly id: string; readonly setId: SetId }[],
): number {
  return new Set(cards.filter(isPromoCard).map((card) => card.id)).size;
}

function normalizeLimit(
  value: number | null | undefined,
  fallback: number,
): number | null {
  if (value === null) {
    return null;
  }
  const number = value === undefined ? fallback : value;
  return Number.isFinite(number) ? Math.max(0, Math.floor(number)) : fallback;
}

export function selectKingdomSetIds(
  setIds: SetId[],
  maxSets: number | null | undefined,
  requiredSetIds: SetId[] = [],
  random: () => number = Math.random,
): SetId[] {
  const availableSetIds = [...new Set([...setIds, ...requiredSetIds])];
  const limit = normalizeLimit(maxSets, DEFAULT_MAX_SETS_PER_KINGDOM);
  if (limit === null || limit === 0) {
    return availableSetIds;
  }

  const requiredNonPromoSetIds = [...new Set(requiredSetIds)]
    .filter((setId) => !isPromoSet(setId));
  if (requiredNonPromoSetIds.length > limit) {
    throw new Error(
      `The kingdom set limit of ${limit} cannot include ${requiredNonPromoSetIds.length} required sets.`,
    );
  }

  const optionalSetIds = availableSetIds.filter((setId) =>
    !isPromoSet(setId) && !requiredNonPromoSetIds.includes(setId));
  for (let index = optionalSetIds.length - 1; index > 0; index--) {
    const randomIndex = Math.floor(random() * (index + 1));
    const current = optionalSetIds[index]!;
    optionalSetIds[index] = optionalSetIds[randomIndex]!;
    optionalSetIds[randomIndex] = current;
  }

  const selectedSetIds = new Set([
    ...requiredNonPromoSetIds,
    ...optionalSetIds.slice(0, limit - requiredNonPromoSetIds.length),
    ...availableSetIds.filter(isPromoSet),
  ]);
  return availableSetIds.filter((setId) => selectedSetIds.has(setId));
}

export function selectPromoCardIds(
  cards: SupplyCard[],
  maxPromoCards: number | null | undefined,
  requiredCardIds: string[] = [],
  cardWeights: ReadonlyMap<string, number> = new Map(),
): Set<string> | null {
  const limit = normalizeLimit(maxPromoCards, DEFAULT_MAX_PROMO_CARDS_PER_KINGDOM);
  if (limit === null) {
    return null;
  }

  const uniqueCards = [...new Map(cards.map((card) => [card.id, card])).values()];
  const promoCards = uniqueCards.filter(isPromoCard);
  const requiredPromoCardIds = new Set(
    promoCards.filter((card) => requiredCardIds.includes(card.id)).map((card) => card.id),
  );
  if (requiredPromoCardIds.size > limit) {
    throw new Error(
      `The promo card limit of ${limit} cannot include ${requiredPromoCardIds.size} required promo cards.`,
    );
  }

  const optionalCards = promoCards.filter((card) => !requiredPromoCardIds.has(card.id));
  const selectedCards = selectWeightedRandomN(
    optionalCards,
    limit - requiredPromoCardIds.size,
    (card) => cardWeights.get(card.id) ?? 100,
  );
  return new Set([...requiredPromoCardIds, ...selectedCards.map((card) => card.id)]);
}
