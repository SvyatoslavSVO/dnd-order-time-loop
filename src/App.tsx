import { useCallback, useEffect, useRef, useState } from "react";
import { Compass, Database, Download, History, Sparkles, Upload } from "lucide-react";
import type { CampaignState, GameTime, LoopTriggerReason } from "./types/campaign";
import {
  advanceGameTime,
  createInitialState,
  createMasterNote,
  recordDeviationAction,
  triggerTimeLoop
} from "./lib/timeLoop";
import {
  exportCampaignJson,
  loadCampaignState,
  parseCampaignImport,
  saveCampaignState
} from "./lib/storage";
import {
  broadcastTimeLoop,
  isInsideFoundry,
  notifyFoundryState
} from "./lib/foundryBridge";
import { OrderClockDial } from "./components/OrderClockDial";
import { DeviationMeter } from "./components/DeviationMeter";
import { MasterNotesPanel } from "./components/MasterNotesPanel";
import { CycleHistoryView } from "./components/CycleHistoryView";
import { ConfirmDayEndModal } from "./components/ConfirmDayEndModal";
import { ConfirmResetCyclesModal } from "./components/ConfirmResetCyclesModal";
import { TimeLoopOverlay } from "./components/TimeLoopOverlay";

type ActiveTab = "mechanism" | "history";

interface LoopAnimationState {
  visible: boolean;
  newCycleNumber: number;
  reason: LoopTriggerReason;
}

