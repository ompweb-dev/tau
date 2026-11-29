import { mkdirSync, realpathSync } from "fs";
import { homedir } from "os";
import * as path from "path";

/**
 * Directory resolution mirroring @earendil-works/pi-coding-agent (config.ts & session-manager.ts).
 * Covered: the PI_CODING_AGENT_DIR override.
 */

/** pi's config directory name, in the home directory and in a project. */
export const CONFIG_DIR_NAME = ".pi";

/** Config root: ~/.pi. */
export function getConfigRoot(): string {
  return path.join(homedir(), CONFIG_DIR_NAME);
}

/** The agent state directory (~/.pi/agent). PI_CODING_AGENT_DIR overrides it. */
export function getAgentDir(): string {
  const override = process.env.PI_CODING_AGENT_DIR;
  if (override) return path.resolve(override);
  return path.join(getConfigRoot(), "agent");
}

/** The agent directory, created owner-only when missing. */
export function ensureAgentDir(): string {
  const dir = getAgentDir();
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  return dir;
}

/** tau's own data directory: <agent dir>/tau (the crash journal, media copies, host and server state). */
export function getTauDataDir(): string {
  return path.join(getAgentDir(), "tau");
}

/** ~/.pi/agent/sessions */
export function getSessionsDir(): string {
  return path.join(getAgentDir(), "sessions");
}

/** Archive root for compressed session JSONL files. */
export function getArchivedSessionsDir(): string {
  return path.join(path.dirname(getSessionsDir()), "archive", "sessions");
}

/** Settings file (JSON): ~/.pi/agent/settings.json. */
export function getSettingsPath(): string {
  return path.join(getAgentDir(), "settings.json");
}

/** Custom models file (JSON): ~/.pi/agent/models.json. */
export function getModelsConfigPath(): string {
  return path.join(getAgentDir(), "models.json");
}

/** Best-effort canonicalization: resolve symlinks when the path exists,
 * otherwise keep the resolved input. */
function canonicalize(value: string): string {
  try {
    return realpathSync.native(value);
  } catch {
    return value;
  }
}

/**
 * Session directory slug for a cwd — matches pi's getDefaultSessionDirPath
 * in core/session-manager.ts:
 * `--${resolvedCwd.replace(/^[/\\]/, "").replace(/[/\\:]/g, "-")}--`
 */
export function getSessionDirNameForCwd(cwd: string): string {
  const resolvedCwd = canonicalize(path.resolve(cwd));
  return `--${resolvedCwd.replace(/^[/\\]/, "").replace(/[/\\:]/g, "-")}--`;
}

const WINDOWS_LOCAL_ROOT_MAX_CHARS = 180;

/** A session's local directory (composer uploads land in its `uploads/`). On Windows it is built from the linked-through
 * directory, so every caller (attach, reads, delete) gets the same root whichever spelling of the session file it holds,
 * and one of 180 characters or more becomes `<agent dir>/tau-local/<id>`. */
export function sessionLocalRoot(sessionFile: string, sessionId: string, platform: NodeJS.Platform = process.platform): string {
  const dir = path.resolve(path.dirname(sessionFile));
  const candidate = path.join(platform === "win32" ? canonicalize(dir) : dir, path.basename(sessionFile, ".jsonl"), "local");
  if (platform === "win32" && candidate.length >= WINDOWS_LOCAL_ROOT_MAX_CHARS) {
    return path.join(getAgentDir(), "tau-local", sessionId.replace(/[^a-zA-Z0-9_.-]/g, "_"));
  }
  return candidate;
}
