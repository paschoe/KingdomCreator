<template>
  <div v-if="cards.length" class="black-market">
    <div class="black-market-header">
      {{ $t('Black market') }} ({{ cards.length }})
    </div>
    <GridLayout :items="cards" :number-of-columns="numberOfColumns" :is-vertical="true">
      <template v-slot:default="slotProps">
        <StaticCard :card-image-url="cardImageUrl(slotProps.item)" :is-vertical="true">
          <CardOverlay :card="slotProps.item" />
        </StaticCard>
      </template>
    </GridLayout>
  </div>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import type { SupplyCard } from '@/dominion/supply-card';
import { useRandomizerStore } from '@/pinia/randomizer-store';
import { useWindowStore } from '@/pinia/window-store';
import { usei18nStore } from '@/pinia/i18n-store';
import { getCardImageUrl } from '@/utils/resources';
import GridLayout from '@/components/GridLayout.vue';
import StaticCard from '@/components/StaticCard.vue';
import CardOverlay from '@/components/CardOverlay.vue';

export default defineComponent({
  name: 'BlackMarket',
  components: {
    GridLayout,
    StaticCard,
    CardOverlay,
  },
  setup() {
    const randomizerStore = useRandomizerStore();
    const windowStore = useWindowStore();
    const i18nStore = usei18nStore();
    const cards = computed(() => randomizerStore.kingdom.blackMarketCards ?? []);
    const numberOfColumns = computed(() => {
      if (windowStore.isEnlarged) return 2;
      return windowStore.width > 450 ? 5 : 4;
    });
    const cardImageUrl = (card: SupplyCard) => {
      return getCardImageUrl(card.id.replace('tohidesplitcard', ''), i18nStore.language);
    };

    return {
      cards,
      numberOfColumns,
      cardImageUrl,
    };
  },
});
</script>

<style scoped>
.black-market {
  margin-top: 10px;
}

.black-market-header {
  margin: 10px 0 4px;
  font-size: 20px;
  font-weight: bold;
  color: #333;
}
</style>
