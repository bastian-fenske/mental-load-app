import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./styles.css";
import { applyStoredTheme } from "./theme/theme";

const root = document.getElementById("root");
if (!root) throw new Error("Root element #root not found");

applyStoredTheme();

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
