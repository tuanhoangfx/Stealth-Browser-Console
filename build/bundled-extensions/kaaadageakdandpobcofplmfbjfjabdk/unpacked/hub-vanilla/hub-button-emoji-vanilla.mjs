/**
 * Canonical Hub Emoji Button SSOT — single source of truth shared by
 * React (`packages/hub-ui/src/shell/hub-button-emoji.tsx`) and Browser Extensions (`E0001`, `E0002`).
 * Fan-out: node Tool/scripts/sync-hub-vanilla-e0001.mjs
 */

/** @type {Record<string, string>} */
export const HUB_LUCIDE_NAME_TO_EMOJI = Object.freeze({
  Activity: "📡",
  ArrowRightLeft: "🔀",
  ArrowUpRight: "↗️",
  Bell: "🔔",
  BellRing: "🔔",
  BookOpen: "📖",
  Bot: "🤖",
  Boxes: "📦",
  Calendar: "📅",
  CalendarDays: "📅",
  Camera: "📷",
  Check: "✅",
  CheckCheck: "✅",
  CheckCircle2: "✅",
  ClipboardList: "📋",
  Clock: "⏱️",
  Compass: "🧭",
  Cookie: "🍪",
  Copy: "📋",
  CopyMinus: "📋",
  CopyPlus: "📋",
  Crown: "👑",
  Database: "🗄️",
  Download: "📥",
  Ellipsis: "⋯",
  ExternalLink: "↗️",
  Eye: "👁️",
  FileText: "📋",
  Fingerprint: "🔐",
  FlaskConical: "🧪",
  FolderOpen: "📂",
  FolderSync: "📂",
  GitBranch: "🔀",
  Globe: "🌐",
  HardDrive: "💾",
  History: "🕘",
  KeyRound: "🔑",
  Layers: "📑",
  LayoutGrid: "🗂️",
  LayoutTemplate: "🧩",
  Link2: "🔗",
  Loader2: "⏳",
  Lock: "🔒",
  LogOut: "↪️",
  Mail: "📧",
  MonitorSmartphone: "📲",
  Package: "📦",
  Pencil: "✏️",
  Pin: "📌",
  Play: "▶️",
  Plus: "➕",
  PowerOff: "⏻",
  Radio: "🟢",
  RefreshCcw: "🔄",
  RefreshCw: "🔄",
  RotateCcw: "🔄",
  Rows3: "🔢",
  Save: "💾",
  Send: "📤",
  Settings: "⚙️",
  Settings2: "⚙️",
  ShieldCheck: "🛡️",
  SlidersHorizontal: "🎛️",
  Smartphone: "📱",
  Square: "⏹️",
  SquareCheckBig: "☑️",
  SquareStack: "🗂️",
  SquareX: "❎",
  Table2: "📋",
  Tag: "🏷️",
  Tags: "🏷️",
  Trash2: "🗑️",
  Upload: "📤",
  User: "👤",
  Users: "👤",
  X: "✖️",
  Zap: "⚡",
});

/** Extension / vanilla semantic aliases onto canonical Lucide button emojis. */
const EXTENSION_KEY_ALIASES = Object.freeze({
  access: "✅",
  bolt: "⚡",
  cookie: "🍪",
  crown: "👑",
  download: "📥",
  external: "↗️",
  filetext: "📋",
  key: "🔑",
  layers: "📑",
  lock: "🔒",
  logout: "↪️",
  mail: "📧",
  plus: "➕",
  route: "🌐",
  save: "💾",
  settings: "⚙️",
  shield: "🛡️",
  sync: "🔄",
  trash: "🗑️",
  user: "👤",
  userplus: "👥",
  userround: "👤",
  vault: "🗄️",
  x: "✖️",
});

const LOWERCASE_NAME_TO_EMOJI = Object.freeze({
  ...Object.fromEntries(
    Object.entries(HUB_LUCIDE_NAME_TO_EMOJI).map(([k, v]) => [k.toLowerCase(), v]),
  ),
  ...EXTENSION_KEY_ALIASES,
});

/**
 * Resolve any Lucide component name or extension `data-icon` key into the unified Hub Emoji glyph.
 * @param {string | null | undefined} nameOrKey
 * @param {string} [explicitEmoji]
 * @returns {string | null}
 */
export function resolveHubButtonEmojiByName(nameOrKey, explicitEmoji) {
  if (explicitEmoji) return explicitEmoji;
  const rawName = String(nameOrKey || "").trim();
  if (!rawName) return null;
  if (HUB_LUCIDE_NAME_TO_EMOJI[rawName]) return HUB_LUCIDE_NAME_TO_EMOJI[rawName];
  return LOWERCASE_NAME_TO_EMOJI[rawName.toLowerCase()] ?? null;
}
