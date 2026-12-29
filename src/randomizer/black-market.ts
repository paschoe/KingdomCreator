import type { CardType } from '@/dominion/card-type';
import type { SupplyCard } from '@/dominion/supply-card';
import type { Supply } from './supply';
import { selectWeightedRandomN } from '@/utils/rand';
import { getSupplyCardIds, hasBlackMarket } from '@/utils/kingdom-cards';

export interface BlackMarketOptions {
  cardCount: number;
  onlySelectedSets: boolean;
  minCost: number;
  maxCost: number | null;
}

export const DEFAULT_BLACK_MARKET_OPTIONS: BlackMarketOptions = {
  cardCount: 20,
  onlySelectedSets: true,
  minCost: 0,
  maxCost: null,
};

export function generateBlackMarketDeck(
  supply: Supply,
  candidates: SupplyCard[],
  options: BlackMarketOptions,
  cardWeights: ReadonlyMap<string, number>,
  excludedTypes: CardType[] = [],
  additionalExcludedCardIds: string[] = [],
): SupplyCard[] {
  if (!hasBlackMarket(supply)) {
    return [];
  }
  const excludedCardIds = new Set([
    ...getSupplyCardIds(supply),
    ...additionalExcludedCardIds,
  ]);
  return selectBlackMarketCards(
    candidates,
    excludedCardIds,
    options,
    cardWeights,
    excludedTypes,
  );
}

export function selectBlackMarketCards(
  candidates: SupplyCard[],
  excludedCardIds: ReadonlySet<string>,
  options: BlackMarketOptions,
  cardWeights: ReadonlyMap<string, number>,
  excludedTypes: CardType[] = [],
): SupplyCard[] {
  const cardCount = Math.max(0, Math.floor(options.cardCount));
  if (!cardCount) {
    return [];
  }

  const minCost = Math.max(0, options.minCost);
  const maxCost = options.maxCost === null ? null : Math.max(minCost, options.maxCost);
  const uniqueCandidates = [...new Map(candidates.map((card) => [card.id, card])).values()];
  const availableCards = uniqueCandidates.filter((card) => {
    if (excludedCardIds.has(card.id)) {
      return false;
    }
    if (excludedTypes.some((type) => card.isOfType(type))) {
      return false;
    }
    return card.cost.treasure >= minCost
      && (maxCost === null || card.cost.treasure <= maxCost);
  });

  return selectWeightedRandomN(
    availableCards,
    cardCount,
    (card) => cardWeights.get(card.id) ?? 100,
  );
}
