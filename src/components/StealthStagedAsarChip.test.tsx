import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  StealthStagedAsarChip,
  resolveStagedAsarBadgeView,
  type StagedAsarPromotionStatus,
} from "./StealthStagedAsarChip";
import { ToastProvider } from "./toast";

describe("StealthStagedAsarChip", () => {
  it("hides chip when staged asar is not pending", () => {
    expect(resolveStagedAsarBadgeView({ restartPendingForStagedAsar: false })).toBeNull();
    const html = renderToStaticMarkup(
      <ToastProvider>
        <StealthStagedAsarChip initialStatus={{ restartPendingForStagedAsar: false }} />
      </ToastProvider>,
    );
    expect(html).toBe("");
  });

  it("renders clickable Restart pill when staged update is pending and headed profiles are idle", () => {
    const status: StagedAsarPromotionStatus = {
      baseAsarVersion: "9.2.628",
      stagedVersion: "9.2.639",
      restartPendingForStagedAsar: true,
      stagedPendingAgeMs: 45 * 60_000,
      activeHeadedCount: 0,
      canSafeRestart: true,
    };
    const badge = resolveStagedAsarBadgeView(status);
    expect(badge?.variant).toBe("ready");
    expect(badge?.clickable).toBe(true);
    expect(badge?.label).toBe("Restart v9.2.639");

    const html = renderToStaticMarkup(
      <ToastProvider>
        <StealthStagedAsarChip initialStatus={status} />
      </ToastProvider>,
    );
    expect(html).toContain('data-staged-asar-chip="ready"');
    expect(html).toContain("Restart v9.2.639");
  });

  it("renders non-blocking Update pending indicator when early/expired with open headed profiles", () => {
    const status: StagedAsarPromotionStatus = {
      baseAsarVersion: "9.2.628",
      stagedVersion: "9.2.639",
      restartPendingForStagedAsar: true,
      stagedPendingAgeMs: 3 * 3600_000,
      stagedPendingEarly: true,
      activeHeadedCount: 4,
      canSafeRestart: false,
    };
    const badge = resolveStagedAsarBadgeView(status);
    expect(badge?.variant).toBe("pending");
    expect(badge?.clickable).toBe(false);
    expect(badge?.label).toBe("Update v9.2.639");

    const html = renderToStaticMarkup(
      <ToastProvider>
        <StealthStagedAsarChip initialStatus={status} />
      </ToastProvider>,
    );
    expect(html).toContain('data-staged-asar-chip="pending"');
    expect(html).toContain("Update v9.2.639");
  });

  it("hides Update pill when hotPatchVersion already equals stagedVersion while headed profiles remain open", () => {
    const status: StagedAsarPromotionStatus = {
      baseAsarVersion: "9.2.675",
      hotPatchVersion: "9.2.684",
      stagedVersion: "9.2.684",
      restartPendingForStagedAsar: true,
      stagedPendingAgeMs: 3 * 3600_000,
      stagedPendingEarly: true,
      activeHeadedCount: 9,
      canSafeRestart: false,
    };
    expect(resolveStagedAsarBadgeView(status)).toBeNull();
    const html = renderToStaticMarkup(
      <ToastProvider>
        <StealthStagedAsarChip initialStatus={status} />
      </ToastProvider>,
    );
    expect(html).toBe("");
  });

  it("shows non-blocking Exe lag pill when installed binary lags active hot-patch version", () => {
    const status: StagedAsarPromotionStatus = {
      baseAsarVersion: "9.2.708",
      hotPatchVersion: "9.2.710",
      stagedVersion: "9.2.710",
      installedExeVersion: "9.2.673.0",
      binaryTargetVersion: "9.2.710",
      binaryVersionLag: true,
      restartPendingForStagedAsar: false,
      activeHeadedCount: 4,
      canSafeRestart: false,
    };
    const badge = resolveStagedAsarBadgeView(status);
    expect(badge?.label).toBe("Exe v9.2.710");
    const html = renderToStaticMarkup(
      <ToastProvider>
        <StealthStagedAsarChip initialStatus={status} />
      </ToastProvider>,
    );
    expect(html).toContain("Exe v9.2.710");
  });
});
