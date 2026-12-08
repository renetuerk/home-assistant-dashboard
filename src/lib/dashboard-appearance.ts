export const dashboardStyles = [
  { id: "gold", label: "Dunkel & Gold" },
  { id: "graphite", label: "Graphit & Eis" },
  { id: "forest", label: "Dunkel & Salbei" },
  { id: "daylight", label: "Hell & Kontrast" },
] as const;

export type DashboardStyle = (typeof dashboardStyles)[number]["id"];
const KEY = "ha-dashboard-style";

export function loadDashboardStyle(): DashboardStyle {
  try {
    const saved = localStorage.getItem(KEY);
    return dashboardStyles.find((style) => style.id === saved)?.id ?? "gold";
  } catch {
    return "gold";
  }
}

export function saveDashboardStyle(style: DashboardStyle) {
  try { localStorage.setItem(KEY, style); } catch { /* Still usable without browser storage. */ }
}
const SIMPLE_KEY = "ha-dashboard-simple-mode";

/** Simple mode: larger text, fewer areas, safer controls (target group 50+). Default on. */
export function loadSimpleMode(): boolean {
  try { return localStorage.getItem(SIMPLE_KEY) !== "off"; } catch { return true; }
}

export function saveSimpleMode(on: boolean) {
  try { localStorage.setItem(SIMPLE_KEY, on ? "on" : "off"); } catch { /* Still usable without browser storage. */ }
}

/** Widgets shown directly in simple mode; everything else sits behind "Mehr anzeigen". */
export const SIMPLE_WIDGETS = ["favorites", "devices", "house-status", "weather", "energy"] as const;
