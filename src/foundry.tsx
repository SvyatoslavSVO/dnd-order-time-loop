import { StrictMode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { App } from "./App";
import "./index.css";

const MODULE_ID = "dnd-order-time-loop";
const SETTING_KEY = "campaignState";

interface FoundryGlobal {
  Hooks?: {
    once: (hook: string, fn: (...args: unknown[]) => void) => void;
    on: (hook: string, fn: (...args: unknown[]) => void) => void;
  };
  game?: {
    user?: { isGM?: boolean };
    settings?: {
      register: (moduleId: string, key: string, data: Record<string, unknown>) => void;
      get: (moduleId: string, key: string) => unknown;
      set: (moduleId: string, key: string, value: unknown) => Promise<unknown>;
    };
    modules?: {
      get: (id: string) => { api?: Record<string, unknown> } | undefined;
    };
  };
  foundry?: {
    applications?: {
      api?: {
        ApplicationV2?: new (...args: unknown[]) => {
          element?: HTMLElement;
          render: (opts?: Record<string, unknown>) => void;
        };
      };
    };
  };
}

const g = globalThis as unknown as FoundryGlobal;

interface FoundryAppInstance {
  render: (opts?: Record<string, unknown>) => void;
}

let appWindowInstance: FoundryAppInstance | null = null;

function createFoundryWindow(): FoundryAppInstance {
  const BaseApp = g.foundry?.applications?.api?.ApplicationV2;
  if (!BaseApp) {
    throw new Error("Foundry ApplicationV2 API is unavailable.");
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const BaseClass = BaseApp as any;

  class OrderTimeLoopApplication extends BaseClass {
    private _reactRoot: Root | null = null;

    static DEFAULT_OPTIONS = {
      id: "dnd-order-time-loop-app",
      classes: ["dnd-order-loop-window"],
      tag: "section",
      window: {
        title: "Время и петля Порядка",
        icon: "fas fa-hourglass-half",
        resizable: true,
        minimizable: true
      },
      position: {
        width: 1120,
        height: 780
      }
    };

    async _renderHTML(): Promise<HTMLElement> {
      const container = document.createElement("div");
      container.className = "dnd-order-loop-root";
      return container;
    }

    _replaceHTML(result: HTMLElement, content: HTMLElement): void {
      if (this._reactRoot) {
        this._reactRoot.unmount();
        this._reactRoot = null;
      }
      content.replaceChildren(result);
      this._reactRoot = createRoot(result);
      this._reactRoot.render(
        <StrictMode>
          <App />
        </StrictMode>
      );
    }

    async _onClose(options: unknown): Promise<void> {
      if (this._reactRoot) {
        this._reactRoot.unmount();
        this._reactRoot = null;
      }
      return super._onClose(options);
    }
  }

  return new OrderTimeLoopApplication() as unknown as FoundryAppInstance;
}

export function openOrderLoopWindow(): void {
  const instance = appWindowInstance ?? (appWindowInstance = createFoundryWindow());
  instance.render({ force: true });
}

if (g.Hooks) {
  g.Hooks.once("init", () => {
    g.game?.settings?.register(MODULE_ID, SETTING_KEY, {
      name: "Campaign State",
      scope: "world",
      config: false,
      type: String,
      default: ""
    });
  });

  g.Hooks.once("ready", () => {
    const mod = g.game?.modules?.get(MODULE_ID);
    if (mod) {
      mod.api = {
        open: openOrderLoopWindow
      };
    }
  });

  // Add button to Journal Directory sidebar (works across Foundry v12, v13, v14)
  g.Hooks.on("renderJournalDirectory", (_app: unknown, html: unknown) => {
    if (!g.game?.user?.isGM) return;
    const root =
      html instanceof HTMLElement
        ? html
        : (html as { 0?: HTMLElement } | null)?.[0] ?? null;
    if (!root || root.querySelector(".dnd-order-loop-open-btn")) return;

    const headerActions =
      root.querySelector(".header-actions") || root.querySelector(".directory-header");
    if (!headerActions) return;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "dnd-order-loop-open-btn";
    btn.innerHTML = `<i class="fas fa-hourglass-half"></i> Петля Порядка`;
    btn.addEventListener("click", () => openOrderLoopWindow());
    headerActions.appendChild(btn);
  });

  // Add scene control button (compatible with both v12 array and v13/v14 record shapes)
  g.Hooks.on("getSceneControlButtons", (controls: unknown) => {
    if (!g.game?.user?.isGM || !controls) return;

    const toolDef = {
      name: "order-time-loop",
      title: "Время и петля Порядка",
      icon: "fas fa-hourglass-half",
      button: true,
      onClick: () => openOrderLoopWindow(),
      onChange: () => openOrderLoopWindow()
    };

    if (Array.isArray(controls)) {
      const notes = controls.find(
        (c): c is { name: string; tools: unknown[] } =>
          Boolean(c && typeof c === "object" && "name" in c && c.name === "notes")
      );
      if (notes && Array.isArray(notes.tools)) {
        notes.tools.push(toolDef);
      }
    } else if (typeof controls === "object") {
      const record = controls as Record<string, { tools?: Record<string, unknown> }>;
      const target = record.notes || record.tokens;
      if (target?.tools && typeof target.tools === "object") {
        target.tools["order-time-loop"] = toolDef;
      }
    }
  });
}
