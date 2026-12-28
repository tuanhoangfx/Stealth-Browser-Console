/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_APP_VERSION?: string;
  readonly VITE_APP_BUILT_AT?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare module "virtual:hub-release-notes" {
  interface HubReleaseNotesPayload {
    generatedAt?: string;
    entries?: ReadonlyArray<{ version?: string; at?: string }>;
  }
  const value: HubReleaseNotesPayload;
  export default value;
}
