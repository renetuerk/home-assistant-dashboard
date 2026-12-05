const KEY = "ha-dashboard-always-on-entities";

function normalize(ids: unknown): string[] {
  if (!Array.isArray(ids)) return [];
  return [...new Set(ids.filter((id): id is string => typeof id === "string" && /^(light|switch)\./.test(id)))];
}

/** Device behaviour is stored separately from the Home Assistant connection. */
export function loadAlwaysOnEntityIds(): string[] {
  try {
    return normalize(JSON.parse(localStorage.getItem(KEY) ?? "[]"));
  } catch {
    return [];
  }
}

export function saveAlwaysOnEntityIds(ids: readonly string[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(normalize([...ids])));
  } catch {
    // The dashboard remains usable when browser storage is unavailable.
  }
}
