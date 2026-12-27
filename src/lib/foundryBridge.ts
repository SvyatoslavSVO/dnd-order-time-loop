import type { CampaignState, GameTime, LoopTriggerReason } from "../types/campaign";

export const FOUNDRY_MODULE_ID = "dnd-order-time-loop";
export const FOUNDRY_SETTING_KEY = "campaignState";
export const FOUNDRY_SHOW_PLAYERS_KEY = "showHudToPlayers";
export const FOUNDRY_SHOW_GM_KEY = "showHudToGm";
export const FOUNDRY_SOCKET_NAME = `module.${FOUNDRY_MODULE_ID}`;

export interface TimeLoopBroadcastPayload {
  action: "timeLoop";
  newCycleNumber: number;
  resetTime: GameTime;
  reason: LoopTriggerReason;
}

interface FoundryRuntime {
  Hooks?: {
    once: (hook: string, fn: (...args: unknown[]) => void) => void;
    on: (hook: string, fn: (...args: unknown[]) => void) => void;
  };
  game?: {
    user?: { isGM?: boolean };
    socket?: {
      emit: (name: string, payload: unknown) => void;
      on: (name: string, handler: (payload: unknown) => void) => void;
    };
    settings?: {
      register: (moduleId: string, key: string, data: Record<string, unknown>) => void;
      get: (moduleId: string, key: string) => unknown;
      set: (moduleId: string, key: string, value: unknown) => Promise<unknown>;
    };
    modules?: {
      get: (id: string) => { api?: Record<string, unknown> } | undefined;
    };
  };
}

function getRuntime(): FoundryRuntime {
  return globalThis as unknown as FoundryRuntime;
}

export function isInsideFoundry(): boolean {
  return Boolean(getRuntime().game && getRuntime().Hooks);
}

const stateListeners = new Set<(state: CampaignState) => void>();
const loopListeners = new Set<(payload: TimeLoopBroadcastPayload) => void>();

export function subscribeFoundryState(listener: (state: CampaignState) => void): () => void {
  stateListeners.add(listener);
  return () => stateListeners.delete(listener);
}

export function notifyFoundryState(state: CampaignState): void {
  for (const listener of stateListeners) {
    listener(state);
  }
}

export function subscribeTimeLoopEvent(
  listener: (payload: TimeLoopBroadcastPayload) => void
): () => void {
  loopListeners.add(listener);
  return () => loopListeners.delete(listener);
}

export function dispatchLocalTimeLoop(payload: TimeLoopBroadcastPayload): void {
  for (const listener of loopListeners) {
    listener(payload);
  }
}

/**
 * Broadcasts the time loop animation to all connected players via Foundry sockets
 * and triggers it locally on the GM's full-screen HUD overlay.
 */
export function broadcastTimeLoop(input: {
  newCycleNumber: number;
  resetTime: GameTime;
  reason: LoopTriggerReason;
}): void {
  const payload: TimeLoopBroadcastPayload = {
    action: "timeLoop",
    newCycleNumber: input.newCycleNumber,
    resetTime: { ...input.resetTime },
    reason: input.reason
  };

  dispatchLocalTimeLoop(payload);

  const rt = getRuntime();
  if (rt.game?.user?.isGM && rt.game.socket) {
    rt.game.socket.emit(FOUNDRY_SOCKET_NAME, payload);
  }
}
