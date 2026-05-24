import { SEED_DATA } from "../constants";
import { AppState } from "../types";

const STORAGE_KEY = "nexus.app.state.v1";

export const storageService = {
  load(): AppState {
    if (typeof window === "undefined") {
      return SEED_DATA;
    }

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return SEED_DATA;
      }
      const parsed = JSON.parse(raw) as AppState;
      return parsed;
    } catch (error) {
      console.error("Failed to load app state", error);
      return SEED_DATA;
    }
  },
  save(state: AppState): void {
    if (typeof window === "undefined") {
      return;
    }

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.error("Failed to save app state", error);
    }
  },
  clear(): void {
    if (typeof window === "undefined") {
      return;
    }
    window.localStorage.removeItem(STORAGE_KEY);
  }
};
