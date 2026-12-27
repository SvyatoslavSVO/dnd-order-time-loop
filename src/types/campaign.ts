export interface GameTime {
  hours: number;
  minutes: number;
}

export type LoopTriggerReason = "deviations_limit" | "manual_day_end";

export interface DeviationEntry {
  id: string;
  timestamp: GameTime;
  characterName: string;
  description: string;
  delta: 1 | -1;
  createdAt: string;
}

export interface MasterNote {
  id: string;
  timestamp: GameTime;
  text: string;
  createdAt: string;
}

export interface CycleHistoryEntry {
  id: string;
  cycleNumber: number;
  dayNumber: number;
  startedAt: GameTime;
  endedAt: GameTime;
  triggerReason: LoopTriggerReason;
  finalDeviations: number;
  logs: DeviationEntry[];
  notes: MasterNote[];
  completedAt: string;
}

export interface CampaignState {
  version: number;
  campaignName: string;
  dayNumber: number;
  cycleNumber: number;
  dayStartTime: GameTime;
  currentTime: GameTime;
  deviations: number;
  maxDeviations: number;
  currentLogs: DeviationEntry[];
  currentNotes: MasterNote[];
  history: CycleHistoryEntry[];
}
