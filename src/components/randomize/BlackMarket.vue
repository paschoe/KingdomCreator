<template>
  <div v-if="isBlackMarketInKingdom" class="black-market-helper">
    <div class="black-market-header">
      <strong>{{ $t('Black market helper') }}</strong>
      <span class="black-market-bonus">+$2</span>
    </div>
    <p class="black-market-rules">{{ $t('Black market rules') }}</p>
    <div class="black-market-status">
      <span>{{ $t('Black market cards left') }}: {{ remainingCount }}</span>
      <span>{{ $t('Black market completed turns') }}: {{ completedTurns }}</span>
    </div>
    <div class="black-market-actions">
      <button
        v-if="!revealedCards.length"
        type="button"
        class="standard-button standard-button--is-primary"
        :disabled="remainingCount === 0"
        @click="revealTopCards"
      >
        {{ $t('Black market reveal') }}
      </button>
      <button
        v-else
        type="button"
        class="standard-button standard-button--is-primary"
        @click="finishTurn"
      >
        {{ $t('Black market finish') }}
      </button>
      <button type="button" class="black-market-secondary" @click="resetHelper">
        {{ $t('Black market reset') }}
      </button>
    </div>

    <p v-if="remainingCount === 0 && !revealedCards.length" class="black-market-empty">
      {{ $t('Black market empty') }}
    </p>

    <div v-if="revealedCards.length" class="black-market-turn">
      <div class="black-market-revealed">
        <div
          v-for="card in revealedCards"
          :key="card.id"
          class="black-market-card"
          :class="{ 'black-market-card--selected': selectedCardId === card.id }"
        >
          <div class="black-market-card-image">
            <StaticCardWithSet :card="card" />
          </div>
          <div class="black-market-card-details">
            <small>{{ $t('Cost') }} {{ card.cost.treasure }}</small>
            <button type="button" @click="togglePurchase(card.id)">
              {{ selectedCardId === card.id ? $t('Black market undo') : $t('Black market buy') }}
            </button>
          </div>
        </div>
      </div>

      <div v-if="remainingCards.length" class="black-market-bottom-order">
        <strong>{{ $t('Black market bottom order') }}</strong>
        <ol>
          <li v-for="(card, index) in remainingCards" :key="card.id">
            <span>{{ $t(card.id) }}</span>
            <span class="black-market-order-actions">
              <button
                type="button"
                :disabled="index === 0"
                :aria-label="$t('Black market move up')"
                @click="moveRemaining(card.id, -1)"
              >
                ↑
              </button>
              <button
                type="button"
                :disabled="index === remainingCards.length - 1"
                :aria-label="$t('Black market move down')"
                @click="moveRemaining(card.id, 1)"
              >
                ↓
              </button>
            </span>
          </li>
        </ol>
      </div>
    </div>

    <div v-if="purchasedCards.length" class="black-market-purchased">
      <strong>{{ $t('Black market purchased') }}</strong>
      <span v-for="card in purchasedCards" :key="card.id" class="black-market-purchased-card">
        {{ $t(card.id) }}
      </span>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, computed, ref, watch } from 'vue';
import type { SupplyCard } from '@/dominion/supply-card';
import { useRandomizerStore } from '@/pinia/randomizer-store';
import { BlackMarketDeck } from '@/randomizer/black-market-deck';
import { hasBlackMarket } from '@/utils/kingdom-cards';
import StaticCardWithSet from '@/components/StaticCardWithSet.vue';

