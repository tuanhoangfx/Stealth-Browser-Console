import { matchesDirectoryIdSearch } from "@tool-workspace/hub-ui";
import type { ProfileRow } from "../../types";
import { extractProfileCode } from "../../lib/profile-code";

export { extractProfileCode };

export function profileTextBlob(profile: ProfileRow): string {
  return [profile.name, profile.groupName ?? "", profile.proxy ?? "", profile.startupUrl ?? "", profile.note ?? ""]
    .join("\u0001")
    .toLowerCase();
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
