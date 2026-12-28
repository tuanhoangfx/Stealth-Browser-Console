import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  HubAppLogProvider,
  HubToolLoadingProvider,
  HubToastShell,
  hideBootLoader,
  useHubActiveScreenSync,
} from "@tool-workspace/hub-ui";
import { ToastContainer, ToastProvider } from "./components/toast";
import { StealthAppShell } from "./components/StealthAppShell";
import { AuthSessionProvider } from "./features/auth/AuthSessionProvider";
import { RunLogsProvider } from "./features/runtime/RunLogsContext";
import type { StealthAndroidTab } from "./lib/stealth-android-tab";
import type { StealthScreen } from "./lib/stealth-screen";
import type { StealthSystemTab } from "./lib/stealth-system-tab";
import type { StealthWorkflowTab } from "./lib/stealth-workflow-tab";
import { resolveStealthActiveScreenId } from "./lib/stealth-active-screen";
import { migrateStealthAppUrl, readStealthAppUrl, writeStealthAppUrl } from "./lib/stealth-app-url";
import { StealthAppProviders } from "./providers/StealthAppProviders";
import { prefetchSystemChunks, prefetchWorkflowChunks } from "./lib/prefetch-workflow-chunks";
import { STEALTH_BRAND_ICON, STEALTH_PRODUCT } from "./lib/stealth-product";
import { StoreExtensionUpdatePrompt } from "./features/system/extensions/StoreExtensionUpdatePrompt";
import { StealthLifecycleLogBoot } from "./features/system/StealthLifecycleLogBoot";

export function App() {
  return (
    <HubToolLoadingProvider
      toolCode={STEALTH_PRODUCT.code}
      toolName={STEALTH_PRODUCT.name}
      iconSrc={STEALTH_BRAND_ICON}
    >
      <HubToastShell>
        <ToastProvider>
          <RunLogsProvider>
            <AuthSessionProvider>
              <StealthAppRoot />
            </AuthSessionProvider>
          </RunLogsProvider>
          <ToastContainer />
          <StoreExtensionUpdatePrompt />
        </ToastProvider>
      </HubToastShell>
    </HubToolLoadingProvider>
  );
}

function StealthAppRoot() {
  const [bootUrl] = useState(() => migrateStealthAppUrl());
  const [view, setView] = useState<StealthScreen>(() => bootUrl.screen);
  const [androidTab, setAndroidTab] = useState<StealthAndroidTab>(() => bootUrl.androidTab);
  const [systemTab, setSystemTab] = useState<StealthSystemTab>(() => bootUrl.systemTab);
  const [workflowTab, setWorkflowTab] = useState<StealthWorkflowTab>(() => bootUrl.workflowTab);
  const [visited, setVisited] = useState<Set<StealthScreen>>(
    () => new Set<StealthScreen>([bootUrl.screen]),
  );
  const mainRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    hideBootLoader();
  }, []);

  useEffect(() => {
    const idleId = window.setTimeout(() => {
      prefetchWorkflowChunks();
      prefetchSystemChunks();
    }, 2500);
    return () => window.clearTimeout(idleId);
  }, []);

  useEffect(() => {
    const onPop = () => {
      const next = readStealthAppUrl();
      setView(next.screen);
      setAndroidTab(next.androidTab);
      setSystemTab(next.systemTab);
      setWorkflowTab(next.workflowTab);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    writeStealthAppUrl({ screen: view, androidTab, systemTab, workflowTab });
  }, [androidTab, systemTab, view, workflowTab]);

  useLayoutEffect(() => {
    setVisited((prev) => {
      if (prev.has(view)) return prev;
      return new Set(prev).add(view);
    });
  }, [view]);

  useLayoutEffect(() => {
    const main = mainRef.current;
    if (main) {
      main.scrollTop = 0;
      main.scrollLeft = 0;
    }
  }, [view]);

  useHubActiveScreenSync(
    view,
    view === "android"
      ? androidTab
      : view === "system"
        ? systemTab
        : view === "workflow"
          ? workflowTab
          : null,
  );
  const activeScreenId = resolveStealthActiveScreenId(view, { androidTab, systemTab, workflowTab });
  const effectiveVisited = useMemo(() => new Set(visited).add(view), [visited, view]);
  const logPersistKey = "P0003:anon";

  return (
    <HubAppLogProvider
      persistKey={logPersistKey}
      activeScreen={activeScreenId}
      bootLog={{ scope: "Stealth", message: "Stealth Browser Console started", screen: "profiles" }}
    >
      <StealthLifecycleLogBoot />
      <StealthAppProviders
        view={view}
        setView={setView}
        androidTab={androidTab}
        setAndroidTab={setAndroidTab}
        workflowTab={workflowTab}
        setWorkflowTab={setWorkflowTab}
        visited={effectiveVisited}
      >
        <StealthAppShell
          visited={effectiveVisited}
          mainRef={mainRef}
          androidTab={androidTab}
          onAndroidTabChange={setAndroidTab}
          systemTab={systemTab}
          onSystemTabChange={setSystemTab}
          workflowTab={workflowTab}
          onWorkflowTabChange={setWorkflowTab}
        />
      </StealthAppProviders>
    </HubAppLogProvider>
  );
}
