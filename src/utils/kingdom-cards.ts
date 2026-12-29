import type { Kingdom } from '@/randomizer/kingdom';
import type { Supply } from '@/randomizer/supply';

export function getSupplyCardIds(supply: Supply): string[] {
  const cards = [
    ...supply.supplyCards,
    supply.baneCard,
    supply.ferrymanCard,
    supply.obeliskCard,
    supply.mouseWay,
    supply.riverboatCard,
    supply.approachingArmyCard,
    ...supply.traitsSupply,
  ];
  return cards.filter((card) => card !== null).map((card) => card!.id);
}

export const BLACK_MARKET_SHORT_ID = 'blackmarket';

export function isBlackMarketCardId(cardId: string): boolean {
  return cardId === BLACK_MARKET_SHORT_ID
    || cardId.endsWith(`_${BLACK_MARKET_SHORT_ID}`);
}

export function hasBlackMarket(supply: Supply): boolean {
  return getSupplyCardIds(supply).some(isBlackMarketCardId);
}

export function getKingdomSupplyCardIds(kingdom: Kingdom): string[] {
  return [
    ...getSupplyCardIds(kingdom.supply),
    ...(kingdom.blackMarketCards ?? []).map((card) => card.id),
  ];
}
