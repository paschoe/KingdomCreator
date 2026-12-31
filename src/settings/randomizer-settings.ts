import { DominionSets } from '@/dominion/dominion-sets';
import type { SetId } from '@/dominion/set-id';
import {
  DEFAULT_MAX_SETS_PER_KINGDOM,
  DEFAULT_MAX_PROMO_CARDS_PER_KINGDOM,
} from '@/randomizer/kingdom-limits';

export interface RandomizerSettingsParams {
  requireActionProvider?: boolean;
  requireCardProvider?: boolean;
  requireBuyProvider?: boolean;
  allowAttacks?: boolean;
  requireReaction?: boolean;
  requireTrashing?: boolean;
  requireAttack?: boolean;
  distributeCost?: boolean;
  prioritizeSet?: SetId | null;
  isAlchemyRecommendationEnabled?: boolean;
  usePlayedCardWeighting?: boolean;
  playedCardInitialWeight?: number;
  playedCardWeightIncrement?: number;
  blackMarketCardCount?: number;
  blackMarketOnlySelectedSets?: boolean;
  blackMarketMinCost?: number;
  blackMarketMaxCost?: number | null;
  maxSetsPerKingdom?: number;
  maxPromoCardsPerKingdom?: number;
}

export interface RandomizerSettingsParamsBoolean {
  requireActionProvider?: boolean;
  requireCardProvider?: boolean;
  requireBuyProvider?: boolean;
  allowAttacks?: boolean;
  requireReaction?: boolean;
  requireTrashing?: boolean;
  requireAttack?: boolean;
  distributeCost?: boolean;
  isAlchemyRecommendationEnabled?: boolean;
  usePlayedCardWeighting?: boolean;
}

function finiteOr(value: unknown, fallback: number): number {
  const number = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function clamp(value: unknown, fallback: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, finiteOr(value, fallback)));
}

function nonNegativeInteger(value: unknown, fallback: number): number {
  return Math.max(0, Math.floor(finiteOr(value, fallback)));
}

function maxCostOrNull(value: unknown, minCost: number): number | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  return Math.max(minCost, nonNegativeInteger(value, minCost));
}

export class RandomizerSettings implements RandomizerSettingsParams {
  constructor(
      readonly requireActionProvider: boolean,
      readonly requireCardProvider: boolean,
      readonly requireBuyProvider: boolean,
      readonly allowAttacks: boolean,
      readonly requireReaction: boolean,
      readonly requireTrashing: boolean,
      readonly requireAttack: boolean,
      readonly distributeCost: boolean,
      readonly prioritizeSet: SetId | null,
      readonly isAlchemyRecommendationEnabled: boolean,
      readonly usePlayedCardWeighting: boolean,
      readonly playedCardInitialWeight: number,
      readonly playedCardWeightIncrement: number,
      readonly blackMarketCardCount: number,
      readonly blackMarketOnlySelectedSets: boolean,
      readonly blackMarketMinCost: number,
      readonly blackMarketMaxCost: number | null,
      readonly maxSetsPerKingdom: number,
      readonly maxPromoCardsPerKingdom: number) {
  }

  withParams(params: RandomizerSettingsParams) {
    const blackMarketMinCost = nonNegativeInteger(
      params.blackMarketMinCost !== undefined ? params.blackMarketMinCost : this.blackMarketMinCost,
      this.blackMarketMinCost,
    );
    const blackMarketMaxCost = maxCostOrNull(
      params.blackMarketMaxCost !== undefined ? params.blackMarketMaxCost : this.blackMarketMaxCost,
      blackMarketMinCost,
    );
    return new RandomizerSettings(
        params.requireActionProvider !== undefined ? params.requireActionProvider : this.requireActionProvider,
        params.requireCardProvider !== undefined ? params.requireCardProvider : this.requireCardProvider,
        params.requireBuyProvider !== undefined ? params.requireBuyProvider : this.requireBuyProvider,
        params.allowAttacks !== undefined ? params.allowAttacks : this.allowAttacks,
        params.requireReaction !== undefined ? params.requireReaction : this.requireReaction,
        params.requireTrashing !== undefined ? params.requireTrashing : this.requireTrashing,
        params.requireAttack !== undefined ? params.requireAttack : this.requireAttack,
        params.distributeCost !== undefined ? params.distributeCost : this.distributeCost,
        params.prioritizeSet !== undefined ? params.prioritizeSet : this.prioritizeSet,
        params.isAlchemyRecommendationEnabled !== undefined ? params.isAlchemyRecommendationEnabled : this.isAlchemyRecommendationEnabled,
        params.usePlayedCardWeighting !== undefined ? params.usePlayedCardWeighting : this.usePlayedCardWeighting,
        clamp(params.playedCardInitialWeight !== undefined ? params.playedCardInitialWeight : this.playedCardInitialWeight, this.playedCardInitialWeight, 0, 100),
        clamp(params.playedCardWeightIncrement !== undefined ? params.playedCardWeightIncrement : this.playedCardWeightIncrement, this.playedCardWeightIncrement, 0, 100),
        nonNegativeInteger(params.blackMarketCardCount !== undefined ? params.blackMarketCardCount : this.blackMarketCardCount, this.blackMarketCardCount),
        params.blackMarketOnlySelectedSets !== undefined ? params.blackMarketOnlySelectedSets : this.blackMarketOnlySelectedSets,
        blackMarketMinCost,
        blackMarketMaxCost,
        nonNegativeInteger(params.maxSetsPerKingdom !== undefined ? params.maxSetsPerKingdom : this.maxSetsPerKingdom, this.maxSetsPerKingdom),
        nonNegativeInteger(params.maxPromoCardsPerKingdom !== undefined ? params.maxPromoCardsPerKingdom : this.maxPromoCardsPerKingdom, this.maxPromoCardsPerKingdom));
  }

  static createFromObject(data: any) {
    const blackMarketMinCost = nonNegativeInteger(data.blackMarketMinCost, 0);
    return new RandomizerSettings(
        data.requireActionProvider != null ? !!data.requireActionProvider : true,
        data.requireCardProvider != null ? !!data.requireCardProvider : false,
        !!data.requireBuyProvider,
        data.allowAttacks != null ? !!data.allowAttacks : true,
        !!data.requireReaction,
        !!data.requireTrashing,
        !!data.requireAttack,
        !!data.distributeCost,
        DominionSets.convertToSetIdSafe(data.prioritizeSet),
        data.isAlchemyRecommendationEnabled != null ? !!data.isAlchemyRecommendationEnabled : true,
        data.usePlayedCardWeighting != null ? !!data.usePlayedCardWeighting : true,
        clamp(data.playedCardInitialWeight, 0, 0, 100),
        clamp(data.playedCardWeightIncrement, 5, 0, 100),
        nonNegativeInteger(data.blackMarketCardCount, 20),
        data.blackMarketOnlySelectedSets != null ? !!data.blackMarketOnlySelectedSets : true,
        blackMarketMinCost,
        maxCostOrNull(data.blackMarketMaxCost, blackMarketMinCost),
        nonNegativeInteger(data.maxSetsPerKingdom, DEFAULT_MAX_SETS_PER_KINGDOM),
        nonNegativeInteger(data.maxPromoCardsPerKingdom, DEFAULT_MAX_PROMO_CARDS_PER_KINGDOM));
  }
}
