"use strict";

/**
 * Resolve and dynamically import workspace scripts/ESM modules from packaged hot-patch
 * (`resources/hot-patch/electron/...`) as cleanly as from `E:\Dev\Tool\P0003-...`.
 */
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const ELECTRON_ROOT = path.resolve(__dirname, "..");

function resolveToolRootCandidates(extraToolRoots = []) {
  return [
    ...extraToolRoots,
    path.resolve(ELECTRON_ROOT, "..", ".."),
    process.env.TOOL_ROOT ? path.resolve(process.env.TOOL_ROOT) : "",
    "E:\\Dev\\Tool",
  ].filter(Boolean);
}

function resolveWorkspaceFilePath(relParts, opts = {}) {
  const parts = Array.isArray(relParts) ? relParts : [String(relParts || "")];
  const extraRoots = Array.isArray(opts.extraRoots) ? opts.extraRoots : [];
  for (const base of resolveToolRootCandidates(extraRoots)) {
    const candidate = path.resolve(base, ...parts);
    try {
      if (fs.existsSync(candidate)) return candidate;
    } catch {
      /* try next candidate */
    }
  }
  return null;
}

async function importWorkspaceModule(relParts, opts = {}) {
  const filePath = resolveWorkspaceFilePath(relParts, opts);
  if (!filePath) return null;
  let url = pathToFileURL(filePath).href;
  if (opts.bustMtime !== false) {
    try {
      const mtime = Math.trunc(fs.statSync(filePath).mtimeMs || 0);
      if (mtime > 0) url = `${url}?mtime=${mtime}`;
    } catch {
      /* ignore stat fallback */
    }
  }
  return import(url);
}

module.exports = {
  resolveWorkspaceFilePath,
  importWorkspaceModule,
};
