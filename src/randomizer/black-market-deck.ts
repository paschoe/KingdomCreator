import type { SupplyCard } from '@/dominion/supply-card';

export const BLACK_MARKET_REVEAL_COUNT = 3;

export class BlackMarketDeck {
  private deck: SupplyCard[];
  private revealed: SupplyCard[] = [];
  private bought: SupplyCard[] = [];

  constructor(cards: SupplyCard[]) {
    if (new Set(cards.map((card) => card.id)).size !== cards.length) {
      throw new Error('Black Market deck cards must be unique.');
    }
    this.deck = cards.concat();
  }

  get remainingCount(): number {
    return this.deck.length + this.revealed.length;
  }

  get revealedCards(): SupplyCard[] {
    return this.revealed.concat();
  }

  get boughtCards(): SupplyCard[] {
    return this.bought.concat();
  }

  revealTopCards(): SupplyCard[] {
    if (this.revealed.length) {
      throw new Error('Finish the current Black Market turn before revealing more cards.');
    }
    this.revealed = this.deck.slice(0, BLACK_MARKET_REVEAL_COUNT);
    this.deck = this.deck.slice(this.revealed.length);
    return this.revealedCards;
  }

  finishTurn(purchasedCardId: string | null, bottomOrderIds: string[]): void {
    if (!this.revealed.length) {
      throw new Error('Reveal Black Market cards before finishing the turn.');
    }
    const purchasedCard = purchasedCardId === null
      ? null
      : this.revealed.find((card) => card.id === purchasedCardId) ?? null;
    if (purchasedCardId !== null && !purchasedCard) {
      throw new Error('The purchased card must be one of the revealed cards.');
    }

    const remainingCards = this.revealed.filter((card) => card.id !== purchasedCardId);
    if (!hasSameCards(remainingCards, bottomOrderIds)) {
      throw new Error('The bottom order must contain every non-purchased revealed card exactly once.');
    }
    const orderedCards = bottomOrderIds.map((cardId) =>
      remainingCards.find((card) => card.id === cardId)!,
    );

    if (purchasedCard) {
      this.bought.push(purchasedCard);
    }
    this.deck.push(...orderedCards);
    this.revealed = [];
  }
}

function hasSameCards(cards: SupplyCard[], cardIds: string[]): boolean {
  return cards.length === cardIds.length
    && new Set(cardIds).size === cardIds.length
    && cards.every((card) => cardIds.includes(card.id));
}
