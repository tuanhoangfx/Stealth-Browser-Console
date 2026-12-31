/**
 * E0002 Universal Service Catalog & Domain -> P0020 `twofa_accounts.service` Resolver SSOT.
 *
 * Maps active browser URLs/domains to canonical P0020 services (`Grok`, `Cursor`, `ElevenLabs`,
 * `ChatGPT`, `Claude`, `Gmail` / Google SSO apps, `Outlook` / M365, `Facebook`, `Instagram`,
 * `Threads`, `TikTok`, `CapCut`, `Canva`, `Muse`, `Perplexity`, `GitHub`, `Discord`, `Adobe`, etc.),
 * plus dynamic registrable-domain fallback for any of the 140+ services stored in P0020.
 *
 * Strictly enforces Standing Order §8:
 * - Only Google ecosystem services (`Gmail`, `Google One`, `Google Cloud`, `Google Flow`, `YouTube` @gmail.com)
 *   share Gmail master credentials.
 * - Independent platforms (`Cursor`, `ChatGPT`, `Claude`, `ElevenLabs`, `Grok`, `CapCut`, etc.)
 *   NEVER conflate or overwrite their platform password with a Gmail password.
 */

export const SERVICE_CATALOG = Object.freeze([
  {
    service: "Grok",
    aliases: ["Grok", "SuperGrok", "xAI"],
    accent: "#fb923c",
    badgeBg: "rgba(251,146,60,0.18)",
    badgeColor: "#fdba74",
    loginUrl: "https://accounts.x.ai/sign-in?redirect=grok-com&return_to=%2F",
    hosts: ["accounts.x.ai", "grok.com", "www.grok.com"],
    authHosts: ["accounts.x.ai"],
    authPathRe: /^\/(?:sign-in|sign-up|login|auth|verify)/i,
    alwaysMount: (h) => h === "accounts.x.ai" || h === "grok.com" || h === "www.grok.com",
    authedSurface: (h) => h === "grok.com" || h === "www.grok.com",
    compactOnAuthedChat: (h, p) =>
      (h === "grok.com" || h === "www.grok.com") && !/^\/(?:settings|billing|account)(\/|$)/i.test(p),
    twoStepEmailFirst: true,
    otpRegex: /x\.ai|grok|verification|code|sign in|one-time/i,
  },
  {
    service: "Cursor",
    aliases: ["Cursor"],
    accent: "#38bdf8",
    badgeBg: "rgba(56,189,248,0.18)",
    badgeColor: "#7dd3fc",
    loginUrl: "https://cursor.com/api/auth/login",
    hosts: ["authenticator.cursor.sh", "cursor.com", "www.cursor.com"],
    authHosts: ["authenticator.cursor.sh"],
    authPathRe: /^\/(?:api\/auth\/|login|sign-in|magic-code)/i,
    alwaysMount: (h, p) =>
      h === "authenticator.cursor.sh" ||
      p.startsWith("/dashboard") ||
      p.startsWith("/settings") ||
      p.startsWith("/agents") ||
      p.startsWith("/api/auth"),
    authedSurface: (h, p) =>
      (h === "cursor.com" || h.endsWith(".cursor.com")) &&
      (p.startsWith("/dashboard") || p.startsWith("/settings") || p.startsWith("/agents")),
    supportsGoogleOAuth: true,
    twoStepEmailFirst: true,
    otpRegex: /cursor|workos|code|verify|sign in/i,
  },
  {
    service: "ElevenLabs",
    aliases: ["ElevenLabs"],
    accent: "#c084fc",
    badgeBg: "rgba(192,132,252,0.18)",
    badgeColor: "#e9d5ff",
    loginUrl: "https://elevenlabs.io/app/sign-in",
    hosts: ["elevenlabs.io", "www.elevenlabs.io"],
    authHosts: [],
    authPathRe: /^\/(?:app\/)?(?:sign-in|sign-up|login|verify|reset)/i,
    excludePathRe: /^\/(?:app\/)?(?:checkout|payment)/i,
    alwaysMount: (_h, p) =>
      !/^\/(?:app\/)?(?:checkout|payment)/i.test(p) &&
      /^\/(?:app\/)?(?:sign-in|sign-up|login|home|subscription|settings|speech-synthesis)/i.test(p),
    authedSurface: (_h, p) => /^\/app\/(?:home|subscription|settings|speech-synthesis)/i.test(p),
    twoStepEmailFirst: false,
    otpRegex: /elevenlabs|verification|code|sign in|otp/i,
  },
  {
    service: "ChatGPT",
    aliases: ["ChatGPT", "OpenAI"],
    accent: "#10b981",
    badgeBg: "rgba(16,185,129,0.18)",
    badgeColor: "#6ee7b7",
    loginUrl: "https://chatgpt.com/auth/login",
    hosts: ["auth.openai.com", "auth0.openai.com", "chatgpt.com", "www.chatgpt.com", "platform.openai.com"],
    authHosts: ["auth.openai.com", "auth0.openai.com"],
    authPathRe: /^\/(?:auth\/|u\/login|login|authorize|log-in|email-verification)/i,
    excludePathRe: /^\/(?:checkout\/|veterans-claim)/i,
    alwaysMount: (h, p) =>
      h === "auth.openai.com" ||
      h === "auth0.openai.com" ||
      h === "chatgpt.com" ||
      h === "www.chatgpt.com" ||
      /^\/(?:checkout\/|veterans-claim)/i.test(p),
    authedSurface: (h, p) =>
      (h === "chatgpt.com" || h === "www.chatgpt.com") &&
      !/^\/(?:auth|checkout|veterans-claim)(\/|$)/i.test(p),
    compactOnAuthedChat: (h, p) =>
      (h === "chatgpt.com" || h === "www.chatgpt.com") &&
      !/^\/(?:auth|settings)(\/|$)/i.test(p),
    twoStepEmailFirst: true,
    otpRegex: /openai|chatgpt|verification|log-in code|temporary|code/i,
  },
  {
    service: "Claude",
    aliases: ["Claude", "Anthropic"],
    accent: "#f59e0b",
    badgeBg: "rgba(245,158,11,0.18)",
    badgeColor: "#fcd34d",
    loginUrl: "https://claude.ai/login",
    hosts: ["claude.ai", "www.claude.ai", "console.anthropic.com"],
    authHosts: [],
    authPathRe: /^\/(?:login|sign-in|magic-link|verify)/i,
    alwaysMount: (h, p) =>
      h === "claude.ai" || h === "www.claude.ai" || /^\/(?:login|sign-in|magic-link)/i.test(p),
    authedSurface: (h, p) =>
      (h === "claude.ai" || h === "www.claude.ai") &&
      !/^\/(?:login|sign-in|magic-link|verify)(\/|$)/i.test(p),
    compactOnAuthedChat: (h, p) =>
      (h === "claude.ai" || h === "www.claude.ai") &&
      !/^\/(?:login|sign-in|magic-link|settings)(\/|$)/i.test(p),
    twoStepEmailFirst: true,
    otpRegex: /anthropic|claude|verification|login|sign in|code/i,
  },
  {
    service: "Gmail",
    aliases: ["Gmail", "Acc Gmail", "Google One", "Google Flow", "Google Cloud", "YouTube"],
    googleEcosystem: true,
    accent: "#ef4444",
    badgeBg: "rgba(239,68,68,0.18)",
    badgeColor: "#fca5a5",
    loginUrl: "https://accounts.google.com/",
    hosts: [
      "accounts.google.com",
      "myaccount.google.com",
      "mail.google.com",
      "one.google.com",
      "families.google.com",
      "flow.google.com",
      "labs.google",
      "aistudio.google.com",
      "gemini.google.com",
      "console.cloud.google.com",
      "cloud.google.com",
      "docs.google.com",
      "drive.google.com",
      "calendar.google.com",
      "play.google.com",
      "ads.google.com",
      "workspace.google.com",
      "youtube.com",
      "www.youtube.com",
      "studio.youtube.com",
    ],
    preferredServiceByHost: (h) => {
      if (h === "one.google.com" || h === "families.google.com") return ["Google One", "Gmail"];
      if (h === "youtube.com" || h === "www.youtube.com" || h === "studio.youtube.com") {
        return ["YouTube", "Gmail"];
      }
      if (h === "flow.google.com" || h === "labs.google") return ["Google Flow", "Google One", "Gmail"];
      if (h === "console.cloud.google.com" || h === "cloud.google.com") return ["Google Cloud", "Gmail"];
      if (h === "mail.google.com" || h === "accounts.google.com") return ["Gmail", "Acc Gmail", "Google One"];
      return ["Gmail", "Acc Gmail", "Google One"];
    },
    authHosts: ["accounts.google.com"],
    authPathRe: /^\/(?:v3\/signin|signin|ServiceLogin|AccountChooser|challenge)/i,
    alwaysMount: (h) => h === "accounts.google.com",
    authedSurface: (h, p) =>
      h !== "accounts.google.com" &&
      !/^\/(?:ServiceLogin|signin|v3\/signin|AccountChooser|challenge)/i.test(p || "/"),
    twoStepEmailFirst: true,
    otpRegex: /google|gmail|verification|security code/i,
  },
  {
    service: "Outlook",
    aliases: ["Outlook", "Hotmail", "Microsoft 365", "M365"],
    accent: "#3b82f6",
    badgeBg: "rgba(59,130,246,0.18)",
    badgeColor: "#93c5fd",
    loginUrl: "https://login.live.com/",
    hosts: [
      "login.live.com",
      "account.live.com",
      "login.microsoftonline.com",
      "account.microsoft.com",
      "outlook.live.com",
      "outlook.office.com",
    ],
    authHosts: ["login.live.com", "login.microsoftonline.com"],
    authPathRe: /^\/(?:login|oauth20|ppsecure|proofs)/i,
    alwaysMount: (h) => h === "login.live.com" || h === "login.microsoftonline.com",
    twoStepEmailFirst: true,
    otpRegex: /microsoft|outlook|security code|single-use code|account team/i,
  },
  {
    service: "Facebook",
    aliases: ["Facebook", "Meta"],
    accent: "#2563eb",
    badgeBg: "rgba(37,99,235,0.2)",
    badgeColor: "#93c5fd",
    loginUrl: "https://www.facebook.com/login",
    hosts: ["facebook.com", "www.facebook.com", "m.facebook.com", "mbasic.facebook.com"],
    authHosts: [],
    authPathRe: /^\/(?:login|checkpoint|two_step_verification|auth_platform|recover|security_check)/i,
    otpRegex: /facebook|meta|confirmation|security|code/i,
  },
  {
    service: "Instagram",
    aliases: ["Instagram"],
    accent: "#ec4899",
    badgeBg: "rgba(236,72,153,0.18)",
    badgeColor: "#f9a8d4",
    loginUrl: "https://www.instagram.com/accounts/login/",
    hosts: ["instagram.com", "www.instagram.com"],
    authHosts: [],
    authPathRe: /^\/(?:accounts\/login|challenge|two_factor)/i,
    otpRegex: /instagram|security code|confirmation|verify/i,
  },
  {
    service: "Threads",
    aliases: ["Threads"],
    accent: "#a1a1aa",
    badgeBg: "rgba(161,161,170,0.18)",
    badgeColor: "#e4e4e7",
    loginUrl: "https://www.threads.com/login",
    hosts: ["threads.com", "www.threads.com", "threads.net", "www.threads.net"],
    authHosts: [],
    authPathRe: /^\/login/i,
    otpRegex: /threads|instagram|code/i,
  },
  {
    service: "TikTok",
    aliases: ["TikTok"],
    accent: "#14b8a6",
    badgeBg: "rgba(20,184,166,0.18)",
    badgeColor: "#5eead4",
    loginUrl: "https://www.tiktok.com/login/phone-or-email/email",
    hosts: ["tiktok.com", "www.tiktok.com"],
    authHosts: [],
    authPathRe: /^\/login/i,
    otpRegex: /tiktok|verification|code/i,
  },
  {
    service: "CapCut",
    aliases: ["CapCut"],
    accent: "#06b6d4",
    badgeBg: "rgba(6,182,212,0.18)",
    badgeColor: "#67e8f9",
    loginUrl: "https://www.capcut.com/login",
    hosts: ["capcut.com", "www.capcut.com"],
    authHosts: [],
    authPathRe: /^\/(?:login|sign-in|signup)/i,
    alwaysMount: (_h, p) =>
      /^\/(?:login|sign-in|signup|my-edit|workspace|editor|ai-tools|settings)/i.test(p),
    authedSurface: (_h, p) => /^\/(?:my-edit|workspace|editor|home|settings|profile)/i.test(p),
    compactOnAuthedChat: (_h, p) => /^\/(?:my-edit|workspace|editor|ai-tools)/i.test(p),
    twoStepEmailFirst: true,
    otpRegex: /capcut|verification|code/i,
  },
  {
    service: "Canva",
    aliases: ["Canva"],
    accent: "#8b5cf6",
    badgeBg: "rgba(139,92,246,0.18)",
    badgeColor: "#c4b5fd",
    loginUrl: "https://www.canva.com/login",
    hosts: ["canva.com", "www.canva.com"],
    authHosts: [],
    authPathRe: /^\/(?:login|signup)/i,
    alwaysMount: (_h, p) => /^\/(?:login|signup|settings|projects|folder|design)/i.test(p) || p === "/",
    authedSurface: (_h, p) => !/^\/(?:login|signup)(\/|$)/i.test(p) && (p === "/" || /^\/(?:settings|folder|projects|design)/i.test(p)),
    compactOnAuthedChat: (_h, p) => !/^\/(?:login|signup|settings)(\/|$)/i.test(p),
    supportsGoogleOAuth: true,
    twoStepEmailFirst: true,
    otpRegex: /canva|code|login|verify/i,
  },
  {
    service: "Muse",
    aliases: ["Muse", "Muse AI"],
    accent: "#6366f1",
    badgeBg: "rgba(99,102,241,0.18)",
    badgeColor: "#a5b4fc",
    loginUrl: "https://muse.ai/login",
    hosts: ["muse.ai", "www.muse.ai"],
    authHosts: [],
    authPathRe: /^\/(?:login|auth|sign-in)/i,
    otpRegex: /muse|verification|code|login/i,
  },
  {
    service: "Perplexity",
    aliases: ["Perplexity"],
    accent: "#2dd4bf",
    badgeBg: "rgba(45,212,191,0.18)",
    badgeColor: "#99f6e4",
    loginUrl: "https://www.perplexity.ai/",
    hosts: ["perplexity.ai", "www.perplexity.ai"],
    authHosts: [],
    authPathRe: /^\/(?:api\/auth|login|signin)/i,
    alwaysMount: (_h, p) => /^\/(?:login|signin|api\/auth|settings|pro|library)/i.test(p) || p === "/",
    authedSurface: (_h, p) => !/^\/(?:api\/auth|login|signin)(\/|$)/i.test(p),
    compactOnAuthedChat: (_h, p) => !/^\/(?:login|signin|api\/auth|settings)(\/|$)/i.test(p),
    twoStepEmailFirst: true,
    otpRegex: /perplexity|sign in|code|verification/i,
  },
  {
    service: "GitHub",
    aliases: ["GitHub", "GitHub Copilot"],
    accent: "#94a3b8",
    badgeBg: "rgba(148,163,184,0.18)",
    badgeColor: "#e2e8f0",
    loginUrl: "https://github.com/login",
    hosts: ["github.com"],
    authHosts: [],
    authPathRe: /^\/(?:login|sessions\/two-factor|sessions\/verified-device)/i,
    otpRegex: /github|verification|device|authentication/i,
  },
  {
    service: "Discord",
    aliases: ["Discord"],
    accent: "#818cf8",
    badgeBg: "rgba(129,140,248,0.18)",
    badgeColor: "#c7d2fe",
    loginUrl: "https://discord.com/login",
    hosts: ["discord.com"],
    authHosts: [],
    authPathRe: /^\/(?:login|register)/i,
    otpRegex: /discord|verify|login/i,
  },
  {
    service: "Adobe",
    aliases: ["Adobe", "Adobe Stock"],
    accent: "#f87171",
    badgeBg: "rgba(248,113,113,0.18)",
    badgeColor: "#fecaca",
    loginUrl: "https://auth.services.adobe.com/",
    hosts: ["auth.services.adobe.com", "account.adobe.com", "adobe.com", "www.adobe.com"],
    authHosts: ["auth.services.adobe.com"],
    authPathRe: /^\/(?:en_US\/|signin|login)/i,
    otpRegex: /adobe|verification|code/i,
  },
  {
    service: "Twitter (X)",
    aliases: ["Twitter (X)", "X", "Twitter"],
    accent: "#e2e8f0",
    badgeBg: "rgba(226,232,240,0.16)",
    badgeColor: "#f8fafc",
    loginUrl: "https://x.com/i/flow/login",
    hosts: ["x.com", "www.x.com", "twitter.com", "www.twitter.com"],
    authHosts: [],
    authPathRe: /^\/(?:i\/flow\/login|login|account\/access)/i,
    otpRegex: /x\.com|twitter|confirmation|verification|code/i,
  },
  {
    service: "Netflix",
    aliases: ["Netflix"],
    accent: "#ef4444",
    badgeBg: "rgba(239,68,68,0.18)",
    badgeColor: "#fca5a5",
    loginUrl: "https://www.netflix.com/login",
    hosts: ["netflix.com", "www.netflix.com"],
    authHosts: [],
    authPathRe: /^\/login/i,
    otpRegex: /netflix|code|sign-in/i,
  },
  {
    service: "Suno",
    aliases: ["Suno"],
    accent: "#fbbf24",
    badgeBg: "rgba(251,191,36,0.18)",
    badgeColor: "#fde68a",
    loginUrl: "https://suno.com/",
    hosts: ["suno.com", "www.suno.com", "clerk.suno.com"],
    authHosts: ["clerk.suno.com"],
    authPathRe: /^\/(?:sign-in|login)/i,
    authedSurface: (h, p) => (h === "suno.com" || h === "www.suno.com") && /^\/(?:create|me|account|subscription)/i.test(p),
    otpRegex: /suno|verification|code/i,
  },
  {
    service: "HeyGen",
    aliases: ["HeyGen"],
    accent: "#a78bfa",
    badgeBg: "rgba(167,139,250,0.18)",
    badgeColor: "#ddd6fe",
    loginUrl: "https://app.heygen.com/login",
    hosts: ["app.heygen.com", "heygen.com", "www.heygen.com"],
    authHosts: [],
    authPathRe: /^\/(?:login|sign-in)/i,
    authedSurface: (h, p) => h === "app.heygen.com" && !/^\/(?:login|sign-in)(\/|$)/i.test(p),
    otpRegex: /heygen|verification|code/i,
  },
  {
    service: "Runway",
    aliases: ["Runway"],
    accent: "#34d399",
    badgeBg: "rgba(52,211,153,0.18)",
    badgeColor: "#a7f3d0",
    loginUrl: "https://app.runwayml.com/login",
    hosts: ["app.runwayml.com", "runwayml.com"],
    authHosts: [],
    authPathRe: /^\/login/i,
    authedSurface: (h, p) => h === "app.runwayml.com" && !/^\/login(\/|$)/i.test(p),
    otpRegex: /runway|verification|code/i,
  },
  {
    service: "Kling",
    aliases: ["Kling"],
    accent: "#38bdf8",
    badgeBg: "rgba(56,189,248,0.18)",
    badgeColor: "#bae6fd",
    loginUrl: "https://app.klingai.com/",
    hosts: ["klingai.com", "app.klingai.com", "www.klingai.com"],
    authHosts: [],
    authPathRe: /^\/(?:login|sign-in)/i,
    authedSurface: (h, p) => (h === "app.klingai.com" || h === "klingai.com") && !/^\/(?:login|sign-in)(\/|$)/i.test(p),
    otpRegex: /kling|verification|code/i,
  },
  {
    service: "Higgsfield",
    aliases: ["Higgsfield"],
    accent: "#f472b6",
    badgeBg: "rgba(244,114,182,0.18)",
    badgeColor: "#fbcfe8",
    loginUrl: "https://higgsfield.ai/",
    hosts: ["higgsfield.ai", "www.higgsfield.ai"],
    authHosts: [],
    authPathRe: /^\/(?:login|sign-in|auth)/i,
    otpRegex: /higgsfield|verification|code/i,
  },
  {
    service: "Sync.so",
    aliases: ["Sync.so"],
    accent: "#60a5fa",
    badgeBg: "rgba(96,165,250,0.18)",
    badgeColor: "#bfdbfe",
    loginUrl: "https://sync.so/login",
    hosts: ["sync.so", "app.sync.so", "www.sync.so"],
    authHosts: [],
    authPathRe: /^\/(?:login|sign-in)/i,
    otpRegex: /sync|verification|code/i,
  },
  {
    service: "Topview",
    aliases: ["Topview"],
    accent: "#818cf8",
    badgeBg: "rgba(129,140,248,0.18)",
    badgeColor: "#c7d2fe",
    loginUrl: "https://www.topview.ai/",
    hosts: ["topview.ai", "www.topview.ai"],
    authHosts: [],
    authPathRe: /^\/(?:login|sign-in)/i,
    otpRegex: /topview|verification|code/i,
  },
  {
    service: "Freepik",
    aliases: ["Freepik"],
    accent: "#3b82f6",
    badgeBg: "rgba(59,130,246,0.18)",
    badgeColor: "#93c5fd",
    loginUrl: "https://www.freepik.com/log-in-client",
    hosts: ["freepik.com", "www.freepik.com", "id.freepikcompany.com"],
    authHosts: ["id.freepikcompany.com"],
    authPathRe: /^\/(?:log-in|login)/i,
    otpRegex: /freepik|verification|code/i,
  },
  {
    service: "Leonardo AI",
    aliases: ["Leonardo AI", "Leonardo"],
    accent: "#c084fc",
    badgeBg: "rgba(192,132,252,0.18)",
    badgeColor: "#e9d5ff",
    loginUrl: "https://app.leonardo.ai/auth/login",
    hosts: ["app.leonardo.ai", "leonardo.ai"],
    authHosts: [],
    authPathRe: /^\/auth\/login/i,
    otpRegex: /leonardo|verification|code/i,
  },
  {
    service: "Notion",
    aliases: ["Notion"],
    accent: "#e4e4e7",
    badgeBg: "rgba(228,228,231,0.16)",
    badgeColor: "#f4f4f5",
    loginUrl: "https://www.notion.so/login",
    hosts: ["notion.so", "www.notion.so"],
    authHosts: [],
    authPathRe: /^\/login/i,
    otpRegex: /notion|login code|temporary|verification/i,
  },
  {
    service: "Obsidian",
    aliases: ["Obsidian"],
    accent: "#a855f7",
    badgeBg: "rgba(168,85,247,0.18)",
    badgeColor: "#d8b4fe",
    loginUrl: "https://obsidian.md/account",
    hosts: ["obsidian.md", "www.obsidian.md"],
    authHosts: [],
    authPathRe: /^\/account/i,
    otpRegex: /obsidian|verification|code/i,
  },
  {
    service: "Manus",
    aliases: ["Manus"],
    accent: "#38bdf8",
    badgeBg: "rgba(56,189,248,0.18)",
    badgeColor: "#bae6fd",
    loginUrl: "https://manus.im/login",
    hosts: ["manus.im", "www.manus.im"],
    authHosts: [],
    authPathRe: /^\/(?:login|sign-in)/i,
    otpRegex: /manus|verification|code/i,
  },
  {
    service: "Windsurf",
    aliases: ["Windsurf", "Codeium"],
    accent: "#2dd4bf",
    badgeBg: "rgba(45,212,191,0.18)",
    badgeColor: "#99f6e4",
    loginUrl: "https://windsurf.com/account/login",
    hosts: ["windsurf.com", "www.windsurf.com", "codeium.com"],
    authHosts: [],
    authPathRe: /^\/(?:account\/login|profile\/login|login)/i,
    otpRegex: /windsurf|codeium|verification|code/i,
  },
  {
    service: "Airwallex",
    aliases: ["Airwallex"],
    accent: "#10b981",
    badgeBg: "rgba(16,185,129,0.18)",
    badgeColor: "#6ee7b7",
    loginUrl: "https://www.airwallex.com/app/login",
    hosts: ["airwallex.com", "www.airwallex.com", "demo.airwallex.com", "sandbox.airwallex.com"],
    authHosts: [],
    authPathRe: /^\/(?:app\/login|app\/signup|login|signup)/i,
    otpRegex: /airwallex|verification|security code/i,
  },
  {
    service: "Kalodata",
    aliases: ["Kalodata", "Kalowave"],
    accent: "#3b82f6",
    badgeBg: "rgba(59,130,246,0.18)",
    badgeColor: "#93c5fd",
    loginUrl: "https://www.kalodata.com/login",
    hosts: ["kalodata.com", "www.kalodata.com", "app.kalodata.com", "kalowave.com", "boost.kalowave.com"],
    authHosts: [],
    authPathRe: /^\/(?:login|sign-in|signin|register|auth|verify)/i,
    alwaysMount: (_h, p) =>
      /^\/(?:login|sign-in|signin|register|auth|explore|dashboard|product|shop|creator|video|live|analytics|settings|member|billing|pricing)/i.test(
        p || "/",
      ),
    authedSurface: (_h, p) => !/^\/(?:login|sign-in|signin|register|auth)(\/|$)/i.test(p || "/"),
    supportsGoogleOAuth: true,
    twoStepEmailFirst: false,
    otpRegex: /kalodata|kalowave|verification|verify|code|mã\s*xác/i,
  },
  {
    service: "Infi Mail",
    aliases: ["Infi Mail"],
    accent: "#6366f1",
    badgeBg: "rgba(99,102,241,0.18)",
    badgeColor: "#a5b4fc",
    loginUrl: "https://mail.infi28.com/",
    hosts: ["mail.infi28.com", "mail.elixcard.com"],
    authHosts: ["mail.infi28.com", "mail.elixcard.com"],
    authPathRe: /^\//i,
    otpRegex: /verification|code|otp/i,
  },
  {
    service: "U-NEXT",
    aliases: ["U-NEXT", "Unext"],
    accent: "#38bdf8",
    badgeBg: "rgba(56,189,248,0.18)",
    badgeColor: "#7dd3fc",
    loginUrl: "https://account.unext.jp/account/input/LPFS0003",
    hosts: [
      "video.unext.jp",
      "www.video.unext.jp",
      "account.unext.jp",
      "myaccount.unext.jp",
      "support.unext.jp",
      "id.unext.jp",
      "registration.unext.jp",
    ],
    authHosts: ["account.unext.jp", "id.unext.jp", "registration.unext.jp"],
    authPathRe: /^\/(?:account|login|sign-in|registration)/i,
    alwaysMount: (h, p) =>
      h === "account.unext.jp" ||
      h === "myaccount.unext.jp" ||
      h === "support.unext.jp" ||
      /^\/(?:login|account|mypage|settings|service)/i.test(p),
    authedSurface: (h, p) =>
      ((h === "video.unext.jp" || h === "www.video.unext.jp") && !/^\/(?:lp\/|login)/i.test(p)) ||
      h === "myaccount.unext.jp" ||
      (h === "support.unext.jp" && /^\/service/i.test(p)),
    compactOnAuthedChat: (h, p) =>
      (h === "video.unext.jp" || h === "www.video.unext.jp") && !/^\/(?:mypage|settings)/i.test(p),
    otpRegex: /u-?next|verification|認証|code/i,
  },
  {
    service: "Meitu",
    aliases: ["Meitu", "Meitu VIP", "Meitu VIP+", "Wink"],
    accent: "#f472b6",
    badgeBg: "rgba(244,114,182,0.18)",
    badgeColor: "#fbcfe8",
    loginUrl: "https://account.meitu.com/",
    hosts: ["meitu.com", "www.meitu.com", "account.meitu.com", "xiuxiu.meitu.com", "design.meitu.com", "wink.meitu.com"],
    authHosts: ["account.meitu.com"],
    authPathRe: /^\/(?:login|sign-in|auth)/i,
    alwaysMount: (h, p) =>
      h === "account.meitu.com" ||
      h === "xiuxiu.meitu.com" ||
      h === "design.meitu.com" ||
      /^\/(?:login|sign-in|auth|vip|member|account)/i.test(p),
    authedSurface: (h, p) =>
      (h === "account.meitu.com" ||
        h === "xiuxiu.meitu.com" ||
        h === "design.meitu.com" ||
        h === "wink.meitu.com") &&
      !/^\/(?:login|sign-in|auth)(\/|$)/i.test(p),
    otpRegex: /meitu|wink|美图|verification|code/i,
  },
  {
    service: "NordVPN",
    aliases: ["NordVPN", "Nord", "NordAccount"],
    accent: "#60a5fa",
    badgeBg: "rgba(96,165,250,0.18)",
    badgeColor: "#bfdbfe",
    loginUrl: "https://nordaccount.com/login/",
    hosts: ["nordaccount.com", "my.nordaccount.com", "nordvpn.com", "www.nordvpn.com"],
    authHosts: ["nordaccount.com"],
    authPathRe: /^\/(?:login|sign-in|oauth)/i,
    alwaysMount: (h, p) =>
      h === "nordaccount.com" ||
      h === "my.nordaccount.com" ||
      /^\/(?:login|sign-in|oauth|dashboard|billing)/i.test(p),
    authedSurface: (h, p) =>
      h === "my.nordaccount.com" && !/^\/(?:login|sign-in|oauth)(\/|$)/i.test(p),
    twoStepEmailFirst: true,
    otpRegex: /nord(?:vpn|account)|verification|code/i,
  },
  {
    service: "Surfshark",
    aliases: ["Surfshark", "Surfshark VPN"],
    accent: "#2dd4bf",
    badgeBg: "rgba(45,212,191,0.18)",
    badgeColor: "#99f6e4",
    loginUrl: "https://my.surfshark.com/auth/login",
    hosts: ["surfshark.com", "www.surfshark.com", "my.surfshark.com"],
    authHosts: [],
    authPathRe: /^\/(?:auth\/login|login|sign-in)/i,
    alwaysMount: (h, p) => h === "my.surfshark.com" || /^\/(?:auth\/login|login|sign-in)/i.test(p),
    authedSurface: (h, p) =>
      h === "my.surfshark.com" && !/^\/(?:auth\/|login|sign-in)(\/|$)/i.test(p),
    otpRegex: /surfshark|verification|code/i,
  },
  {
    service: "ExpressVPN",
    aliases: ["ExpressVPN", "Express VPN"],
    accent: "#ef4444",
    badgeBg: "rgba(239,68,68,0.18)",
    badgeColor: "#fca5a5",
    loginUrl: "https://www.expressvpn.com/sign-in",
    hosts: ["expressvpn.com", "www.expressvpn.com"],
    authHosts: [],
    authPathRe: /^\/(?:sign-in|login|setup)/i,
    alwaysMount: (_h, p) => /^\/(?:sign-in|login|setup|subscriptions|my-account|account|active)/i.test(p),
    authedSurface: (_h, p) => /^\/(?:subscriptions|setup|my-account|account|active)/i.test(p),
    otpRegex: /expressvpn|verification|code/i,
  },
  {
    service: "Figma",
    aliases: ["Figma", "Figma Pro", "Figma Edu"],
    accent: "#a78bfa",
    badgeBg: "rgba(167,139,250,0.18)",
    badgeColor: "#ddd6fe",
    loginUrl: "https://www.figma.com/login",
    hosts: ["figma.com"],
    authHosts: [],
    authPathRe: /^\/(?:login|signup|auth)/i,
    alwaysMount: (_h, p) => /^\/(?:login|signup|auth|files|design|board|slides|settings|billing)/i.test(p),
    authedSurface: (_h, p) => /^\/(?:files|design|board|slides|settings|billing)/i.test(p),
    compactOnAuthedChat: (_h, p) => /^\/(?:files|design|board|slides)/i.test(p),
    supportsGoogleOAuth: true,
    otpRegex: /figma|verification|code/i,
  },
  {
    service: "DeepSeek",
    aliases: ["DeepSeek", "DeepSeek Chat"],
    accent: "#38bdf8",
    badgeBg: "rgba(56,189,248,0.18)",
    badgeColor: "#bae6fd",
    loginUrl: "https://chat.deepseek.com/sign_in",
    hosts: ["chat.deepseek.com", "platform.deepseek.com", "deepseek.com"],
    authHosts: [],
    authPathRe: /^\/(?:sign_in|sign_up|login)/i,
    alwaysMount: (h, p) =>
      h === "chat.deepseek.com" || h === "platform.deepseek.com" || /^\/(?:sign_in|sign_up|login)/i.test(p),
    authedSurface: (h, p) =>
      (h === "chat.deepseek.com" || h === "platform.deepseek.com") && !/^\/(?:sign_in|sign_up|login)(\/|$)/i.test(p),
    compactOnAuthedChat: (h, p) =>
      h === "chat.deepseek.com" && !/^\/(?:sign_in|sign_up|login|settings)(\/|$)/i.test(p),
    supportsGoogleOAuth: true,
    otpRegex: /deepseek|verification|code/i,
  },
  {
    service: "Spotify",
    aliases: ["Spotify", "Spotify Premium"],
    accent: "#10b981",
    badgeBg: "rgba(16,185,129,0.18)",
    badgeColor: "#6ee7b7",
    loginUrl: "https://accounts.spotify.com/login",
    hosts: ["accounts.spotify.com", "open.spotify.com", "spotify.com", "www.spotify.com"],
    authHosts: ["accounts.spotify.com"],
    authPathRe: /^\/(?:login|en\/login|status)/i,
    alwaysMount: (h, p) =>
      h === "accounts.spotify.com" ||
      h === "open.spotify.com" ||
      /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?account\//i.test(p),
    authedSurface: (h, p) =>
      h === "open.spotify.com" ||
      ((h === "spotify.com" || h === "www.spotify.com") && /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?account\//i.test(p)),
    compactOnAuthedChat: (h) => h === "open.spotify.com",
    otpRegex: /spotify|login code|verification/i,
  },
  {
    service: "Zoom",
    aliases: ["Zoom", "Zoom Pro", "Zoom Workplace"],
    accent: "#3b82f6",
    badgeBg: "rgba(59,130,246,0.18)",
    badgeColor: "#93c5fd",
    loginUrl: "https://zoom.us/signin",
    hosts: ["zoom.us", "us02web.zoom.us", "us04web.zoom.us", "us05web.zoom.us", "us06web.zoom.us", "app.zoom.us"],
    authHosts: [],
    authPathRe: /^\/(?:signin|signup|login)/i,
    alwaysMount: (_h, p) => /^\/(?:signin|signup|login|profile|billing|account|meeting|wc|myhome)/i.test(p),
    authedSurface: (_h, p) => /^\/(?:profile|billing|account|meeting|wc|myhome)/i.test(p),
    compactOnAuthedChat: (_h, p) => /^\/(?:wc|meeting)/i.test(p),
    supportsGoogleOAuth: true,
    otpRegex: /zoom|verification|one-time|code/i,
  },
  {
    service: "Grammarly",
    aliases: ["Grammarly", "Grammarly Pro", "Grammarly Premium"],
    accent: "#10b981",
    badgeBg: "rgba(16,185,129,0.18)",
    badgeColor: "#6ee7b7",
    loginUrl: "https://www.grammarly.com/signin",
    hosts: ["grammarly.com", "www.grammarly.com", "app.grammarly.com", "account.grammarly.com", "auth.grammarly.com"],
    authHosts: ["auth.grammarly.com"],
    authPathRe: /^\/(?:signin|signup|login)/i,
    alwaysMount: (h, p) =>
      h === "app.grammarly.com" ||
      h === "account.grammarly.com" ||
      h === "auth.grammarly.com" ||
      /^\/(?:signin|signup|login)/i.test(p),
    authedSurface: (h, p) =>
      (h === "app.grammarly.com" || h === "account.grammarly.com") && !/^\/(?:signin|signup|login)(\/|$)/i.test(p),
    compactOnAuthedChat: (h) => h === "app.grammarly.com",
    supportsGoogleOAuth: true,
    otpRegex: /grammarly|verification|code/i,
  },
]);

/** Internal workspace apps where E0002 floating HUD must NEVER mount (prevents cluttering P00xx Tool UIs). */
const INTERNAL_WORKSPACE_HOST_RE =
  /^(?:localhost|127\.0\.0\.1|0\.0\.0\.0|(?:databox|crm|social|hub|hub-api|sb-api|api|todo|enzy|mie|store|video|landing)\.infi28\.com|(?:databox|crm|social|hub|hub-api|sb-api|api)\.infi\.io\.vn|infi28\.com|infi\.io\.vn)$/i;

const CAPTCHA_OR_PAYMENT_HOST_RE =
  /(?:arkoselabs\.com|funcaptcha\.com|recaptcha\.net|hcaptcha\.com|challenges\.cloudflare\.com|js\.stripe\.com|hooks\.stripe\.com|m\.stripe\.network)$/i;

export function isExcludedAssistHost(hostname = "") {
  const h = String(hostname || "").trim().toLowerCase();
  if (!h) return true;
  if (h === "mail.infi28.com" || h === "mail.elixcard.com") return false;
  if (INTERNAL_WORKSPACE_HOST_RE.test(h)) return true;
  if (CAPTCHA_OR_PAYMENT_HOST_RE.test(h)) return true;
  if (h.endsWith(".czpgo.workers.dev")) return true;
  return false;
}

export function extractDomainBrandStem(hostname = "") {
  const h = String(hostname || "")
    .trim()
    .toLowerCase()
    .replace(/^(?:www|app|auth|login|accounts|account|id|sso|my|portal|console|dashboard)\./, "");
  const parts = h.split(".").filter(Boolean);
  if (parts.length >= 3 && parts[parts.length - 1].length === 2 && parts[parts.length - 2].length <= 3) {
    return parts[parts.length - 3];
  }
  if (parts.length >= 2) return parts[parts.length - 2];
  return parts[0] || "";
}

function hostMatchesEntry(host, entry) {
  for (const cand of entry.hosts || []) {
    if (host === cand || host.endsWith(`.${cand}`)) return true;
  }
  return false;
}

const DETECT_SERVICE_CACHE_MAX = 64;
const detectServiceUrlCache = new Map();

function memoizeDetectedService(key, value) {
  detectServiceUrlCache.set(key, value);
  if (detectServiceUrlCache.size > DETECT_SERVICE_CACHE_MAX) {
    const oldest = detectServiceUrlCache.keys().next().value;
    if (oldest !== undefined) detectServiceUrlCache.delete(oldest);
  }
  return value;
}

/**
 * Resolve URL/host to a SERVICE_CATALOG spec, or build a dynamic fallback spec from hostname.
 */
export function detectServiceFromUrl(rawUrl = "") {
  const cacheKey = String(rawUrl || "");
  if (detectServiceUrlCache.has(cacheKey)) {
    return detectServiceUrlCache.get(cacheKey);
  }
  let parsed;
  try {
    parsed = new URL(cacheKey);
  } catch {
    return memoizeDetectedService(cacheKey, null);
  }
  if (!/^https?:$/i.test(parsed.protocol)) return memoizeDetectedService(cacheKey, null);
  const host = parsed.hostname.toLowerCase();
  const pathname = parsed.pathname || "/";
  if (isExcludedAssistHost(host)) return memoizeDetectedService(cacheKey, null);

  for (const entry of SERVICE_CATALOG) {
    if (!hostMatchesEntry(host, entry)) continue;
    if (entry.excludePathRe && entry.excludePathRe.test(pathname)) {
      return memoizeDetectedService(cacheKey, null);
    }
    const isDedicatedAuthHost = (entry.authHosts || []).some((ah) => host === ah || host.endsWith(`.${ah}`));
    const isAuthRoute = isDedicatedAuthHost || Boolean(entry.authPathRe?.test(pathname));
    const isAuthedDashboard = typeof entry.authedSurface === "function" ? entry.authedSurface(host, pathname) : false;
    const preferredServices =
      typeof entry.preferredServiceByHost === "function"
        ? entry.preferredServiceByHost(host, pathname)
        : [entry.service];
    return memoizeDetectedService(cacheKey, {
      ...entry,
      preferredServices,
      host,
      pathname,
      isDedicatedAuthHost,
      isAuthRoute,
      isAuthedDashboard,
      isKnownCatalog: true,
    });
  }

  const stem = extractDomainBrandStem(host);
  if (!stem || stem.length < 2) return memoizeDetectedService(cacheKey, null);
  const prettyName = stem.charAt(0).toUpperCase() + stem.slice(1);
  const isGoogleDomain = stem === "google" || host === "google.com" || host.endsWith(".google.com");
  const aliases = isGoogleDomain
    ? ["Google", "Gmail", "Acc Gmail", "Google One", "Google Flow", "Google Cloud", "YouTube"]
    : [prettyName, stem];
  const isAuthRoute = /\/(?:login|sign-in|signin|auth|verify|two-factor|2fa|otp|session)/i.test(pathname);
  return memoizeDetectedService(cacheKey, {
    service: prettyName,
    aliases,
    ...(isGoogleDomain ? { googleEcosystem: true } : {}),
    domainStem: stem,
    accent: "#6366f1",
    badgeBg: "rgba(99,102,241,0.18)",
    badgeColor: "#a5b4fc",
    loginUrl: `${parsed.origin}${pathname}`,
    hosts: [host],
    authHosts: [],
    isDedicatedAuthHost: false,
    isAuthRoute,
    isAuthedDashboard: false,
    isKnownCatalog: false,
    host,
    pathname,
    otpRegex: new RegExp(`${stem.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}|verification|security|code|otp`, "i"),
  });
}

export function normalizeProfileCode(raw = "") {
  const m = String(raw ?? "")
    .trim()
    .match(/#?(\d{1,5})/);
  const digits = m ? m[1] : "";
  if (!digits) return "";
  if (digits.length <= 4) return digits.padStart(4, "0");
  return digits.slice(0, 5);
}

/** Resolve uniform HUD platform behavior directly from `SERVICE_CATALOG` SSOT. */
export function resolveHudPlatformSpec(rawUrl = "", { hasPasswordInput = false } = {}) {
  const detected = detectServiceFromUrl(rawUrl);
  const urlStr = String(rawUrl || "");
  if (detected && detected.isKnownCatalog && detected.service) {
    const defaultAlwaysMount = (_h, p) =>
      Boolean(detected.isDedicatedAuthHost || detected.authPathRe?.test(p));
    return {
      ...detected,
      alwaysMount: typeof detected.alwaysMount === "function" ? detected.alwaysMount : defaultAlwaysMount,
      isAuthedSurface: typeof detected.authedSurface === "function" ? detected.authedSurface : () => false,
      compactOnAuthedChat:
        typeof detected.compactOnAuthedChat === "function" ? detected.compactOnAuthedChat : null,
      twoStepEmailFirst:
        typeof detected.twoStepEmailFirst === "boolean" ? detected.twoStepEmailFirst : !hasPasswordInput,
      isDynamic: false,
    };
  }
  const stem = detected?.domainStem || "vault";
  const prettyName = detected?.service || stem.charAt(0).toUpperCase() + stem.slice(1);
  return {
    ...(detected || {}),
    service: prettyName,
    aliases: detected?.aliases || [prettyName],
    accent: detected?.accent || "#6366f1",
    badgeBg: detected?.badgeBg || "rgba(99,102,241,0.18)",
    badgeColor: detected?.badgeColor || "#a5b4fc",
    loginUrl: urlStr,
    matchesHost: () => true,
    alwaysMount: (_h, p) => /\/(?:login|sign-in|signin|auth|two-factor|2fa|verify)/i.test(p),
    isAuthedSurface: () => false,
    compactOnAuthedChat: null,
    twoStepEmailFirst: !hasPasswordInput,
    isDynamic: true,
    pathname: detected?.pathname || "/",
  };
}

/** Match a `twofa_accounts.service` string (or row object) against a detected service spec. */
export function doesRowMatchServiceSpec(rowOrService = "", spec = null) {
  if (!spec) return false;
  const rawService =
    rowOrService && typeof rowOrService === "object" ? rowOrService.service : rowOrService;
  const cleanRow = String(rawService || "").trim().toLowerCase();
  if (!cleanRow) return false;
  const compactRow = cleanRow.replace(/[^a-z0-9]/g, "");
  for (const alias of spec.aliases || [spec.service]) {
    const cleanAlias = String(alias || "").trim().toLowerCase();
    if (!cleanAlias) continue;
    if (cleanRow === cleanAlias) return true;
    const compactAlias = cleanAlias.replace(/[^a-z0-9]/g, "");
    if (compactAlias.length >= 3 && compactRow === compactAlias) return true;
  }
  if (spec.domainStem && spec.domainStem.length >= 3) {
    const stem = spec.domainStem.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (compactRow === stem || compactRow.includes(stem) || stem.includes(compactRow)) {
      // Never match generic rows like Card / Proxy / Bank / Partner / Material to random websites
      if (!/^(?:card|proxy|bank|partner|material)$/i.test(cleanRow)) {
        return true;
      }
    }
  }
  return false;
}

try {
  globalThis.__E0002_SERVICE_CATALOG__ = {
    SERVICE_CATALOG,
    isExcludedAssistHost,
    extractDomainBrandStem,
    detectServiceFromUrl,
    resolveHudPlatformSpec,
    normalizeProfileCode,
    doesRowMatchServiceSpec,
  };
} catch {
  /* ignore */
}
