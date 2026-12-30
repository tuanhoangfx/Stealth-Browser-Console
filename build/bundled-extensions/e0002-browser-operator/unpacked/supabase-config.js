/**
 * Dual Supabase planes for E0002 Browser Operator (same SSOT as P0020 / P0004 / E0001):
 * - Identity (Tool Hub P0004) — Hub user directory, role, profile & password recovery
 * - Data (Data Box P0020) — user-scoped `twofa_accounts` RLS (`auth.uid() = user_id`)
 */

/** Tool Hub identity — Lenovo `hub-api` (sync with P0004 / `.env.shared` HUB_SUPABASE_*). */
export const E0002_IDENTITY_SUPABASE_URL = "https://hub-api.infi28.com";
export const E0002_IDENTITY_SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsImlhdCI6MTc4MzYxOTY3NiwiZXhwIjoyMDk4OTc5Njc2LCJyb2xlIjoiYW5vbiJ9.RFnTkDdTay00QnuIgHwv334Br8BtbQliQJEl89OLgwg";

/** Data Box P0020 — `twofa_accounts` vault & user-scoped RLS. */
export const E0002_DATA_SUPABASE_URL = "https://sb-api.infi28.com";
export const E0002_DATA_SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsImlhdCI6MTc4MzYxOTY3NiwiZXhwIjoyMDk4OTc5Njc2LCJyb2xlIjoiYW5vbiJ9.RFnTkDdTay00QnuIgHwv334Br8BtbQliQJEl89OLgwg";

export const STORAGE_E0002_DATA_AUTH = "e0002-databox-auth-v1";
export const STORAGE_E0002_HUB_IDENTITY = "e0002-hub-identity-v1";
export const STORAGE_E0002_DETECTED_PROFILE = "e0002-detected-profile-v1";
export const STORAGE_E0002_NEWTAB_MODE = "e0002-newtab-mode-v1";
