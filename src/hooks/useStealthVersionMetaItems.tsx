import { useEffect, useMemo, useState } from "react";
import { buildConsoleVersionMetaItems } from "@tool-workspace/hub-ui";
import { APP_VERSION } from "../lib/app-meta";
import { stealthVersionClockInput } from "../lib/app-release";
import toolManifest from "../../tool.manifest.json";
import { useStealthDesktopUpdate } from "./useStealthDesktopUpdate";

const SEMVER_COLLATOR = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

function pickHigherSemver(a: string, b?: string | null): string {
  const cleanA = String(a || "").replace(/^v/i, "").trim();
  const cleanB = String(b || "").replace(/^v/i, "").trim();
  if (!cleanB) return cleanA;
  if (!cleanA) return cleanB;
  return SEMVER_COLLATOR.compare(cleanB, cleanA) >= 0
    ? cleanB
    : cleanA;
}

/** Version clock + desktop updater folded into the single HubVersionReleaseNotes trigger. */
export function useStealthVersionMetaItems() {
  const manifestVersion = (toolManifest as { version?: string; release?: { version?: string } })?.version ||
    (toolManifest as { release?: { version?: string } })?.release?.version ||
    "";
  const baseVersion = pickHigherSemver(APP_VERSION, manifestVersion);

  const [liveVersion, setLiveVersion] = useState<string>(() => {
    const win = typeof window !== "undefined"
      ? (window as unknown as { __HUB_ELECTRON_VERSION__?: string })
      : null;
    return pickHigherSemver(baseVersion, win?.__HUB_ELECTRON_VERSION__);
  });
  const [livePublishedAt, setLivePublishedAt] = useState<string | undefined>(() => {
    const win = typeof window !== "undefined"
      ? (window as unknown as { __HUB_ELECTRON_VERSION_AT__?: string })
      : null;
    return win?.__HUB_ELECTRON_VERSION_AT__;
  });

  useEffect(() => {
    const syncVersion = () => {
      const win = window as unknown as {
        __HUB_ELECTRON_VERSION__?: string;
        __HUB_ELECTRON_VERSION_AT__?: string;
        stealthApi?: { appInfo?: () => Promise<{ version?: string; versionUpdatedAt?: string }> };
      };
      const metaEl = document.querySelector('meta[name="app-version"]');
      const metaVer = metaEl?.getAttribute("content") || "";
      const metaBuiltAt =
        document.querySelector('meta[name="app-built-at"]')?.getAttribute("content")?.trim() || "";
      const immediate = pickHigherSemver(
        pickHigherSemver(baseVersion, metaVer),
        win.__HUB_ELECTRON_VERSION__,
      );
      setLiveVersion((prev) => {
        const next = pickHigherSemver(prev, immediate);
        return next === prev ? prev : next;
      });
      const immediateAt = [win.__HUB_ELECTRON_VERSION_AT__, metaBuiltAt]
        .filter((s): s is string => Boolean(s && Number.isFinite(Date.parse(s))))
        .sort((a, b) => Date.parse(b) - Date.parse(a))[0];
      if (immediateAt) {
        setLivePublishedAt((prev) =>
          prev && Date.parse(prev) >= Date.parse(immediateAt) ? prev : immediateAt,
        );
      }
      if (typeof win.stealthApi?.appInfo === "function") {
        win.stealthApi
          .appInfo()
          .then((info) => {
            if (info?.version) {
              const best = pickHigherSemver(immediate, info.version);
              win.__HUB_ELECTRON_VERSION__ = best;
              setLiveVersion((prev) => {
                const next = pickHigherSemver(prev, best);
                return next === prev ? prev : next;
              });
            }
            const infoAt = typeof info?.versionUpdatedAt === "string" ? info.versionUpdatedAt.trim() : "";
            if (infoAt && Number.isFinite(Date.parse(infoAt))) {
              win.__HUB_ELECTRON_VERSION_AT__ = infoAt;
              setLivePublishedAt((prev) =>
                prev && Date.parse(prev) >= Date.parse(infoAt) ? prev : infoAt,
              );
            }
          })
          .catch(() => {});
      }
    };
    syncVersion();
    window.addEventListener("hub:electron-dev-ready", syncVersion);
    return () => {
      window.removeEventListener("hub:electron-dev-ready", syncVersion);
    };
  }, [baseVersion]);

  const effectiveVersion = pickHigherSemver(baseVersion, liveVersion);

  const metaItems = useMemo(() => {
    const clock = stealthVersionClockInput(effectiveVersion);
    if (livePublishedAt) {
      clock.changelogPublishedAt = livePublishedAt;
    }
    return buildConsoleVersionMetaItems(effectiveVersion, toolManifest, clock);
  }, [effectiveVersion, livePublishedAt]);
  const desktopUpdate = useStealthDesktopUpdate();
  return { metaItems, desktopUpdate };
}
