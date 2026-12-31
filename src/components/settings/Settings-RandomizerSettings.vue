<template>
  <div id="randomizer-settings" class="RandomizerSettings">
    <div class="SettingTitle">{{ $t('Randomizer settings') }}</div>
    <div class="sets-description">{{ $t('settings_subtitle_randomizer') }}</div>

    <div class="settings-section">
      <div class="settings-section-title">{{ $t('Options') }}</div>
      <div class="option" :class="{ disable: !allowAttacks }">
        <label class="checkbox" :title="$t('requireAttack')">
          <input id="requireAttack" type="checkbox" v-model="requireAttack" :disabled="!allowAttacks">
          <span>{{ $t('Require Attack') }}</span>
        </label>
      </div>
    </div>

    <div class="settings-section">
      <div class="settings-section-title">{{ $t('Played card weighting') }}</div>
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
    </div>

    <div class="settings-section">
      <div class="settings-section-title">{{ $t('Black market') }}</div>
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
  </div>
</template>

<script lang="ts">
import { computed, defineComponent } from 'vue';
import { useRandomizerStore } from '@/pinia/randomizer-store';
import type { RandomizerSettingsParams } from '@/settings/randomizer-settings';

export default defineComponent({
  name: 'RandomizerSettings',
  setup() {
    const randomizerStore = useRandomizerStore();
    const settings = computed(() => randomizerStore.settings.randomizerSettings);
    const update = (params: RandomizerSettingsParams) => {
      randomizerStore.UPDATE_SETTINGS({ randomizerSettings: params });
    };

    const allowAttacks = computed(() => settings.value.allowAttacks);
    const requireAttack = computed<boolean>({
      get: () => settings.value.requireAttack,
      set: (value) => update({ requireAttack: value }),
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
      allowAttacks,
      requireAttack,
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
.RandomizerSettings {
  box-sizing: border-box;
  flex: 1 1 420px;
  min-width: 320px;
  margin: 12px;
  padding: 16px;
  background: #f7f7f7;
  border: 1px solid #ddd;
  border-radius: 6px;
}

.settings-section + .settings-section {
  margin-top: 20px;
}

.settings-section-title {
  margin-bottom: 8px;
  font-weight: 600;
}

.settings-section .option {
  margin: 8px 0;
}

.settings-section label.checkbox {
  display: flex;
  align-items: center;
  gap: 6px;
}

.advanced-number-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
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

@media (max-width: 900px) {
  .RandomizerSettings {
    flex-basis: 100%;
    min-width: 0;
    margin: 12px 0;
  }

  .advanced-single-number {
    max-width: 100%;
  }
}
</style>
