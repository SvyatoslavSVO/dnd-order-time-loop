import { useState } from "react";
import { RotateCcw, X } from "lucide-react";

interface ConfirmResetCyclesModalProps {
  open: boolean;
  cycleNumber: number;
  historyCount: number;
  onCancel: () => void;
  onConfirm: (clearHistory: boolean) => void;
}

export function ConfirmResetCyclesModal({
  open,
  cycleNumber,
  historyCount,
  onCancel,
  onConfirm
}: ConfirmResetCyclesModalProps) {
  const [clearHistory, setClearHistory] = useState(true);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-void-950/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-reset-cycles-title"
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
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-order-crimson/60 bg-order-crimson/15 text-rose-300">
            <RotateCcw className="h-5 w-5" />
          </div>
          <div>
            <h2
              id="confirm-reset-cycles-title"
              className="font-display text-2xl font-bold text-order-goldLight"
            >
              Сбросить циклы?
            </h2>
            <p className="text-xs text-order-silver">
              Текущий цикл: #{cycleNumber} · В хронике: {historyCount}
            </p>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-300">
          Номер цикла вернётся к <strong className="text-order-goldLight">#1</strong>, игровые часы
          сбросятся к началу дня, счётчик отклонений обнулится, а журнал текущего цикла очистится.
        </p>

        <label className="mt-4 flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-800 bg-void-950/75 p-3 text-xs text-slate-200">
          <input
            type="checkbox"
            checked={clearHistory}
            onChange={(e) => setClearHistory(e.target.checked)}
            className="h-4 w-4 accent-amber-500"
          />
          <span>Также очистить хронику прошлых циклов ({historyCount})</span>
        </label>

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
            onClick={() => onConfirm(clearHistory)}
            className="inline-flex items-center gap-2 rounded-lg border border-order-crimson/70 bg-order-crimson/25 px-4 py-2 text-sm font-semibold text-rose-200 transition hover:bg-order-crimson/40"
          >
            <RotateCcw className="h-4 w-4" />
            Сбросить
          </button>
        </div>
      </div>
    </div>
  );
}
