import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { ConfirmationProvider } from "./components/common/ConfirmationProvider.tsx";
import "./styles/app.css";
const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Finance 360 could not find the #root mount element.");
}

createRoot(rootElement).render(
  <StrictMode>
    <ConfirmationProvider>
      <App />
    </ConfirmationProvider>
  </StrictMode>
);
