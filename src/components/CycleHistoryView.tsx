import { useState } from "react";
import { Check, ChevronDown, ChevronUp, Edit3, Feather, History, Plus, ShieldAlert, Trash2, X } from "lucide-react";
import type { CycleHistoryEntry } from "../types/campaign";
import { formatGameTime } from "../lib/timeLoop";

interface CycleHistoryViewProps {
  history: CycleHistoryEntry[];
  onEditHistoryLog: (
    cycleId: string,
    logId: string,
    updates: { characterName: string; description: string }
  ) => void;
  onDeleteHistoryLog: (cycleId: string, logId: string) => void;
  onAddHistoryNote: (cycleId: string, text: string) => void;
  onEditHistoryNote: (cycleId: string, noteId: string, text: string) => void;
  onDeleteHistoryNote: (cycleId: string, noteId: string) => void;
  onDeleteCycle: (cycleId: string) => void;
}

export function CycleHistoryView({
  history,
  onEditHistoryLog,
  onDeleteHistoryLog,
  onAddHistoryNote,
  onEditHistoryNote,
  onDeleteHistoryNote,
  onDeleteCycle
}: CycleHistoryViewProps) {
  const [expandedId, setExpandedId] = useState<string | null>(history[0]?.id ?? null);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editFieldA, setEditFieldA] = useState("");
  const [editFieldB, setEditFieldB] = useState("");
  const [newNoteByCycle, setNewNoteByCycle] = useState<Record<string, string>>({});

  if (history.length === 0) {
    return (
      <section className="astral-panel rounded-2xl p-10 text-center">
        <History className="mx-auto h-10 w-10 text-order-gold/50" />
        <h2 className="mt-3 font-display text-2xl font-bold text-order-goldLight">
          Хроника циклов пуста
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-order-silver">
          Как только временная петля замкнётся (из-за 5 отклонений или при завершении дня мастером),
          полная запись цикла появится здесь.
        </p>
      </section>
    );
  }

  return (
    <div className="space-y-4">
      {history.map((cycle) => {
        const isOpen = expandedId === cycle.id;
        const reasonLabel =
          cycle.triggerReason === "deviations_limit"
            ? "Предел отклонений (5/5)"
            : "Завершение дня мастером";

        return (
          <article key={cycle.id} className="astral-panel overflow-hidden rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? null : cycle.id)}
                className="flex flex-1 items-center gap-3 text-left"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-order-gold/40 bg-void-950 font-display text-xl font-bold text-order-goldLight">
                  #{cycle.cycleNumber}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-xl font-bold text-slate-100">
                      Цикл #{cycle.cycleNumber} · День {cycle.dayNumber}
                    </h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        cycle.triggerReason === "deviations_limit"
                          ? "bg-order-crimson/25 text-rose-200"
                          : "bg-order-gold/15 text-order-goldLight"
                      }`}
                    >
                      {reasonLabel}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-order-silver">
                    <span>
                      Время: {formatGameTime(cycle.startedAt)} → {formatGameTime(cycle.endedAt)}
                    </span>
                    <span>Отклонений: {cycle.finalDeviations}</span>
                    <span>Событий: {cycle.logs.length}</span>
                    <span>Заметок: {cycle.notes.length}</span>
                  </div>
                </div>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onDeleteCycle(cycle.id)}
                  className="rounded-lg border border-slate-800 p-2 text-slate-500 transition hover:border-order-crimson/50 hover:text-rose-300"
                  title="Удалить цикл из истории"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : cycle.id)}
                  className="rounded-lg border border-slate-800 p-2 text-order-silver transition hover:border-order-gold/40 hover:text-order-goldLight"
                >
                  {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {isOpen && (
              <div className="border-t border-order-gold/15 bg-void-950/60 p-4 sm:p-5">
                <div className="grid gap-5 lg:grid-cols-2">
                  {/* Logs */}
                  <div>
                    <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-order-silver">
                      <ShieldAlert className="h-3.5 w-3.5 text-order-gold" />
                      Записи отклонений ({cycle.logs.length})
                    </h4>
                    {cycle.logs.length === 0 ? (
                      <p className="rounded-lg border border-dashed border-slate-800 p-4 text-xs text-slate-500">
                        В этом цикле отклонений не зафиксировано.
                      </p>
                    ) : (
                      <ul className="space-y-2">
                        {cycle.logs.map((entry) => {
                          const key = `log:${cycle.id}:${entry.id}`;
                          const isEditing = editingKey === key;
                          return (
                            <li key={entry.id} className="rounded-lg border border-slate-800 bg-void-900/80 p-3">
                              {isEditing ? (
                                <div className="space-y-2">
                                  <input
                                    type="text"
                                    value={editFieldA}
                                    onChange={(e) => setEditFieldA(e.target.value)}
                                    className="w-full rounded border border-slate-700 bg-void-950 px-2 py-1 text-xs text-slate-100"
                                  />
                                  <input
                                    type="text"
                                    value={editFieldB}
                                    onChange={(e) => setEditFieldB(e.target.value)}
                                    className="w-full rounded border border-slate-700 bg-void-950 px-2 py-1 text-xs text-slate-100"
                                  />
                                  <div className="flex justify-end gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => setEditingKey(null)}
                                      className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-1 text-xs text-slate-300"
                                    >
                                      <X className="h-3 w-3" /> Отмена
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onEditHistoryLog(cycle.id, entry.id, {
                                          characterName: editFieldA.trim() || "Неизвестный",
                                          description: editFieldB.trim() || "Без описания"
                                        });
                                        setEditingKey(null);
                                      }}
                                      className="inline-flex items-center gap-1 rounded bg-order-gold/25 px-2 py-1 text-xs text-order-goldLight"
                                    >
                                      <Check className="h-3 w-3" /> Сохранить
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2 text-xs">
                                      <span className="rounded bg-void-950 px-1.5 py-0.5 font-mono text-[11px] text-order-goldLight">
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
                                    <p className="mt-1 break-words text-xs text-order-silver">
                                      {entry.description}
                                    </p>
                                  </div>
                                  <div className="flex shrink-0 gap-1">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingKey(key);
                                        setEditFieldA(entry.characterName);
                                        setEditFieldB(entry.description);
                                      }}
                                      className="rounded p-1 text-slate-500 hover:bg-void-800 hover:text-order-goldLight"
                                    >
                                      <Edit3 className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onDeleteHistoryLog(cycle.id, entry.id)}
                                      className="rounded p-1 text-slate-500 hover:bg-void-800 hover:text-rose-300"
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

                  {/* Notes */}
                  <div>
                    <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-order-silver">
                      <Feather className="h-3.5 w-3.5 text-order-gold" />
                      Заметки мастера ({cycle.notes.length})
                    </h4>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const text = (newNoteByCycle[cycle.id] || "").trim();
                        if (!text) return;
                        onAddHistoryNote(cycle.id, text);
                        setNewNoteByCycle((prev) => ({ ...prev, [cycle.id]: "" }));
                      }}
                      className="mb-2.5 flex gap-2"
                    >
                      <input
                        type="text"
                        value={newNoteByCycle[cycle.id] || ""}
                        onChange={(e) =>
                          setNewNoteByCycle((prev) => ({ ...prev, [cycle.id]: e.target.value }))
                        }
                        placeholder="Добавить заметку к этому циклу..."
                        className="flex-1 rounded-lg border border-slate-800 bg-void-900 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-order-gold focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 rounded-lg border border-order-gold/40 bg-order-gold/15 px-2.5 py-1.5 text-xs text-order-goldLight hover:bg-order-gold/25"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </form>

                    {cycle.notes.length === 0 ? (
                      <p className="rounded-lg border border-dashed border-slate-800 p-4 text-xs text-slate-500">
                        Заметок мастера в этом цикле нет.
                      </p>
                    ) : (
                      <ul className="space-y-2">
                        {cycle.notes.map((note) => {
                          const key = `note:${cycle.id}:${note.id}`;
                          const isEditing = editingKey === key;
                          return (
                            <li key={note.id} className="rounded-lg border border-slate-800 bg-void-900/80 p-3">
                              {isEditing ? (
                                <div className="space-y-2">
                                  <textarea
                                    rows={2}
                                    value={editFieldA}
                                    onChange={(e) => setEditFieldA(e.target.value)}
                                    className="w-full rounded border border-slate-700 bg-void-950 px-2 py-1 text-xs text-slate-100"
                                  />
                                  <div className="flex justify-end gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => setEditingKey(null)}
                                      className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-1 text-xs text-slate-300"
                                    >
                                      <X className="h-3 w-3" /> Отмена
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (editFieldA.trim()) {
                                          onEditHistoryNote(cycle.id, note.id, editFieldA.trim());
                                        }
                                        setEditingKey(null);
                                      }}
                                      className="inline-flex items-center gap-1 rounded bg-order-gold/25 px-2 py-1 text-xs text-order-goldLight"
                                    >
                                      <Check className="h-3 w-3" /> Сохранить
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0 flex-1 text-xs">
                                    <span className="mr-2 rounded bg-void-950 px-1.5 py-0.5 font-mono text-[11px] text-order-goldLight">
                                      {formatGameTime(note.timestamp)}
                                    </span>
                                    <span className="break-words text-slate-200">{note.text}</span>
                                  </div>
                                  <div className="flex shrink-0 gap-1">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingKey(key);
                                        setEditFieldA(note.text);
                                      }}
                                      className="rounded p-1 text-slate-500 hover:bg-void-800 hover:text-order-goldLight"
                                    >
                                      <Edit3 className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onDeleteHistoryNote(cycle.id, note.id)}
                                      className="rounded p-1 text-slate-500 hover:bg-void-800 hover:text-rose-300"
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
                </div>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
