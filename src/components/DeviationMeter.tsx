import { useState } from "react";
import { AlertTriangle, Check, Edit3, Minus, Plus, ShieldAlert, Trash2, X } from "lucide-react";
import type { DeviationEntry } from "../types/campaign";
import { formatGameTime } from "../lib/timeLoop";

interface DeviationMeterProps {
  deviations: number;
  maxDeviations: number;
  logs: DeviationEntry[];
  onRecordDeviation: (input: { delta: 1 | -1; characterName?: string; description?: string }) => void;
  onEditLog: (id: string, updates: { characterName: string; description: string }) => void;
  onDeleteLog: (id: string) => void;
}

const SEAL_RUNES = ["ᛟ", "ᚦ", "ᚨ", "ᛉ", "ᛞ"];

export function DeviationMeter({
  deviations,
  maxDeviations,
  logs,
  onRecordDeviation,
  onEditLog,
  onDeleteLog
}: DeviationMeterProps) {
  const [characterName, setCharacterName] = useState("");
  const [description, setDescription] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editCharacter, setEditCharacter] = useState("");
  const [editDescription, setEditDescription] = useState("");

  const isCritical = deviations >= maxDeviations - 1;

  const handleSubmit = (delta: 1 | -1) => {
    onRecordDeviation({
      delta,
      characterName,
      description
    });
    setCharacterName("");
    setDescription("");
  };

  const startEdit = (entry: DeviationEntry) => {
    setEditingId(entry.id);
    setEditCharacter(entry.characterName);
    setEditDescription(entry.description);
  };

  const saveEdit = (id: string) => {
    onEditLog(id, {
      characterName: editCharacter.trim() || "Неизвестный",
      description: editDescription.trim() || "Без описания"
    });
    setEditingId(null);
  };

  return (
    <section className="astral-panel flex flex-col rounded-2xl p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-wide text-order-goldLight">
            Отклонения от Порядка
          </h2>
          <p className="mt-0.5 text-xs text-order-silver">
            При достижении {maxDeviations} отклонений петля замкнётся немедленно
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={deviations <= 0}
            onClick={() => onRecordDeviation({ delta: -1 })}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-void-900 text-order-silver transition hover:border-order-gold/50 hover:text-order-goldLight disabled:cursor-not-allowed disabled:opacity-40"
            title="Быстро −1 отклонение"
          >
            <Minus className="h-4 w-4" />
          </button>
          <div
            className={`flex h-9 min-w-[3.5rem] items-center justify-center rounded-lg border px-2 font-display text-2xl font-bold ${
              isCritical
                ? "border-order-crimson/80 bg-order-crimson/20 text-rose-300"
                : "border-order-gold/40 bg-void-950 text-order-goldLight"
            }`}
          >
            {deviations} / {maxDeviations}
          </div>
          <button
            type="button"
            onClick={() => onRecordDeviation({ delta: 1 })}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-order-gold/50 bg-order-gold/15 text-order-goldLight transition hover:bg-order-gold/30"
            title="Быстро +1 отклонение"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* 5 Runic Seals */}
      <div className="mt-5 grid grid-cols-5 gap-2.5">
        {Array.from({ length: maxDeviations }, (_, idx) => {
          const active = idx < deviations;
          const lastSeal = idx === maxDeviations - 1;
          return (
            <div
              key={idx}
              className={`relative flex flex-col items-center justify-center rounded-xl border py-3 transition-all duration-300 ${
                active
                  ? isCritical
                    ? "border-order-crimson bg-order-crimson/20 text-rose-200 shadow-[0_0_18px_rgba(184,69,82,0.35)]"
                    : "border-order-gold bg-order-gold/15 text-order-goldLight shadow-[0_0_15px_rgba(201,166,83,0.22)]"
                  : lastSeal
                    ? "border-dashed border-order-crimson/35 bg-void-950/60 text-slate-600"
                    : "border-slate-800 bg-void-950/60 text-slate-600"
              }`}
            >
              <span className="font-serif text-2xl leading-none">{SEAL_RUNES[idx % SEAL_RUNES.length]}</span>
              <span className="mt-1 text-[10px] uppercase tracking-widest opacity-80">{idx + 1}</span>
            </div>
          );
        })}
      </div>

      {isCritical && (
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-order-crimson/55 bg-order-crimson/15 px-3 py-2 text-xs text-rose-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-300" />
          <span>Критический порог: следующее отклонение немедленно сбросит время в начало дня!</span>
        </div>
      )}

      {/* Detailed deviation entry form */}
      <div className="mt-5 space-y-2.5 rounded-xl border border-slate-800/90 bg-void-950/70 p-3.5">
        <div className="text-xs font-medium uppercase tracking-widest text-order-silver">
          Записать отклонение с деталями
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          <input
            type="text"
            value={characterName}
            onChange={(e) => setCharacterName(e.target.value)}
            placeholder="Имя персонажа"
            className="rounded-lg border border-slate-700/80 bg-void-900 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-order-gold focus:outline-none sm:col-span-1"
          />
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Что нарушило Порядок?"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleSubmit(1);
              }
            }}
            className="rounded-lg border border-slate-700/80 bg-void-900 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-order-gold focus:outline-none sm:col-span-2"
          />
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() => handleSubmit(1)}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-order-gold/50 bg-order-gold/15 px-3 py-2 text-xs font-semibold text-order-goldLight transition hover:bg-order-gold/25"
          >
            <ShieldAlert className="h-4 w-4" />
            +1 Зафиксировать отклонение
          </button>
          <button
            type="button"
            disabled={deviations <= 0}
            onClick={() => handleSubmit(-1)}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-void-900 px-3 py-2 text-xs font-medium text-order-silver transition hover:border-order-silver/60 hover:text-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Minus className="h-3.5 w-3.5" />
            −1 Стабилизировать
          </button>
        </div>
      </div>

      {/* Current cycle journal */}
      <div className="mt-5 flex flex-1 flex-col">
        <div className="mb-2 flex items-center justify-between text-xs uppercase tracking-widest text-order-silver">
          <span>Журнал текущего цикла</span>
          <span className="text-slate-500">Записей: {logs.length}</span>
        </div>

        {logs.length === 0 ? (
          <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-800 bg-void-950/40 px-4 py-8 text-center text-xs text-slate-500">
            Нить Порядка пока не нарушена. Все действия этого цикла появятся здесь.
          </div>
        ) : (
          <ul className="max-h-64 space-y-2 overflow-y-auto pr-1">
            {logs.map((entry) => {
              const isEditing = editingId === entry.id;
              return (
                <li
                  key={entry.id}
                  className="rounded-xl border border-slate-800/90 bg-void-950/75 p-3 text-sm transition hover:border-order-gold/30"
                >
                  {isEditing ? (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={editCharacter}
                        onChange={(e) => setEditCharacter(e.target.value)}
                        className="w-full rounded border border-slate-700 bg-void-900 px-2.5 py-1 text-xs text-slate-100 focus:border-order-gold focus:outline-none"
                      />
                      <input
                        type="text"
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        className="w-full rounded border border-slate-700 bg-void-900 px-2.5 py-1 text-xs text-slate-100 focus:border-order-gold focus:outline-none"
                      />
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-1 text-xs text-slate-300 hover:bg-slate-700"
                        >
                          <X className="h-3 w-3" /> Отмена
                        </button>
                        <button
                          type="button"
                          onClick={() => saveEdit(entry.id)}
                          className="inline-flex items-center gap-1 rounded bg-order-gold/25 px-2 py-1 text-xs text-order-goldLight hover:bg-order-gold/35"
                        >
                          <Check className="h-3 w-3" /> Сохранить
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-void-800 px-1.5 py-0.5 font-mono text-[11px] text-order-goldLight">
                            {formatGameTime(entry.timestamp)}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                              entry.delta > 0
                                ? "bg-order-crimson/25 text-rose-300"
                                : "bg-emerald-900/40 text-emerald-300"
                            }`}
                          >
                            {entry.delta > 0 ? "+1" : "−1"}
                          </span>
                          <span className="font-medium text-slate-200">{entry.characterName}</span>
                        </div>
                        <p className="mt-1 break-words text-xs text-order-silver">{entry.description}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEdit(entry)}
                          className="rounded p-1 text-slate-500 transition hover:bg-void-800 hover:text-order-goldLight"
                          title="Редактировать запись"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteLog(entry.id)}
                          className="rounded p-1 text-slate-500 transition hover:bg-void-800 hover:text-rose-300"
                          title="Удалить запись"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
