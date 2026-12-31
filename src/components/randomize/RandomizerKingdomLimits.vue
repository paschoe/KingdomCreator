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
    <RouterLink class="advanced-settings-link" to="/settings">
      {{ $t('Randomizer settings') }}
    </RouterLink>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent } from 'vue';
import { RouterLink } from 'vue-router';
import { useRandomizerStore } from '@/pinia/randomizer-store';
import type { RandomizerSettingsParams } from '@/settings/randomizer-settings';

export default defineComponent({
  name: 'RandomizerKingdomLimits',
  components: { RouterLink },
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

    return {
      maxSetsPerKingdom,
      maxPromoCardsPerKingdom,
    };
  },
});
</script>

<style scoped>
.advanced-number-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.advanced-number-grid label {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 14px;
}

.advanced-number-grid input {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  padding: 4px;
}

.advanced-help {
  font-size: 12px;
  line-height: 1.35;
  color: #666;
}

.advanced-settings-link {
  display: inline-block;
  margin-top: 8px;
  font-size: 12px;
}
</style>
