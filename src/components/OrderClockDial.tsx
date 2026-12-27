import { useEffect, useState } from "react";
import { Clock, RotateCcw, Settings2, Sunset } from "lucide-react";
import type { GameTime } from "../types/campaign";
import { clampGameTime, formatGameTime, getTimePhase } from "../lib/timeLoop";
import { useContinuousClockAngles } from "../lib/useClockAngles";

interface OrderClockDialProps {
  dayNumber: number;
  cycleNumber: number;
  currentTime: GameTime;
  dayStartTime: GameTime;
  deviations: number;
  maxDeviations: number;
  onAdvanceMinutes: (minutes: number) => void;
  onSetTime: (time: GameTime) => void;
  onSetDayStartTime: (time: GameTime) => void;
  onChangeDayNumber: (day: number) => void;
  onRequestEndDay: () => void;
  onRequestResetCycles: () => void;
}

const RUNES = ["ᚠ", "ᚢ", "ᚦ", "ᚨ", "ᚱ", "ᚲ", "ᚷ", "ᚹ", "ᚺ", "ᚾ", "ᛁ", "ᛃ"];
const STEP_MINUTES = [5, 10, 15, 30, 60];

export function OrderClockDial({
  dayNumber,
  cycleNumber,
  currentTime,
  dayStartTime,
  deviations,
  maxDeviations,
  onAdvanceMinutes,
  onSetTime,
  onSetDayStartTime,
  onChangeDayNumber,
  onRequestEndDay,
  onRequestResetCycles
}: OrderClockDialProps) {
  const [manualHours, setManualHours] = useState(String(currentTime.hours).padStart(2, "0"));
  const [manualMinutes, setManualMinutes] = useState(String(currentTime.minutes).padStart(2, "0"));
  const [showStartSettings, setShowStartSettings] = useState(false);
  const [startHours, setStartHours] = useState(String(dayStartTime.hours).padStart(2, "0"));
  const [startMinutes, setStartMinutes] = useState(String(dayStartTime.minutes).padStart(2, "0"));

  useEffect(() => {
    setManualHours(String(currentTime.hours).padStart(2, "0"));
    setManualMinutes(String(currentTime.minutes).padStart(2, "0"));
  }, [currentTime.hours, currentTime.minutes]);

  useEffect(() => {
    setStartHours(String(dayStartTime.hours).padStart(2, "0"));
    setStartMinutes(String(dayStartTime.minutes).padStart(2, "0"));
  }, [dayStartTime.hours, dayStartTime.minutes]);

  const { hourAngle, minuteAngle } = useContinuousClockAngles(currentTime);
  const tensionRatio = deviations / maxDeviations;
  const isCritical = deviations >= maxDeviations - 1;

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSetTime(clampGameTime(Number(manualHours), Number(manualMinutes)));
  };

  const handleStartTimeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSetDayStartTime(clampGameTime(Number(startHours), Number(startMinutes)));
    setShowStartSettings(false);
  };

  return (
    <section className="astral-panel relative overflow-hidden rounded-2xl p-5 sm:p-7">
      {/* Subtle corner ornaments */}
      <div className="pointer-events-none absolute left-3 top-3 h-5 w-5 border-l border-t border-order-gold/40" />
      <div className="pointer-events-none absolute right-3 top-3 h-5 w-5 border-r border-t border-order-gold/40" />
      <div className="pointer-events-none absolute bottom-3 left-3 h-5 w-5 border-b border-l border-order-gold/40" />
      <div className="pointer-events-none absolute bottom-3 right-3 h-5 w-5 border-b border-r border-order-gold/40" />

      {/* Top meta bar: Day & Cycle */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5 rounded-lg border border-order-gold/30 bg-void-950/70 px-3 py-1.5">
            <span className="text-xs uppercase tracking-widest text-order-silver">День</span>
            <button
              type="button"
              onClick={() => onChangeDayNumber(Math.max(1, dayNumber - 1))}
              className="ml-1 rounded px-1.5 text-sm text-order-silver transition hover:bg-order-gold/15 hover:text-order-goldLight"
              title="Уменьшить номер дня"
            >
              −
            </button>
            <span className="font-display text-xl font-bold text-order-goldLight">{dayNumber}</span>
            <button
              type="button"
              onClick={() => onChangeDayNumber(dayNumber + 1)}
              className="rounded px-1.5 text-sm text-order-silver transition hover:bg-order-gold/15 hover:text-order-goldLight"
              title="Увеличить номер дня"
            >
              +
            </button>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-order-gold/30 bg-void-950/70 px-3 py-1.5">
            <RotateCcw className="h-3.5 w-3.5 text-order-gold" />
            <span className="text-xs uppercase tracking-widest text-order-silver">Цикл</span>
            <span className="font-display text-xl font-bold text-order-goldLight">#{cycleNumber}</span>
            <button
              type="button"
              onClick={onRequestResetCycles}
              className="ml-1 rounded border border-slate-700/80 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-order-silver transition hover:border-order-crimson/60 hover:text-rose-200"
              title="Сбросить счётчик циклов к #1"
            >
              Сброс
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowStartSettings((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-void-900/80 px-3 py-1.5 text-xs text-order-silver transition hover:border-order-gold/50 hover:text-order-goldLight"
        >
          <Settings2 className="h-3.5 w-3.5" />
          Начало дня: {formatGameTime(dayStartTime)}
        </button>
      </div>

      {showStartSettings && (
        <form
          onSubmit={handleStartTimeSubmit}
          className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-order-gold/30 bg-void-950/85 p-3 text-sm"
        >
          <span className="text-order-silver">Точка возврата при сбросе петли:</span>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={0}
              max={23}
              value={startHours}
              onChange={(e) => setStartHours(e.target.value)}
              className="w-16 rounded-md border border-slate-700 bg-void-900 px-2 py-1 text-center text-slate-100 focus:border-order-gold focus:outline-none"
            />
            <span className="text-order-gold">:</span>
            <input
              type="number"
              min={0}
              max={59}
              value={startMinutes}
              onChange={(e) => setStartMinutes(e.target.value)}
              className="w-16 rounded-md border border-slate-700 bg-void-900 px-2 py-1 text-center text-slate-100 focus:border-order-gold focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-md border border-order-gold/50 bg-order-gold/15 px-3 py-1 text-xs font-medium text-order-goldLight transition hover:bg-order-gold/25"
            >
              Сохранить
            </button>
          </div>
        </form>
      )}

      {/* Central Astral Clock Dial */}
      <div className="relative mx-auto my-2 flex max-w-[330px] flex-col items-center justify-center">
        <div
          className="pointer-events-none absolute inset-4 rounded-full blur-2xl transition-colors duration-700"
          style={{
            background: isCritical
              ? "radial-gradient(circle, rgba(184,69,82,0.28) 0%, transparent 70%)"
              : `radial-gradient(circle, rgba(201,166,83,${0.12 + tensionRatio * 0.14}) 0%, transparent 70%)`
          }}
        />

        <svg viewBox="0 0 320 320" className="relative z-10 h-72 w-72 sm:h-80 sm:w-80">
          <defs>
            <radialGradient id="dialBg" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#121d38" />
              <stop offset="72%" stopColor="#090f20" />
              <stop offset="100%" stopColor="#050811" />
            </radialGradient>
            <linearGradient id="goldStroke" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#e5cb85" />
              <stop offset="50%" stopColor="#c9a653" />
              <stop offset="100%" stopColor="#7a5e22" />
            </linearGradient>
          </defs>

          {/* Base circle */}
          <circle cx="160" cy="160" r="152" fill="url(#dialBg)" stroke="url(#goldStroke)" strokeWidth="1.5" />

          {/* Slowly rotating outer astrolabe ring */}
          <g className="origin-center animate-spin-slow" style={{ transformOrigin: "160px 160px" }}>
            <circle
              cx="160"
              cy="160"
              r="144"
              fill="none"
              stroke="rgba(201,166,83,0.28)"
              strokeWidth="1"
              strokeDasharray="4 6"
            />
            {RUNES.map((rune, index) => {
              const angleDeg = index * 30 - 90;
              const rad = (angleDeg * Math.PI) / 180;
              const x = 160 + 132 * Math.cos(rad);
              const y = 160 + 132 * Math.sin(rad);
              return (
                <text
                  key={rune}
                  x={x}
                  y={y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="rgba(229,203,133,0.58)"
                  fontSize="12"
                  className="select-none font-serif"
                >
                  {rune}
                </text>
              );
            })}
          </g>

          {/* Counter-rotating geometric inner star */}
          <g className="origin-center animate-spin-reverse-slow" style={{ transformOrigin: "160px 160px" }}>
            <polygon
              points="160,52 253,106 253,214 160,268 67,214 67,106"
              fill="none"
              stroke="rgba(168,181,201,0.14)"
              strokeWidth="1"
            />
            <polygon
              points="160,64 243,208 77,208"
              fill="none"
              stroke="rgba(201,166,83,0.14)"
              strokeWidth="0.9"
            />
            <polygon
              points="160,256 77,112 243,112"
              fill="none"
              stroke="rgba(201,166,83,0.14)"
              strokeWidth="0.9"
            />
          </g>

          {/* Dial inner ring */}
          <circle cx="160" cy="160" r="114" fill="none" stroke="rgba(201,166,83,0.42)" strokeWidth="1.2" />
          <circle cx="160" cy="160" r="96" fill="none" stroke="rgba(168,181,201,0.16)" strokeWidth="0.8" />

          {/* 60 minute ticks & 12 hour markers */}
          {Array.from({ length: 60 }, (_, idx) => {
            const isHour = idx % 5 === 0;
            const rad = ((idx * 6 - 90) * Math.PI) / 180;
            const rOuter = 112;
            const rInner = isHour ? 100 : 107;
            return (
              <line
                key={idx}
                x1={160 + rInner * Math.cos(rad)}
                y1={160 + rInner * Math.sin(rad)}
                x2={160 + rOuter * Math.cos(rad)}
                y2={160 + rOuter * Math.sin(rad)}
                stroke={isHour ? "#e5cb85" : "rgba(168,181,201,0.35)"}
                strokeWidth={isHour ? 2 : 0.9}
                strokeLinecap="round"
              />
            );
          })}

          {/* Deviation arc indicator */}
          {Array.from({ length: maxDeviations }, (_, idx) => {
            const active = idx < deviations;
            const startDeg = idx * (360 / maxDeviations) - 90 + 6;
            const endDeg = (idx + 1) * (360 / maxDeviations) - 90 - 6;
            const r = 82;
            const x1 = 160 + r * Math.cos((startDeg * Math.PI) / 180);
            const y1 = 160 + r * Math.sin((startDeg * Math.PI) / 180);
            const x2 = 160 + r * Math.cos((endDeg * Math.PI) / 180);
            const y2 = 160 + r * Math.sin((endDeg * Math.PI) / 180);
            return (
              <path
                key={idx}
                d={`M ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2}`}
                fill="none"
                stroke={active ? (isCritical ? "#d65563" : "#e5cb85") : "rgba(148,163,184,0.14)"}
                strokeWidth={active ? 3.5 : 2}
                strokeLinecap="round"
              />
            );
          })}

          {/* Hour hand */}
          <g
            style={{
              transform: `rotate(${hourAngle}deg)`,
              transformOrigin: "160px 160px",
              transition: "transform 450ms cubic-bezier(0.22, 1, 0.36, 1)"
            }}
          >
            <line
              x1="160"
              y1="170"
              x2="160"
              y2="98"
              stroke="#e5cb85"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </g>

          {/* Minute hand */}
          <g
            style={{
              transform: `rotate(${minuteAngle}deg)`,
              transformOrigin: "160px 160px",
              transition: "transform 450ms cubic-bezier(0.22, 1, 0.36, 1)"
            }}
          >
            <line
              x1="160"
              y1="174"
              x2="160"
              y2="68"
              stroke="#c8d4e6"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </g>

          {/* Center jewel */}
          <circle cx="160" cy="160" r="7" fill="#080d1a" stroke="#e5cb85" strokeWidth="2.2" />
          <circle cx="160" cy="160" r="2.5" fill="#e5cb85" />
        </svg>

        {/* Digital readout under dial */}
        <div className="mt-1 text-center">
          <div className="font-display text-5xl font-bold tracking-wider text-order-goldLight sm:text-6xl">
            {formatGameTime(currentTime)}
          </div>
          <div className="mt-1 text-xs uppercase tracking-[0.26em] text-order-silver">
            {getTimePhase(currentTime)}
          </div>
        </div>
      </div>

      <div className="gold-divider my-5" />

      {/* Quick time advance controls */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs uppercase tracking-widest text-order-silver">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-order-gold" />
            Продвижение времени
          </span>
          <button
            type="button"
            onClick={() => onAdvanceMinutes(-15)}
            className="rounded px-2 py-0.5 text-[11px] text-slate-400 transition hover:bg-slate-800 hover:text-slate-200"
          >
            −15 мин
          </button>
        </div>

        <div className="grid grid-cols-5 gap-2">
          {STEP_MINUTES.map((mins) => (
            <button
              key={mins}
              type="button"
              onClick={() => onAdvanceMinutes(mins)}
              className="rounded-lg border border-order-gold/30 bg-void-900/90 py-2 text-sm font-medium text-order-goldLight transition hover:border-order-gold hover:bg-order-gold/15 active:scale-[0.98]"
            >
              +{mins}м
            </button>
          ))}
        </div>

        {/* Manual time input */}
        <form onSubmit={handleManualSubmit} className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs text-order-silver">Задать вручную:</span>
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              min={0}
              max={23}
              aria-label="Часы"
              value={manualHours}
              onChange={(e) => setManualHours(e.target.value)}
              className="w-16 rounded-lg border border-slate-700/90 bg-void-950 px-2.5 py-1.5 text-center text-sm text-slate-100 focus:border-order-gold focus:outline-none"
            />
            <span className="font-bold text-order-gold">:</span>
            <input
              type="number"
              min={0}
              max={59}
              aria-label="Минуты"
              value={manualMinutes}
              onChange={(e) => setManualMinutes(e.target.value)}
              className="w-16 rounded-lg border border-slate-700/90 bg-void-950 px-2.5 py-1.5 text-center text-sm text-slate-100 focus:border-order-gold focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg border border-slate-700 bg-void-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-order-gold/60 hover:text-order-goldLight"
          >
            Применить
          </button>
        </form>
      </div>

      {/* End of Day button */}
      <div className="mt-5 pt-2">
        <button
          type="button"
          onClick={onRequestEndDay}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-order-gold/55 bg-gradient-to-r from-order-goldDim/30 via-order-gold/25 to-order-goldDim/30 px-4 py-3 font-display text-lg font-semibold tracking-wide text-order-goldLight shadow-lg transition hover:border-order-goldLight hover:from-order-goldDim/45 hover:via-order-gold/35 hover:to-order-goldDim/45 active:scale-[0.99]"
        >
          <Sunset className="h-5 w-5" />
          Завершить игровой день и замкнуть петлю
        </button>
      </div>
    </section>
  );
}
