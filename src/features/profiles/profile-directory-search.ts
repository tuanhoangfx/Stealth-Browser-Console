import { matchesDirectoryIdSearch } from "@tool-workspace/hub-ui";
import type { ProfileRow } from "../../types";
import { extractProfileCode } from "../../lib/profile-code";

export { extractProfileCode };

const PROFILE_TEXT_BLOB_CACHE = new WeakMap<
  ProfileRow,
  {
    name: ProfileRow["name"];
    groupName: ProfileRow["groupName"];
    proxy: ProfileRow["proxy"];
    startupUrl: ProfileRow["startupUrl"];
    note: ProfileRow["note"];
    res: string;
  }
>();

export function profileTextBlob(profile: ProfileRow): string {
  const hit = PROFILE_TEXT_BLOB_CACHE.get(profile);
  if (
    hit &&
    hit.name === profile.name &&
    hit.groupName === profile.groupName &&
    hit.proxy === profile.proxy &&
    hit.startupUrl === profile.startupUrl &&
    hit.note === profile.note
  ) {
    return hit.res;
  }
  const res = [profile.name, profile.groupName ?? "", profile.proxy ?? "", profile.startupUrl ?? "", profile.note ?? ""]
    .join("\u0001")
    .toLowerCase();
  PROFILE_TEXT_BLOB_CACHE.set(profile, {
    name: profile.name,
    groupName: profile.groupName,
    proxy: profile.proxy,
    startupUrl: profile.startupUrl,
    note: profile.note,
    res,
  });
  return res;
}

export function extractMultiNumericSearchTerms(term: string): string[] | null {
  const trimmed = term.trim();
  if (!/^(?:#?\d{1,5})(?:[\s,]+#?\d{1,5})+$/.test(trimmed)) return null;
  const seen = new Set<string>();
  for (const raw of trimmed.split(/[\s,]+/)) {
    const clean = raw.startsWith("#") ? raw.slice(1) : raw;
    if (!clean) continue;
    seen.add(clean);
    if (clean.length < 4) seen.add(clean.padStart(4, "0"));
  }
  return seen.size > 0 ? [...seen] : null;
}

export function matchesProfileDirectorySearch(profile: ProfileRow, searchTerm: string): boolean {
  const idText = extractProfileCode(profile.name, profile.id);
  const multiTokens = extractMultiNumericSearchTerms(searchTerm);
  if (multiTokens !== null) {
    return multiTokens.some((tok) => idText === tok || idText.includes(tok));
  }
  return matchesDirectoryIdSearch(
    { idText, textBlob: profileTextBlob(profile) },
    searchTerm,
    { mixedRequiresWhitespace: true },
  );
}
