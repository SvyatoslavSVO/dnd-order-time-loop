import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <div className="dnd-order-loop-root min-h-screen">
      <App />
    </div>
  </StrictMode>
);
