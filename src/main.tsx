import React from "react";
import { createRoot } from "react-dom/client";
import {
  initHubUserZoom,
  installHubChunkReloadGuard,
  installHubPerfBlackbox,
  mountHubApp,
} from "@tool-workspace/hub-ui";
import packageJson from "../package.json";
import { App } from "./App";
import { AppErrorBoundary } from "./components/AppErrorBoundary";
import { setupHubUi } from "./lib/hub-ui-setup";
import { installStealthDesktopAuthFetchFallback } from "./lib/hub-desktop-fetch-fallback";
import { clearOfflineModeStorage } from "./lib/offlineMode";
import { readStoredThemeMode, syncDocumentTheme } from "./theme";
import "../../../packages/hub-ui/src/styles/hub-boot.css";
import "./theme/p0008-globals.css";
import "./theme/hub-appearance.css";
import "./styles.css";
import "./theme/stealth-profile-layout.css";
import "./theme/stealth-hub-shell.css";
import "./theme/stealth-tool-visual.css";
import "./theme/stealth-hub-sidebar.css";
import "./theme/stealth-settings-hub.css";
import "./theme/hub-bulk-actions.css";
import "./theme/stealth-layout.css";
import "./theme/stealth-directory-typography.css";
import "./theme/stealth-directory-chrome.css";
import "./theme/stealth-system-backup.css";
import "./features/profiles/stealth-profile-detail-modal.css";

clearOfflineModeStorage();

initHubUserZoom();
installHubChunkReloadGuard({ currentVersion: packageJson.version });
// Freeze/crash diagnostics readable cross-window (PWA/tab share localStorage).
installHubPerfBlackbox({ code: "P0003" });
setupHubUi();
installStealthDesktopAuthFetchFallback();
syncDocumentTheme(readStoredThemeMode());

const rootEl = document.getElementById("root");
if (!rootEl) {
  throw new Error("#root not found");
}

mountHubApp(rootEl, () => {
  createRoot(rootEl).render(
    <React.StrictMode>
      <AppErrorBoundary>
        <App />
      </AppErrorBoundary>
    </React.StrictMode>
  );
});
