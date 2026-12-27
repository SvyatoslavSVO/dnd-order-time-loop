import { RotateCcw, Sunset, X } from "lucide-react";
import type { GameTime } from "../types/campaign";
import { formatGameTime } from "../lib/timeLoop";

interface ConfirmDayEndModalProps {
  open: boolean;
  cycleNumber: number;
  dayNumber: number;
  currentTime: GameTime;
  dayStartTime: GameTime;
  deviations: number;
  logsCount: number;
  notesCount: number;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDayEndModal({
  open,
  cycleNumber,
  dayNumber,
  currentTime,
  dayStartTime,
  deviations,
  logsCount,
  notesCount,
  onCancel,
  onConfirm
}: ConfirmDayEndModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-void-950/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-day-end-title"
    >
      <div className="astral-panel relative w-full max-w-md rounded-2xl p-6">
        <button
          type="button"
          onClick={onCancel}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-void-800 hover:text-slate-100"
          aria-label="Закрыть"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-order-gold/50 bg-order-gold/15 text-order-goldLight">
            <Sunset className="h-5 w-5" />
          </div>
          <div>
            <h2
              id="confirm-day-end-title"
              className="font-display text-2xl font-bold text-order-goldLight"
            >
              Завершить игровой день?
            </h2>
            <p className="text-xs text-order-silver">
              День {dayNumber} · Цикл #{cycleNumber} · {formatGameTime(currentTime)}
            </p>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-300">
          Завершение дня запустит <strong className="text-order-goldLight">временную петлю</strong>:
          текущий цикл сохранится в хронике, часы вернутся к{" "}
          <span className="font-mono text-order-goldLight">{formatGameTime(dayStartTime)}</span>,
          счётчик отклонений обнулится, и начнётся{" "}
          <strong className="text-order-goldLight">Цикл #{cycleNumber + 1}</strong>.
        </p>

        <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-slate-800 bg-void-950/75 p-3 text-center">
          <div>
            <div className="font-display text-xl font-bold text-order-goldLight">{deviations}</div>
            <div className="text-[11px] text-order-silver">Отклонений</div>
          </div>
          <div>
            <div className="font-display text-xl font-bold text-order-goldLight">{logsCount}</div>
            <div className="text-[11px] text-order-silver">В журнале</div>
          </div>
          <div>
            <div className="font-display text-xl font-bold text-order-goldLight">{notesCount}</div>
            <div className="text-[11px] text-order-silver">Заметок</div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-700 bg-void-900 px-4 py-2 text-sm text-slate-300 transition hover:border-slate-500 hover:text-slate-100"
          >
            Отменить
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex items-center gap-2 rounded-lg border border-order-gold/70 bg-order-gold/25 px-4 py-2 text-sm font-semibold text-order-goldLight transition hover:bg-order-gold/35"
          >
            <RotateCcw className="h-4 w-4" />
            Замкнуть петлю
          </button>
        </div>
      </div>
    </div>
  );
}
