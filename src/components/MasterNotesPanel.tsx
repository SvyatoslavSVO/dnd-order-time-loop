import { useState } from "react";
import { Check, Edit3, Feather, Plus, Trash2, X } from "lucide-react";
import type { MasterNote } from "../types/campaign";
import { formatGameTime } from "../lib/timeLoop";

interface MasterNotesPanelProps {
  notes: MasterNote[];
  onAddNote: (text: string) => void;
  onEditNote: (id: string, text: string) => void;
  onDeleteNote: (id: string) => void;
}

export function MasterNotesPanel({
  notes,
  onAddNote,
  onEditNote,
  onDeleteNote
}: MasterNotesPanelProps) {
  const [draft, setDraft] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onAddNote(draft);
    setDraft("");
  };

  const startEdit = (note: MasterNote) => {
    setEditingId(note.id);
    setEditText(note.text);
  };

  const saveEdit = (id: string) => {
    if (!editText.trim()) return;
    onEditNote(id, editText.trim());
    setEditingId(null);
  };

  return (
    <section className="astral-panel rounded-2xl p-5 sm:p-6">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Feather className="h-4 w-4 text-order-gold" />
          <h2 className="font-display text-xl font-bold tracking-wide text-order-goldLight">
            Заметки мастера (текущий цикл)
          </h2>
        </div>
        <span className="text-xs text-slate-500">{notes.length}</span>
      </div>

      <form onSubmit={handleAdd} className="mb-4 flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Зафиксируйте событие, NPC или улику..."
          className="flex-1 rounded-lg border border-slate-700/80 bg-void-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-order-gold focus:outline-none"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-lg border border-order-gold/45 bg-order-gold/15 px-3.5 py-2 text-xs font-semibold text-order-goldLight transition hover:bg-order-gold/25"
        >
          <Plus className="h-4 w-4" />
          Добавить
        </button>
      </form>

      {notes.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-800 bg-void-950/40 px-4 py-5 text-center text-xs text-slate-500">
          Заметки автоматически перенесутся в историю при замыкании временной петли.
        </p>
      ) : (
        <ul className="space-y-2">
          {notes.map((note) => {
            const isEditing = editingId === note.id;
            return (
              <li
                key={note.id}
                className="rounded-xl border border-slate-800/90 bg-void-950/70 p-3 text-sm"
              >
                {isEditing ? (
                  <div className="space-y-2">
                    <textarea
                      rows={2}
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      className="w-full rounded border border-slate-700 bg-void-900 px-2.5 py-1.5 text-xs text-slate-100 focus:border-order-gold focus:outline-none"
                    />
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-1 text-xs text-slate-300"
                      >
                        <X className="h-3 w-3" /> Отмена
                      </button>
                      <button
                        type="button"
                        onClick={() => saveEdit(note.id)}
                        className="inline-flex items-center gap-1 rounded bg-order-gold/25 px-2 py-1 text-xs text-order-goldLight"
                      >
                        <Check className="h-3 w-3" /> Сохранить
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <span className="mr-2 rounded bg-void-800 px-1.5 py-0.5 font-mono text-[11px] text-order-goldLight">
                        {formatGameTime(note.timestamp)}
                      </span>
                      <span className="break-words text-xs text-slate-200">{note.text}</span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(note)}
                        className="rounded p-1 text-slate-500 transition hover:bg-void-800 hover:text-order-goldLight"
                        title="Редактировать заметку"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteNote(note.id)}
                        className="rounded p-1 text-slate-500 transition hover:bg-void-800 hover:text-rose-300"
                        title="Удалить заметку"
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
    </section>
  );
}
