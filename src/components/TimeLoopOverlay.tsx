import { useEffect } from "react";
import type { GameTime, LoopTriggerReason } from "../types/campaign";
import { formatGameTime } from "../lib/timeLoop";

interface TimeLoopOverlayProps {
  visible: boolean;
  newCycleNumber: number;
  resetTime: GameTime;
  reason: LoopTriggerReason;
  hideMeta?: boolean;
  onComplete: () => void;
}

const OVERLAY_RUNES = ["ᚠ", "ᚢ", "ᚦ", "ᚨ", "ᚱ", "ᚲ", "ᚷ", "ᚹ", "ᚺ", "ᚾ", "ᛁ", "ᛃ"];

export function TimeLoopOverlay({
  visible,
  newCycleNumber,
  resetTime,
  reason,
  hideMeta = false,
  onComplete
}: TimeLoopOverlayProps) {
  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(() => {
      onComplete();
    }, 2350);
    return () => window.clearTimeout(timer);
  }, [visible, onComplete]);

  if (!visible) return null;

  const isLimitStyle = !hideMeta && reason === "deviations_limit";
  const headline = hideMeta ? "Время обратилось вспять" : `Цикл #${newCycleNumber}`;
  const subtitle = hideMeta
    ? "Механизм Порядка возвращает мир к началу дня"
    : reason === "deviations_limit"
      ? "Пять отклонений нарушили равновесие Мироздания"
      : "Игровой день завершён — Механизм Порядка отматывает нить";

  return (
    <div
      onClick={onComplete}
      className="pointer-events-auto fixed inset-0 z-[99999] flex cursor-pointer items-center justify-center bg-void-950/90 backdrop-blur-md"
      role="status"
      aria-live="assertive"
    >
      <div className="relative flex flex-col items-center justify-center px-6 text-center">
        {/* Rewinding astral mechanism */}
        <svg viewBox="0 0 260 260" className="h-64 w-64 animate-loop-rewind sm:h-72 sm:w-72">
          <circle
            cx="130"
            cy="130"
            r="118"
            fill="none"
            stroke="rgba(229,203,133,0.75)"
            strokeWidth="1.5"
            strokeDasharray="8 6"
          />
          <circle
            cx="130"
            cy="130"
            r="92"
            fill="none"
            stroke={isLimitStyle ? "rgba(214,85,99,0.75)" : "rgba(201,166,83,0.6)"}
            strokeWidth="2"
          />
          <polygon
            points="130,30 216,180 44,180"
            fill="none"
            stroke="rgba(229,203,133,0.35)"
            strokeWidth="1.2"
          />
          <polygon
            points="130,230 44,80 216,80"
            fill="none"
            stroke="rgba(229,203,133,0.35)"
            strokeWidth="1.2"
          />
          {OVERLAY_RUNES.map((rune, index) => {
            const rad = ((index * 30 - 90) * Math.PI) / 180;
            const x = 130 + 105 * Math.cos(rad);
            const y = 130 + 105 * Math.sin(rad);
            return (
              <text
                key={rune}
                x={x}
                y={y}
                textAnchor="middle"
                dominantBaseline="central"
                fill="#e5cb85"
                fontSize="14"
                className="font-serif"
              >
                {rune}
              </text>
            );
          })}
          <line x1="130" y1="130" x2="130" y2="54" stroke="#e5cb85" strokeWidth="3" strokeLinecap="round" />
          <line x1="130" y1="130" x2="180" y2="130" stroke="#a8b5c9" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="130" cy="130" r="6" fill="#e5cb85" />
        </svg>

        <div className="-mt-4 space-y-2">
          <div className="text-xs uppercase tracking-[0.35em] text-order-gold">
            Петля Порядка замкнулась
          </div>
          <h2 className="font-display text-4xl font-bold tracking-wide text-order-goldLight sm:text-5xl">
            {headline}
          </h2>
          <p className="max-w-md text-sm text-order-silver">{subtitle}</p>
          <p className="font-mono text-xs text-order-gold/85">
            Возвращение к {formatGameTime(resetTime)} · нажмите, чтобы пропустить
          </p>
        </div>
      </div>
    </div>
  );
}
