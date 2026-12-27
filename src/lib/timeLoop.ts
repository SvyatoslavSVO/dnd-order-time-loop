import type {
  CampaignState,
  CycleHistoryEntry,
  DeviationEntry,
  GameTime,
  LoopTriggerReason,
  MasterNote
} from "../types/campaign";

export const MAX_DEVIATIONS = 5;
export const SCHEMA_VERSION = 1;

export function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createInitialState(): CampaignState {
  return {
    version: SCHEMA_VERSION,
    campaignName: "Последний день Хаоса",
    dayNumber: 1,
    cycleNumber: 1,
    dayStartTime: { hours: 8, minutes: 0 },
    currentTime: { hours: 8, minutes: 0 },
    deviations: 0,
    maxDeviations: MAX_DEVIATIONS,
    currentLogs: [],
    currentNotes: [],
    history: []
  };
}

export function clampGameTime(hours: number, minutes: number): GameTime {
  const safeHours = Number.isFinite(hours) ? Math.min(23, Math.max(0, Math.floor(hours))) : 0;
  const safeMinutes = Number.isFinite(minutes) ? Math.min(59, Math.max(0, Math.floor(minutes))) : 0;
  return { hours: safeHours, minutes: safeMinutes };
}

export function advanceGameTime(time: GameTime, deltaMinutes: number): {
  time: GameTime;
  crossedMidnight: boolean;
} {
  const totalStart = time.hours * 60 + time.minutes;
  const totalRaw = totalStart + Math.trunc(deltaMinutes);
  const crossedMidnight = totalRaw >= 1440 || totalRaw < 0;
  const normalized = ((totalRaw % 1440) + 1440) % 1440;
  return {
    time: {
      hours: Math.floor(normalized / 60),
      minutes: normalized % 60
    },
    crossedMidnight
  };
}

export function formatGameTime(time: GameTime): string {
  return `${String(time.hours).padStart(2, "0")}:${String(time.minutes).padStart(2, "0")}`;
}

export function getTimePhase(time: GameTime): string {
  const h = time.hours;
  if (h >= 0 && h < 4) return "Глубокая ночь";
  if (h >= 4 && h < 6) return "Предрассветье";
  if (h >= 6 && h < 9) return "Рассвет";
  if (h >= 9 && h < 12) return "Утро";
  if (h >= 12 && h < 15) return "Полдень";
  if (h >= 15 && h < 18) return "День";
  if (h >= 18 && h < 21) return "Сумерки";
  return "Вечер";
}

export function triggerTimeLoop(
  state: CampaignState,
  triggerReason: LoopTriggerReason
): {
  nextState: CampaignState;
  completedCycle: CycleHistoryEntry;
} {
  const completedCycle: CycleHistoryEntry = {
    id: createId(),
    cycleNumber: state.cycleNumber,
    dayNumber: state.dayNumber,
    startedAt: { ...state.dayStartTime },
    endedAt: { ...state.currentTime },
    triggerReason,
    finalDeviations: state.deviations,
    logs: state.currentLogs.map((entry) => ({ ...entry, timestamp: { ...entry.timestamp } })),
    notes: state.currentNotes.map((note) => ({ ...note, timestamp: { ...note.timestamp } })),
    completedAt: new Date().toISOString()
  };

  const nextState: CampaignState = {
    ...state,
    cycleNumber: state.cycleNumber + 1,
    currentTime: { ...state.dayStartTime },
    deviations: 0,
    currentLogs: [],
    currentNotes: [],
    history: [completedCycle, ...state.history]
  };

  return { nextState, completedCycle };
}

export interface DeviationMutationResult {
  nextState: CampaignState;
  loopTriggered: boolean;
  completedCycle: CycleHistoryEntry | null;
}

export function recordDeviationAction(
  state: CampaignState,
  input: {
    delta: 1 | -1;
    characterName?: string;
    description?: string;
  }
): DeviationMutationResult {
  const nextCount = Math.min(state.maxDeviations, Math.max(0, state.deviations + input.delta));
  if (nextCount === state.deviations && !input.description?.trim()) {
    return { nextState: state, loopTriggered: false, completedCycle: null };
  }

  const entry: DeviationEntry = {
    id: createId(),
    timestamp: { ...state.currentTime },
    characterName: input.characterName?.trim() || "Неизвестный",
    description:
      input.description?.trim() ||
      (input.delta > 0 ? "Нарушение нити Порядка" : "Восстановление равновесия Порядка"),
    delta: input.delta,
    createdAt: new Date().toISOString()
  };

  const updatedState: CampaignState = {
    ...state,
    deviations: nextCount,
    currentLogs: [entry, ...state.currentLogs]
  };

  if (nextCount >= state.maxDeviations) {
    const { nextState, completedCycle } = triggerTimeLoop(updatedState, "deviations_limit");
    return { nextState, loopTriggered: true, completedCycle };
  }

  return { nextState: updatedState, loopTriggered: false, completedCycle: null };
}

export function createMasterNote(time: GameTime, text: string): MasterNote {
  return {
    id: createId(),
    timestamp: { ...time },
    text: text.trim(),
    createdAt: new Date().toISOString()
  };
}
