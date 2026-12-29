<template>
  <div>
    <div class="sidebar-content-title">{{ $t('Kingdom limits') }}</div>
    <div class="option advanced-number-grid">
      <label>
        {{ $t('Maximum sets per kingdom') }}
        <input v-model.number="maxSetsPerKingdom" type="number" min="0" step="1"
          aria-label="Maximum sets per kingdom">
      </label>
      <label>
        {{ $t('Maximum promo cards per kingdom') }}
        <input v-model.number="maxPromoCardsPerKingdom" type="number" min="0" step="1"
          aria-label="Maximum promo cards per kingdom">
      </label>
    </div>
    <div class="option advanced-help">{{ $t('Kingdom limits help') }}</div>

    <div class="sidebar-content-title">{{ $t('Played card weighting') }}</div>
    <div class="option">
      <label class="checkbox" :title="$t('Played card weighting help')">
        <input id="usePlayedCardWeighting" type="checkbox" v-model="usePlayedCardWeighting">
        <span>{{ $t('Use played card weighting') }}</span>
      </label>
    </div>
    <div class="option advanced-number-grid" :class="{ disable: !usePlayedCardWeighting }">
      <label>
        {{ $t('Initial weight') }}
        <input v-model.number="playedCardInitialWeight" type="number" min="0" max="100" step="5"
          :disabled="!usePlayedCardWeighting" aria-label="Initial weight">
      </label>
      <label>
        {{ $t('Weight increase per game') }}
        <input v-model.number="playedCardWeightIncrement" type="number" min="0" max="100" step="1"
          :disabled="!usePlayedCardWeighting" aria-label="Weight increase per game">
      </label>
    </div>

    <div class="sidebar-content-title">{{ $t('Black market') }}</div>
    <div class="option advanced-single-number">
      <label>
        {{ $t('Black market card count') }}
        <input v-model.number="blackMarketCardCount" type="number" min="0" step="1"
          aria-label="Black market card count">
      </label>
    </div>
    <div class="option" :class="{ disable: blackMarketCardCount === 0 }">
      <label class="checkbox">
        <input type="checkbox" v-model="blackMarketOnlySelectedSets" :disabled="blackMarketCardCount === 0">
        <span>{{ $t('Black market selected sets only') }}</span>
      </label>
    </div>
    <div class="option advanced-number-grid" :class="{ disable: blackMarketCardCount === 0 }">
      <label>
        {{ $t('Minimum cost') }}
        <input v-model.number="blackMarketMinCost" type="number" min="0" step="1"
          :disabled="blackMarketCardCount === 0" aria-label="Minimum cost">
      </label>
      <label>
        {{ $t('Maximum cost') }}
        <input v-model="blackMarketMaxCost" type="number" min="0" step="1" placeholder="∞"
          :disabled="blackMarketCardCount === 0" aria-label="Maximum cost">
      </label>
    </div>
    <div class="option advanced-help">{{ $t('Black market settings help') }}</div>
  </div>
</template>

<script lang="ts">
import { defineComponent, computed } from 'vue';
import { useRandomizerStore } from '@/pinia/randomizer-store';
import type { RandomizerSettingsParams } from '@/settings/randomizer-settings';

export default defineComponent({
  name: 'RandomizerAdvancedSettings',
  setup() {
    const randomizerStore = useRandomizerStore();
    const settings = computed(() => randomizerStore.settings.randomizerSettings);
    const update = (params: RandomizerSettingsParams) => {
      randomizerStore.UPDATE_SETTINGS({ randomizerSettings: params });
    };

    const maxSetsPerKingdom = computed<number>({
      get: () => settings.value.maxSetsPerKingdom,
      set: (value) => update({ maxSetsPerKingdom: value }),
    });
    const maxPromoCardsPerKingdom = computed<number>({
      get: () => settings.value.maxPromoCardsPerKingdom,
      set: (value) => update({ maxPromoCardsPerKingdom: value }),
    });
    const usePlayedCardWeighting = computed<boolean>({
      get: () => settings.value.usePlayedCardWeighting,
      set: (value) => update({ usePlayedCardWeighting: value }),
    });
    const playedCardInitialWeight = computed<number>({
      get: () => settings.value.playedCardInitialWeight,
      set: (value) => update({ playedCardInitialWeight: value }),
    });
    const playedCardWeightIncrement = computed<number>({
      get: () => settings.value.playedCardWeightIncrement,
      set: (value) => update({ playedCardWeightIncrement: value }),
    });
    const blackMarketCardCount = computed<number>({
      get: () => settings.value.blackMarketCardCount,
      set: (value) => update({ blackMarketCardCount: value }),
    });
    const blackMarketOnlySelectedSets = computed<boolean>({
      get: () => settings.value.blackMarketOnlySelectedSets,
      set: (value) => update({ blackMarketOnlySelectedSets: value }),
    });
    const blackMarketMinCost = computed<number>({
      get: () => settings.value.blackMarketMinCost,
      set: (value) => update({ blackMarketMinCost: value }),
    });
    const blackMarketMaxCost = computed<string | number>({
      get: () => settings.value.blackMarketMaxCost ?? '',
      set: (value) => {
        const parsed = Number(value);
        update({
          blackMarketMaxCost: value === '' || !Number.isFinite(parsed)
            ? null
            : Math.max(0, Math.floor(parsed)),
        });
      },
    });

    return {
      maxSetsPerKingdom,
      maxPromoCardsPerKingdom,
      usePlayedCardWeighting,
      playedCardInitialWeight,
      playedCardWeightIncrement,
      blackMarketCardCount,
      blackMarketOnlySelectedSets,
      blackMarketMinCost,
      blackMarketMaxCost,
    };
  },
});
</script>

<style scoped>
.advanced-number-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.advanced-number-grid label,
.advanced-single-number label {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 14px;
}

.advanced-number-grid input,
.advanced-single-number input {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  padding: 4px;
}

.advanced-single-number {
  max-width: 50%;
}

.advanced-help {
  font-size: 12px;
  line-height: 1.35;
  color: #666;
}

.disable {
  opacity: 0.55;
}
</style>
