import type { CampaignState } from "../types/campaign";
import { clampGameTime, createInitialState, MAX_DEVIATIONS, SCHEMA_VERSION } from "./timeLoop";

const DB_NAME = "dnd-order-time-loop-db";
const DB_VERSION = 1;
const STORE_NAME = "campaign";
const STATE_KEY = "active_state";
const FALLBACK_LS_KEY = "dnd-order-time-loop:state:v1";
const FOUNDRY_MODULE_ID = "dnd-order-time-loop";
const FOUNDRY_SETTING_KEY = "campaignState";

interface FoundrySettingsBridge {
  game?: {
    user?: { isGM?: boolean };
    settings?: {
      get: (moduleId: string, key: string) => unknown;
      set: (moduleId: string, key: string, value: unknown) => Promise<unknown>;
    };
  };
}

function getFoundryGame() {
  return (globalThis as unknown as FoundrySettingsBridge).game;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is unavailable"));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Failed to open IndexedDB"));
  });
}

function normalizeCampaignState(raw: unknown): CampaignState {
  const base = createInitialState();
  if (!raw || typeof raw !== "object") return base;
  const data = raw as Partial<CampaignState>;

  const maxDeviations =
    typeof data.maxDeviations === "number" && data.maxDeviations >= 1
      ? Math.floor(data.maxDeviations)
      : MAX_DEVIATIONS;

  const deviations =
    typeof data.deviations === "number"
      ? Math.min(maxDeviations, Math.max(0, Math.floor(data.deviations)))
      : 0;

  return {
    version: SCHEMA_VERSION,
    campaignName:
      typeof data.campaignName === "string" && data.campaignName.trim()
        ? data.campaignName.trim()
        : base.campaignName,
    dayNumber:
      typeof data.dayNumber === "number" && data.dayNumber >= 1
        ? Math.floor(data.dayNumber)
        : base.dayNumber,
    cycleNumber:
      typeof data.cycleNumber === "number" && data.cycleNumber >= 1
        ? Math.floor(data.cycleNumber)
        : base.cycleNumber,
    dayStartTime: data.dayStartTime
      ? clampGameTime(data.dayStartTime.hours, data.dayStartTime.minutes)
      : base.dayStartTime,
    currentTime: data.currentTime
      ? clampGameTime(data.currentTime.hours, data.currentTime.minutes)
      : base.currentTime,
    deviations,
    maxDeviations,
    currentLogs: Array.isArray(data.currentLogs) ? data.currentLogs : [],
    currentNotes: Array.isArray(data.currentNotes) ? data.currentNotes : [],
    history: Array.isArray(data.history) ? data.history : []
  };
}

export async function loadCampaignState(): Promise<CampaignState> {
  try {
    const foundryGame = getFoundryGame();
    const rawSetting = foundryGame?.settings?.get(FOUNDRY_MODULE_ID, FOUNDRY_SETTING_KEY);
    if (typeof rawSetting === "string" && rawSetting.trim()) {
      return normalizeCampaignState(JSON.parse(rawSetting));
    }
  } catch {
    // Fallback to IndexedDB below
  }

  try {
    const db = await openDatabase();
    const loaded = await new Promise<unknown>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(STATE_KEY);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (loaded) return normalizeCampaignState(loaded);
  } catch {
    // Fallback to localStorage below
  }

  try {
    const raw = localStorage.getItem(FALLBACK_LS_KEY);
    if (raw) {
      return normalizeCampaignState(JSON.parse(raw));
    }
  } catch {
    // Ignore storage read errors
  }

  return createInitialState();
}

export async function saveCampaignState(state: CampaignState): Promise<"indexeddb" | "localstorage"> {
  const normalized = normalizeCampaignState(state);

  try {
    const foundryGame = getFoundryGame();
    if (foundryGame?.user?.isGM && foundryGame.settings) {
      await foundryGame.settings.set(
        FOUNDRY_MODULE_ID,
        FOUNDRY_SETTING_KEY,
        JSON.stringify(normalized)
      );
    }
  } catch {
    // Continue saving locally to IndexedDB
  }

  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.put(normalized, STATE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    try {
      localStorage.setItem(FALLBACK_LS_KEY, JSON.stringify(normalized));
    } catch {
      // Optional mirror
    }
    return "indexeddb";
  } catch {
    localStorage.setItem(FALLBACK_LS_KEY, JSON.stringify(normalized));
    return "localstorage";
  }
}

export function exportCampaignJson(state: CampaignState): string {
  return JSON.stringify(state, null, 2);
}

export function parseCampaignImport(rawText: string): CampaignState {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error("Файл не является корректным JSON.");
  }

  if (!parsed || typeof parsed !== "object") {
    throw new Error("Некорректная структура файла сохранения.");
  }

  const candidate = parsed as Record<string, unknown>;
  if (
    typeof candidate.cycleNumber !== "number" ||
    typeof candidate.currentTime !== "object" ||
    !Array.isArray(candidate.history)
  ) {
    throw new Error("Файл не содержит данных кампании «Время и петля Порядка».");
  }

  return normalizeCampaignState(parsed);
}