export function App() {
  const [state, setState] = useState<CampaignState>(() => createInitialState());
  const [hydrated, setHydrated] = useState(false);
  const [storageMode, setStorageMode] = useState<"indexeddb" | "localstorage">("indexeddb");
  const [activeTab, setActiveTab] = useState<ActiveTab>("mechanism");
  const [confirmEndDayOpen, setConfirmEndDayOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: "ok" | "error"; text: string } | null>(
    null
  );
  const [loopAnimation, setLoopAnimation] = useState<LoopAnimationState>({
    visible: false,
    newCycleNumber: 1,
    reason: "manual_day_end"
  });

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = useCallback((type: "ok" | "error", text: string) => {
    setStatusMessage({ type, text });
    window.setTimeout(() => {
      setStatusMessage((prev) => (prev?.text === text ? null : prev));
    }, 3600);
  }, []);

  useEffect(() => {
    let mounted = true;
    loadCampaignState().then((loaded) => {
      if (!mounted) return;
      setState(loaded);
      setHydrated(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    notifyFoundryState(state);
    saveCampaignState(state).then((mode) => {
      setStorageMode(mode);
    });
  }, [state, hydrated]);

  const handleAdvanceMinutes = (minutes: number) => {
    setState((prev) => {
      const { time } = advanceGameTime(prev.currentTime, minutes);
      return { ...prev, currentTime: time };
    });
  };

  const handleSetTime = (time: GameTime) => {
    setState((prev) => ({ ...prev, currentTime: time }));
  };

  const handleSetDayStartTime = (time: GameTime) => {
    setState((prev) => ({ ...prev, dayStartTime: time }));
    showToast("ok", "Время начала дня обновлено.");
  };

  const handleChangeDayNumber = (dayNumber: number) => {
    setState((prev) => ({ ...prev, dayNumber: Math.max(1, dayNumber) }));
  };

  const handleRecordDeviation = (input: {
    delta: 1 | -1;
    characterName?: string;
    description?: string;
  }) => {
    let triggeredCycle: number | null = null;
    setState((prev) => {
      const res = recordDeviationAction(prev, input);
      if (res.loopTriggered) {
        triggeredCycle = res.nextState.cycleNumber;
      }
      return res.nextState;
    });

    if (triggeredCycle !== null) {
      if (isInsideFoundry()) {
        broadcastTimeLoop({
          newCycleNumber: triggeredCycle,
          resetTime: state.dayStartTime,
          reason: "deviations_limit"
        });
      } else {
        setLoopAnimation({
          visible: true,
          newCycleNumber: triggeredCycle,
          reason: "deviations_limit"
        });
      }
    }
  };

  const handleConfirmEndDay = () => {
    setConfirmEndDayOpen(false);
    let nextCycle = state.cycleNumber + 1;
    setState((prev) => {
      const { nextState } = triggerTimeLoop(prev, "manual_day_end");
      nextCycle = nextState.cycleNumber;
      return nextState;
    });
    if (isInsideFoundry()) {
      broadcastTimeLoop({
        newCycleNumber: nextCycle,
        resetTime: state.dayStartTime,
        reason: "manual_day_end"
      });
    } else {
      setLoopAnimation({
        visible: true,
        newCycleNumber: nextCycle,
        reason: "manual_day_end"
      });
    }
  };

  const handleConfirmResetCycles = (clearHistory: boolean) => {
    setConfirmResetOpen(false);
    setState((prev) => ({
      ...prev,
      cycleNumber: 1,
      currentTime: { ...prev.dayStartTime },
      deviations: 0,
      currentLogs: [],
      currentNotes: [],
      history: clearHistory ? [] : prev.history
    }));
    showToast(
      "ok",
      clearHistory ? "Циклы и хроника сброшены к Циклу #1." : "Счётчик циклов сброшен к Циклу #1."
    );
  };

  const handleEditCurrentLog = (
    id: string,
    updates: { characterName: string; description: string }
  ) => {
    setState((prev) => ({
      ...prev,
      currentLogs: prev.currentLogs.map((item) =>
        item.id === id ? { ...item, ...updates } : item
      )
    }));
  };

  const handleDeleteCurrentLog = (id: string) => {
    setState((prev) => ({
      ...prev,
      currentLogs: prev.currentLogs.filter((item) => item.id !== id)
    }));
  };

  const handleAddNote = (text: string) => {
    setState((prev) => ({
      ...prev,
      currentNotes: [createMasterNote(prev.currentTime, text), ...prev.currentNotes]
    }));
  };

  const handleEditNote = (id: string, text: string) => {
    setState((prev) => ({
      ...prev,
      currentNotes: prev.currentNotes.map((n) => (n.id === id ? { ...n, text } : n))
    }));
  };

  const handleDeleteNote = (id: string) => {
    setState((prev) => ({
      ...prev,
      currentNotes: prev.currentNotes.filter((n) => n.id !== id)
    }));
  };

  const handleEditHistoryLog = (
    cycleId: string,
    logId: string,
    updates: { characterName: string; description: string }
  ) => {
    setState((prev) => ({
      ...prev,
      history: prev.history.map((cycle) =>
        cycle.id === cycleId
          ? {
              ...cycle,
              logs: cycle.logs.map((entry) =>
                entry.id === logId ? { ...entry, ...updates } : entry
              )
            }
          : cycle
      )
    }));
  };

  const handleDeleteHistoryLog = (cycleId: string, logId: string) => {
    setState((prev) => ({
      ...prev,
      history: prev.history.map((cycle) =>
        cycle.id === cycleId
          ? { ...cycle, logs: cycle.logs.filter((entry) => entry.id !== logId) }
          : cycle
      )
    }));
  };

  const handleAddHistoryNote = (cycleId: string, text: string) => {
    setState((prev) => ({
      ...prev,
      history: prev.history.map((cycle) =>
        cycle.id === cycleId
          ? { ...cycle, notes: [createMasterNote(cycle.endedAt, text), ...cycle.notes] }
          : cycle
      )
    }));
  };

  const handleEditHistoryNote = (cycleId: string, noteId: string, text: string) => {
    setState((prev) => ({
      ...prev,
      history: prev.history.map((cycle) =>
        cycle.id === cycleId
          ? {
              ...cycle,
              notes: cycle.notes.map((n) => (n.id === noteId ? { ...n, text } : n))
            }
          : cycle
      )
    }));
  };

  const handleDeleteHistoryNote = (cycleId: string, noteId: string) => {
    setState((prev) => ({
      ...prev,
      history: prev.history.map((cycle) =>
        cycle.id === cycleId
          ? { ...cycle, notes: cycle.notes.filter((n) => n.id !== noteId) }
          : cycle
      )
    }));
  };

  const handleDeleteCycle = (cycleId: string) => {
    setState((prev) => ({
      ...prev,
      history: prev.history.filter((c) => c.id !== cycleId)
    }));
  };

  const handleExportJson = () => {
    const json = exportCampaignJson(state);
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `order-loop-cycle-${state.cycleNumber}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast("ok", "Сохранение экспортировано в JSON.");
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseCampaignImport(text);
      setState(imported);
      showToast("ok", `Загружено сохранение (Цикл #${imported.cycleNumber}).`);
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Ошибка импорта файла.");
    }
  };

  return (
    <div className="min-h-screen pb-12">
      {/* Top Header */}
      <header className="border-b border-order-gold/20 bg-void-950/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-order-gold/50 bg-void-900 shadow-[0_0_20px_rgba(201,166,83,0.18)]">
              <Sparkles className="h-5 w-5 text-order-goldLight" />
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-[0.28em] text-order-gold">
                Кампания «{state.campaignName}»
              </div>
              <h1 className="font-display text-2xl font-bold tracking-wide text-slate-100 sm:text-3xl">
                Время и петля Порядка
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-void-900/80 px-2.5 py-1.5 text-[11px] text-order-silver"
              title="Данные автоматически сохраняются локально в браузере"
            >
              <Database className="h-3.5 w-3.5 text-order-gold" />
              {storageMode === "indexeddb" ? "IndexedDB" : "LocalStorage"}
            </span>

            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 rounded-lg border border-order-gold/35 bg-void-900 px-3 py-1.5 text-xs font-medium text-order-goldLight transition hover:border-order-gold hover:bg-order-gold/15"
            >
              <Download className="h-3.5 w-3.5" />
              Экспорт JSON
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-void-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-order-gold/50 hover:text-order-goldLight"
            >
              <Upload className="h-3.5 w-3.5" />
              Импорт JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
        {statusMessage && (
          <div
            className={`mb-5 rounded-xl border px-4 py-2.5 text-sm ${
              statusMessage.type === "ok"
                ? "border-order-gold/45 bg-order-gold/10 text-order-goldLight"
                : "border-order-crimson/60 bg-order-crimson/15 text-rose-200"
            }`}
          >
            {statusMessage.text}
          </div>
        )}

        {/* Navigation Tabs */}
        <nav className="mb-6 flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("mechanism")}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition ${
              activeTab === "mechanism"
                ? "border-order-gold bg-order-gold/20 text-order-goldLight shadow-[0_0_16px_rgba(201,166,83,0.18)]"
                : "border-slate-800 bg-void-900/70 text-order-silver hover:border-order-gold/35 hover:text-slate-100"
            }`}
          >
            <Compass className="h-4 w-4" />
            Механизм Порядка
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition ${
              activeTab === "history"
                ? "border-order-gold bg-order-gold/20 text-order-goldLight shadow-[0_0_16px_rgba(201,166,83,0.18)]"
                : "border-slate-800 bg-void-900/70 text-order-silver hover:border-order-gold/35 hover:text-slate-100"
            }`}
          >
            <History className="h-4 w-4" />
            Хроника циклов
            <span className="rounded-full bg-void-950/90 px-2 py-0.5 text-xs text-order-goldLight">
              {state.history.length}
            </span>
          </button>
        </nav>

        {activeTab === "mechanism" ? (
          <div className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <OrderClockDial
                  dayNumber={state.dayNumber}
                  cycleNumber={state.cycleNumber}
                  currentTime={state.currentTime}
                  dayStartTime={state.dayStartTime}
                  deviations={state.deviations}
                  maxDeviations={state.maxDeviations}
                  onAdvanceMinutes={handleAdvanceMinutes}
                  onSetTime={handleSetTime}
                  onSetDayStartTime={handleSetDayStartTime}
                  onChangeDayNumber={handleChangeDayNumber}
                  onRequestEndDay={() => setConfirmEndDayOpen(true)}
                  onRequestResetCycles={() => setConfirmResetOpen(true)}
                />
              </div>
              <div className="lg:col-span-6">
                <DeviationMeter
                  deviations={state.deviations}
                  maxDeviations={state.maxDeviations}
                  logs={state.currentLogs}
                  onRecordDeviation={handleRecordDeviation}
                  onEditLog={handleEditCurrentLog}
                  onDeleteLog={handleDeleteCurrentLog}
                />
              </div>
            </div>

            <MasterNotesPanel
              notes={state.currentNotes}
              onAddNote={handleAddNote}
              onEditNote={handleEditNote}
              onDeleteNote={handleDeleteNote}
            />
          </div>
        ) : (
          <CycleHistoryView
            history={state.history}
            onEditHistoryLog={handleEditHistoryLog}
            onDeleteHistoryLog={handleDeleteHistoryLog}
            onAddHistoryNote={handleAddHistoryNote}
            onEditHistoryNote={handleEditHistoryNote}
            onDeleteHistoryNote={handleDeleteHistoryNote}
            onDeleteCycle={handleDeleteCycle}
          />
        )}
      </main>

      <ConfirmDayEndModal
        open={confirmEndDayOpen}
        cycleNumber={state.cycleNumber}
        dayNumber={state.dayNumber}
        currentTime={state.currentTime}
        dayStartTime={state.dayStartTime}
        deviations={state.deviations}
        logsCount={state.currentLogs.length}
        notesCount={state.currentNotes.length}
        onCancel={() => setConfirmEndDayOpen(false)}
        onConfirm={handleConfirmEndDay}
      />

      <ConfirmResetCyclesModal
        open={confirmResetOpen}
        cycleNumber={state.cycleNumber}
        historyCount={state.history.length}
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={handleConfirmResetCycles}
      />

      <TimeLoopOverlay
        visible={loopAnimation.visible}
        newCycleNumber={loopAnimation.newCycleNumber}
        resetTime={state.dayStartTime}
        reason={loopAnimation.reason}
        onComplete={() => setLoopAnimation((prev) => ({ ...prev, visible: false }))}
      />
    </div>
  );
}

export default App;
