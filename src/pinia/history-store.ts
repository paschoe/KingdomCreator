import { defineStore } from 'pinia';
import { fetchHistoryFromGoogle, saveHistoryToGoogle } from '@/utils/google-sync';
import type { Kingdom } from '@/randomizer/kingdom';
import { deserializeKingdomFromHash, generateKingdomHash } from '@/randomizer/kingdom-hash';
import { DominionSets } from '@/dominion/dominion-sets';
import { getKingdomSupplyCardIds } from '@/utils/kingdom-cards';
import {
  getLastPlayedCardOrders,
  getPlayedCardWeight,
  mergePlayedKingdomHistories,
  normalizePlayedKingdomHistory,
} from '@/randomizer/played-card-weighting';
import type {
  PlayedCardWeightingSettings,
  PlayedKingdomHistory,
} from '@/randomizer/played-card-weighting';

export const useHistoryStore = defineStore('historyStore', {
  state: () => ({
    playedKingdoms: {} as PlayedKingdomHistory,
    isLoading: false,
    error: null as string | null,
  }),

  persist: {
    storage: localStorage,
    pick: ['playedKingdoms'],
  },

  actions: {
    async loadHistory() {
      const { useGoogleSyncStore } = await import('@/pinia/google-sync-store');
      const googleSyncStore = useGoogleSyncStore();
      if (!googleSyncStore.isSignedIn) return;
      this.isLoading = true;
      this.error = null;
      try {
        const token = await googleSyncStore.getValidToken();
        const remoteHistory = await fetchHistoryFromGoogle(token);
        this.playedKingdoms = mergePlayedKingdomHistories(this.playedKingdoms, remoteHistory);
      } catch (err) {
        googleSyncStore.isDriveAccessVerified = false;
        this.error = err instanceof Error ? err.message : 'Failed to load history';
        console.error(err);
      } finally {
        this.isLoading = false;
      }
    },

    async addKingdomToHistory(kingdom: Kingdom) {
      const hash = generateKingdomHash(kingdom);
      const previousEntry = this.playedKingdoms[hash];
      const rating = typeof previousEntry === 'object' && previousEntry !== null
        ? previousEntry.rating
        : undefined;
      const nextOrder = Object.values(this.playedKingdoms)
        .reduce<number>((maximum, entry) => {
          const order = typeof entry === 'object' && entry !== null ? entry.order ?? 0 : 0;
          return Math.max(maximum, order);
        }, 0) + 1;
      this.playedKingdoms = normalizePlayedKingdomHistory({
        ...this.playedKingdoms,
        [hash]: {
          timestamp: Date.now(),
          order: nextOrder,
          ...(rating !== undefined ? { rating } : {}),
        },
      });
      await this.syncHistoryToCloud();
    },

    isKingdomAlreadyPlayed(kingdom: Kingdom): boolean {
      const hash = generateKingdomHash(kingdom);
      return !!this.playedKingdoms[hash];
    },

    getCardWeights(settings: PlayedCardWeightingSettings): Record<string, number> {
      const normalizedHistory = normalizePlayedKingdomHistory(this.playedKingdoms);
      const lastPlayedOrders = getLastPlayedCardOrders(normalizedHistory, (hash) => {
        try {
          return getKingdomSupplyCardIds(deserializeKingdomFromHash(hash));
        } catch {
          return [];
        }
      });
      const latestPlayedOrder = Object.values(normalizedHistory)
        .reduce((maximum, entry) => Math.max(maximum, entry.order), 0);
      const weights: Record<string, number> = {};
      for (const set of DominionSets.getAllSets()) {
        for (const card of set.supplyCards) {
          weights[card.id] = getPlayedCardWeight(
            card.id,
            lastPlayedOrders,
            latestPlayedOrder,
            settings,
          );
        }
      }
      return weights;
    },

    clearLocalHistory() {
      this.playedKingdoms = {};
    },

    async deleteKingdomFromHistory(hash: string) {
      const remainingHistory = { ...this.playedKingdoms };
      delete remainingHistory[hash];
      this.playedKingdoms = normalizePlayedKingdomHistory(remainingHistory);
      await this.syncHistoryToCloud();
    },

    async clearAllHistory() {
      this.playedKingdoms = {};
      await this.syncHistoryToCloud();
    },

    async setKingdomRating(hash: string, rating: number) {
      const entry = this.playedKingdoms[hash];
      if (entry === undefined) return;
      const timestamp = typeof entry === 'number' ? entry : entry.timestamp;
      const order = typeof entry === 'number' ? undefined : entry.order;
      const normalizedRating = Math.min(5, Math.max(0, Math.round(rating)));
      this.playedKingdoms[hash] = {
        timestamp,
        order,
        ...(normalizedRating > 0 ? { rating: normalizedRating } : {}),
      };
      await this.syncHistoryToCloud();
    },

    async syncHistoryToCloud() {
      const { useGoogleSyncStore } = await import('@/pinia/google-sync-store');
      const googleSyncStore = useGoogleSyncStore();
      if (googleSyncStore.isSignedIn) {
        try {
          const token = await googleSyncStore.getValidToken();
          await saveHistoryToGoogle(token, this.playedKingdoms);
        } catch (err) {
          googleSyncStore.isDriveAccessVerified = false;
          console.error('Failed to sync added kingdom to Google Drive:', err);
          alert('Failed to sync added kingdom to Google Drive');
        }
      }
    },
  },
});
