import { useCallback, useEffect, useState } from "react";
import { ChevronDown, ChevronUp, RotateCcw, SlidersHorizontal } from "lucide-react";
import type { CampaignState, GameTime, LoopTriggerReason } from "../types/campaign";
import { createInitialState, formatGameTime, getTimePhase } from "../lib/timeLoop";
import { useContinuousClockAngles } from "../lib/useClockAngles";
import { loadCampaignState } from "../lib/storage";
import {
  subscribeFoundryState,
  subscribeTimeLoopEvent,
  type TimeLoopBroadcastPayload
} from "../lib/foundryBridge";
import { TimeLoopOverlay } from "./TimeLoopOverlay";

interface PlayerClockHudProps {
  isGM: boolean;
  visible: boolean;
  onOpenGmPanel?: () => void;
}

interface OverlayState {
  visible: boolean;
  newCycleNumber: number;
  resetTime: GameTime;
  reason: LoopTriggerReason;
}

export function PlayerClockHud({ isGM, visible, onOpenGmPanel }: PlayerClockHudProps) {
  const [state, setState] = useState<CampaignState>(() => createInitialState());
  const [collapsed, setCollapsed] = useState(false);
  const [overlay, setOverlay] = useState<OverlayState>({
    visible: false,
    newCycleNumber: 1,
    resetTime: { hours: 8, minutes: 0 },
    reason: "manual_day_end"
  });

  useEffect(() => {
    let mounted = true;
    loadCampaignState().then((loaded) => {
      if (mounted) setState(loaded);
    });

    const unsubState = subscribeFoundryState((next) => {
      setState(next);
    });

    const unsubLoop = subscribeTimeLoopEvent((payload: TimeLoopBroadcastPayload) => {
      setOverlay({
        visible: true,
        newCycleNumber: payload.newCycleNumber,
        resetTime: payload.resetTime,
        reason: payload.reason
      });
    });

    return () => {
      mounted = false;
      unsubState();
      unsubLoop();
    };
  }, []);

  const closeOverlay = useCallback(() => {
    setOverlay((prev) => ({ ...prev, visible: false }));
  }, []);

  const { hourAngle, minuteAngle } = useContinuousClockAngles(state.currentTime);
  const isCritical = state.deviations >= state.maxDeviations - 1;

  return (
    <>
      {visible && (
        <div className="pointer-events-none fixed left-1/2 top-3 z-[60] -translate-x-1/2 select-none">
          <div className="astral-panel pointer-events-auto flex items-center gap-3 rounded-2xl border border-order-gold/45 px-3.5 py-2 shadow-[0_8px_32px_rgba(0,0,0,0.75)] backdrop-blur-md">
            {/* Compact Astrolabe Mini Dial */}
            <svg viewBox="0 0 64 64" className="h-11 w-11 shrink-0">
              <circle cx="32" cy="32" r="30" fill="#070c18" stroke="#c9a653" strokeWidth="1.4" />
              <circle
                cx="32"
                cy="32"
                r="25"
                fill="none"
                stroke="rgba(201,166,83,0.3)"
                strokeWidth="0.8"
                strokeDasharray="2 3"
              />
              {Array.from({ length: 12 }, (_, idx) => {
                const rad = ((idx * 30 - 90) * Math.PI) / 180;
                return (
                  <line
                    key={idx}
                    x1={32 + 21 * Math.cos(rad)}
                    y1={32 + 21 * Math.sin(rad)}
                    x2={32 + 25 * Math.cos(rad)}
                    y2={32 + 25 * Math.sin(rad)}
                    stroke="#e5cb85"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />
                );
              })}
              <g
                style={{
                  transform: `rotate(${hourAngle}deg)`,
                  transformOrigin: "32px 32px",
                  transition: "transform 400ms ease"
                }}
              >
                <line x1="32" y1="34" x2="32" y2="19" stroke="#e5cb85" strokeWidth="2.4" strokeLinecap="round" />
              </g>
              <g
                style={{
                  transform: `rotate(${minuteAngle}deg)`,
                  transformOrigin: "32px 32px",
                  transition: "transform 400ms ease"
                }}
              >
                <line x1="32" y1="35" x2="32" y2="12" stroke="#c8d4e6" strokeWidth="1.6" strokeLinecap="round" />
              </g>
              <circle cx="32" cy="32" r="2.6" fill="#e5cb85" />
            </svg>

            {/* Time & Cycle Info */}
            <div className="flex flex-col">
              <div className="flex items-baseline gap-2.5">
                <span className="font-display text-2xl font-bold leading-none tracking-wider text-order-goldLight">
                  {formatGameTime(state.currentTime)}
                </span>
                <span className="text-[11px] uppercase tracking-widest text-order-silver">
                  {getTimePhase(state.currentTime)}
                </span>
              </div>

              {!collapsed && (
                <div className="mt-1 flex items-center gap-3 text-[11px] text-order-silver">
                  <span>День {state.dayNumber}</span>

                  {isGM && (
                    <>
                      <span className="inline-flex items-center gap-1 text-order-goldLight">
                        <RotateCcw className="h-3 w-3 text-order-gold" />
                        Цикл #{state.cycleNumber}
                      </span>

                      {/* Compact Deviation Seals (GM only) */}
                      <div
                        className="flex items-center gap-1"
                        title={`Отклонения от Порядка: ${state.deviations} из ${state.maxDeviations}`}
                      >
                        {Array.from({ length: state.maxDeviations }, (_, idx) => {
                          const active = idx < state.deviations;
                          return (
                            <span
                              key={idx}
                              className={`inline-block h-2 w-2 rounded-full transition-all ${
                                active
                                  ? isCritical
                                    ? "bg-rose-400 shadow-[0_0_8px_rgba(244,63,94,0.85)]"
                                    : "bg-order-goldLight shadow-[0_0_6px_rgba(229,203,133,0.75)]"
                                  : "bg-slate-700"
                              }`}
                            />
                          );
                        })}
                        <span
                          className={`ml-0.5 font-mono text-[10px] ${
                            isCritical ? "text-rose-300" : "text-order-silver"
                          }`}
                        >
                          {state.deviations}/{state.maxDeviations}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Action buttons */}
            <div className="ml-1 flex items-center gap-1 border-l border-order-gold/20 pl-2">
              {isGM && onOpenGmPanel && (
                <button
                  type="button"
                  onClick={onOpenGmPanel}
                  className="rounded-lg p-1.5 text-order-goldLight transition hover:bg-order-gold/20"
                  title="Открыть панель управления «Время и петля Порядка»"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setCollapsed((v) => !v)}
                className="rounded-lg p-1.5 text-order-silver transition hover:bg-void-800 hover:text-order-goldLight"
                title={collapsed ? "Развернуть детали" : "Свернуть детали"}
              >
                {collapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>
      )}

      <TimeLoopOverlay
        visible={overlay.visible}
        newCycleNumber={overlay.newCycleNumber}
        resetTime={overlay.resetTime}
        reason={overlay.reason}
        hideMeta={!isGM}
        onComplete={closeOverlay}
      />
    </>
  );
}