export default defineComponent({
  name: 'BlackMarket',
  components: { StaticCardWithSet },
  setup() {
    const randomizerStore = useRandomizerStore();
    const deck = ref<BlackMarketDeck>(new BlackMarketDeck([]));
    const revealedCards = ref<SupplyCard[]>([]);
    const purchasedCards = ref<SupplyCard[]>([]);
    const remainingCount = ref(0);
    const selectedCardId = ref<string | null>(null);
    const completedTurns = ref(0);

    const isBlackMarketInKingdom = computed(() => hasBlackMarket(randomizerStore.kingdom.supply));
    const initialCards = computed(() => randomizerStore.kingdom.blackMarketCards ?? []);
    const remainingCards = computed(() =>
      revealedCards.value.filter((card) => card.id !== selectedCardId.value),
    );

    const syncDeck = () => {
      revealedCards.value = deck.value.revealedCards;
      purchasedCards.value = deck.value.boughtCards;
      remainingCount.value = deck.value.remainingCount;
    };

    const resetHelper = () => {
      deck.value = new BlackMarketDeck(initialCards.value);
      selectedCardId.value = null;
      completedTurns.value = 0;
      syncDeck();
    };

    const revealTopCards = () => {
      deck.value.revealTopCards();
      selectedCardId.value = null;
      syncDeck();
    };

    const togglePurchase = (cardId: string) => {
      selectedCardId.value = selectedCardId.value === cardId ? null : cardId;
    };

    const finishTurn = () => {
      const bottomOrderIds = remainingCards.value.map((card) => card.id);
      deck.value.finishTurn(selectedCardId.value, bottomOrderIds);
      selectedCardId.value = null;
      completedTurns.value += 1;
      syncDeck();
    };

    const moveRemaining = (cardId: string, direction: number) => {
      const cards = remainingCards.value.concat();
      const index = cards.findIndex((card) => card.id === cardId);
      const newIndex = index + direction;
      if (index < 0 || newIndex < 0 || newIndex >= cards.length) return;
      [cards[index], cards[newIndex]] = [cards[newIndex]!, cards[index]!];
      const purchasedCard = revealedCards.value.find((card) => card.id === selectedCardId.value);
      revealedCards.value = purchasedCard ? [purchasedCard, ...cards] : cards;
    };

    watch(() => randomizerStore.kingdom, resetHelper, { immediate: true });

    return {
      isBlackMarketInKingdom,
      revealedCards,
      purchasedCards,
      remainingCards,
      remainingCount,
      selectedCardId,
      completedTurns,
      revealTopCards,
      finishTurn,
      togglePurchase,
      moveRemaining,
      resetHelper,
    };
  },
});
</script>

<style scoped>
.black-market-helper {
  margin-top: 12px;
  padding: 12px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  background: #f8fafc;
}

.black-market-header,
.black-market-status,
.black-market-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.black-market-header {
  justify-content: space-between;
  font-size: 20px;
  color: #333;
}

.black-market-bonus {
  color: #02779e;
  font-size: 24px;
}

.black-market-rules {
  margin: 6px 0 10px;
  font-size: 14px;
  line-height: 1.4;
  color: #555;
}

.black-market-status {
  font-size: 13px;
  color: #666;
}

.black-market-actions {
  margin: 10px 0;
}

.black-market-actions button,
.black-market-card button,
.black-market-order-actions button {
  cursor: pointer;
}

.black-market-actions button:disabled,
.black-market-order-actions button:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

.black-market-secondary,
.black-market-card button,
.black-market-order-actions button {
  border: 1px solid #94a3b8;
  border-radius: 4px;
  background: #fff;
  color: #333;
  padding: 5px 9px;
}

.black-market-empty {
  color: #666;
  font-style: italic;
}

.black-market-revealed {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 12px;
}

.black-market-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  max-width: 260px;
  justify-self: center;
  padding: 8px;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  background: #fff;
}

.black-market-card--selected {
  border-color: #02779e;
  background: #e6f4f9;
}

.black-market-card-image {
  position: relative;
  width: 100%;
  height: 0;
  padding-bottom: 159.8%;
}

.black-market-card-details {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
}

.black-market-card-details small {
  color: #666;
}

.black-market-bottom-order {
  margin-top: 12px;
}

.black-market-bottom-order ol {
  margin: 6px 0 0;
  padding: 0;
  list-style: none;
}

.black-market-bottom-order li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 4px 0;
  border-bottom: 1px solid #e2e8f0;
}

.black-market-order-actions {
  display: flex;
  gap: 4px;
}

.black-market-order-actions button {
  min-width: 32px;
  padding: 3px 6px;
}

.black-market-purchased {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 12px;
  font-size: 14px;
}

.black-market-purchased-card {
  padding: 3px 7px;
  border-radius: 4px;
  background: #dcfce7;
  color: #166534;
}
</style>
