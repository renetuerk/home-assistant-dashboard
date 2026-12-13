import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBolt, faHouse, faTemperatureHalf } from "@fortawesome/free-solid-svg-icons";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Settings, LayoutGrid, Check, Maximize, Minimize, Bell, BellOff, Power } from "lucide-react";
import { Button } from "@/components/ui/button";
import { loadDashboardStyle, loadSimpleMode, saveDashboardStyle, saveSimpleMode, SIMPLE_WIDGETS, type DashboardStyle } from "@/lib/dashboard-appearance";
import { loadEnergyPrice, saveEnergyPrice } from "@/lib/energy-costs";
import { loadConfig, saveConfig, useHomeAssistant, type HaConfig, type HassEntity } from "@/lib/ha";
import {
  EnergyCostTile,
  EnergyFlowTile,
  EnergySurplusTile,
  EnergyTile,
  PersonChip,
  Section,
  SensorChip,
  WeatherTile,
} from "@/components/dashboard/Tiles";
import { ActivityOverview } from "@/components/dashboard/ActivityOverview";
import { SettingsDialog } from "@/components/dashboard/SettingsDialog";
import { PvChart } from "@/components/dashboard/PvChart";
import { WeatherForecast } from "@/components/dashboard/WeatherForecast";
import { ConsumptionChart } from "@/components/dashboard/ConsumptionChart";
import { ConsumerRanking } from "@/components/dashboard/ConsumerRanking";
import { ConsumptionAnomalies } from "@/components/dashboard/ConsumptionAnomalies";
import { EnergyTips } from "@/components/dashboard/EnergyTips";
import { ActivitySummary } from "@/components/dashboard/ActivitySummary";
import { NightClock, SmokeAlarmOverlay } from "@/components/dashboard/Overlays";
import { cn } from "@/lib/utils";
import { loadLayout, moveWidget, saveLayout, shiftWidget, toggleFavorite, toggleHidden, WIDGETS, type DashboardLayout, type WidgetId } from "@/lib/dashboard-layout";
import { loadNotificationsEnabled, newAlerts, notificationsSupported, requestNotifications, saveNotificationsEnabled, showAlert } from "@/lib/ha-alerts";
import { loadKiosk, registerServiceWorker, saveKiosk, setFullscreen } from "@/lib/pwa";
import { FavoritePicker, FavoriteTiles, WidgetFrame } from "@/components/dashboard/LayoutEditor";
import { dashboardDevices } from "@/lib/ha-devices";
import { loadAlwaysOnEntityIds, saveAlwaysOnEntityIds } from "@/lib/ha-device-preferences";
import { CameraMotionIndicator } from "@/components/dashboard/CameraMotionIndicator";
import { ConnectionStatusIndicator } from "@/components/dashboard/ConnectionStatusIndicator";
import { HouseStatus } from "@/components/dashboard/HouseStatus";
import { EnergyCockpit } from "@/components/dashboard/EnergyCockpit";
import { SmartHomeCoach } from "@/components/dashboard/SmartHomeCoach";
import { HeatingContext, WeatherContext } from "@/components/dashboard/HomeContext";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Zuhause – Home Assistant Dashboard" },
      { name: "description", content: "Elegantes Wand-Dashboard für Licht, Klima, Energie und Sicherheit in Home Assistant." },
      { property: "og:title", content: "Zuhause – Home Assistant Dashboard" },
      { property: "og:description", content: "Elegantes Wand-Dashboard für Licht, Klima, Energie und Sicherheit." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

function useClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 10_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

function Dashboard() {
  const [config, setConfig] = useState<HaConfig | null>(null);
  const [open, setOpen] = useState(false);
  const [style, setStyle] = useState<DashboardStyle>("gold");
  const [price, setPrice] = useState(0.3);
  const [alwaysOnIds, setAlwaysOnIds] = useState<string[]>([]);
  const [simple, setSimple] = useState(true);
  useEffect(() => setStyle(loadDashboardStyle()), []);
  useEffect(() => {
    document.documentElement.setAttribute("data-dashboard-style", style);
  }, [style]);
  useEffect(() => setSimple(loadSimpleMode()), []);
  useEffect(() => {
    document.documentElement.dataset["simpleMode"] = simple ? "on" : "off";
  }, [simple]);
  useEffect(() => setPrice(loadEnergyPrice()), []);
  useEffect(() => setAlwaysOnIds(loadAlwaysOnEntityIds()), []);
  const updateAlwaysOn = (ids: string[]) => {
    setAlwaysOnIds(ids);
    saveAlwaysOnEntityIds(ids);
  };
  useEffect(() => {
    document.documentElement.dataset["dashboardStyle"] = style;
  }, [style]);
  useEffect(() => setConfig(loadConfig()), []);
  const [layout, setLayout] = useState<DashboardLayout>(() => loadLayout());
  const [editing, setEditing] = useState(false);
  const [kiosk, setKiosk] = useState(false);
  const [notify, setNotify] = useState(false);
  const [notifyMessage, setNotifyMessage] = useState("");
  useEffect(() => {
    setLayout(loadLayout());
    setKiosk(loadKiosk());
    setNotify(loadNotificationsEnabled() && notificationsSupported() && Notification.permission === "granted");
    registerServiceWorker();
  }, []);
  const updateLayout = (fn: (l: DashboardLayout) => DashboardLayout) => setLayout((l) => { const n = fn(l); saveLayout(n); return n; });
  const toggleKiosk = () => {
    const on = !kiosk;
    setKiosk(on);
    saveKiosk(on);
    setEditing(false);
    void setFullscreen(on);
  };
  const toggleNotify = async () => {
    setNotifyMessage("");
    if (!notificationsSupported()) {
      setNotifyMessage(
        "Dieser Browser unterstützt keine Benachrichtigungen. Installiere das Dashboard als App oder verwende einen unterstützten Browser.",
      );
      return;
    }
    if (notify) {
      setNotify(false);
      saveNotificationsEnabled(false);
      setNotifyMessage("Benachrichtigungen ausgeschaltet.");
      return;
    }
    const on = await requestNotifications();
    setNotify(on);
    saveNotificationsEnabled(on);
    if (on) {
      setNotifyMessage("Benachrichtigungen aktiviert. Eine Testbenachrichtigung wurde gesendet.");
      void showAlert({
        id: "notifications-enabled",
        title: "Benachrichtigungen aktiviert",
        body: "Testbenachrichtigung – Rauch-, Alarm- und Kamerabewegungen werden gemeldet.",
      });
    } else {
      setNotifyMessage(
        Notification.permission === "denied"
          ? "Benachrichtigungen sind blockiert. Erlaube sie in den Website-Einstellungen deines Browsers."
          : "Benachrichtigungen konnten nicht aktiviert werden.",
      );
    }
  };
  useEffect(() => {
    // Keep the wall tablet screen awake while the dashboard is open.
    let lock: any = null;
    const req = async () => {
      try { lock = await (navigator as any).wakeLock?.request("screen"); } catch { /* unsupported */ }
    };
    const onVis = () => { if (document.visibilityState === "visible") req(); };
    req();
    document.addEventListener("visibilitychange", onVis);
    return () => { document.removeEventListener("visibilitychange", onVis); lock?.release?.(); };
  }, []);
  const { states, areas, registry, status, error, callService, fetchHistory, fetchStateChanges, fetchForecast, fetchDailyUsage, fetchConsumerUsage, generateAiText } = useHomeAssistant(config);
  const prevStates = useRef<Record<string, HassEntity> | null>(null);
  useEffect(() => {
    // Demo data and half-loaded connections must not trigger alerts.
    const previous = prevStates.current;
    prevStates.current = status === "connected" ? states : null;
    if (notify && status === "connected") newAlerts(previous, states).forEach((a) => void showAlert(a));
  }, [states, status, notify]);
  const now = useClock();

  const g = useMemo(() => {
    const devices = dashboardDevices(states, registry, alwaysOnIds);
    const all = Object.values(states).filter((e) => !e.attributes.hidden && e.state !== "unavailable");
    const d = (p: string) => all.filter((e) => e.entity_id.startsWith(p + "."));
    const sensors = d("sensor");
    const byClass = (c: string) => sensors.filter((e) => e.attributes.device_class === c);
    const find = (c: string, re: RegExp) => byClass(c).find((e) => re.test(e.entity_id + (e.attributes.friendly_name ?? "")));
    const inName = (e: HassEntity, re: RegExp) => re.test(e.entity_id + " " + (e.attributes.friendly_name ?? ""));
    const isPowerUnit = (e: HassEntity) => ["W", "kW"].includes(String(e.attributes.unit_of_measurement ?? ""));
    const powerSensors = [...new Map([...byClass("power"), ...sensors.filter(isPowerUnit)].map((e) => [e.entity_id, e])).values()];
    const pvRe = /pv|solar|photovoltaik|fotovoltaik|balkonkraft|dachkraft|erzeugung|einspeisung|wechselrichter|inverter|fronius|solaredge|huawei|sma\b|growatt|ios/i;
    const useRe = /haus|verbrauch|house|consumption|netzeinspeisung|bezug|grid|netz/i;
    const autoPv = powerSensors.find((e) => inName(e, pvRe) && !inName(e, useRe));
    const autoPower =
      powerSensors.find((e) => e !== autoPv && inName(e, useRe)) ?? powerSensors.find((e) => e !== autoPv);
    const pv = (config?.pvEntity ? states[config.pvEntity] : undefined) ?? autoPv;
    const power = (config?.powerEntity ? states[config.powerEntity] : undefined) ?? autoPower;
    // Energy costs must use household consumption, never PV production/feed-in counters.
    const usage = byClass("energy").filter((e) => !inName(e, pvRe) || inName(e, /verbrauch|consumption|haus|house/i));
    const pick = (re: RegExp) => usage.find((e) => inName(e, re) && inName(e, useRe)) ?? usage.find((e) => inName(e, re));
    const today = (config?.todayEntity ? states[config.todayEntity] : undefined) ?? pick(/heute|today|tag|daily/i) ?? usage[0];
    const month = (config?.monthEntity ? states[config.monthEntity] : undefined) ?? pick(/monat|month/i);
    return {
      lights: devices.lights,
      alwaysOn: devices.alwaysOn,
      covers: devices.covers,
      climate: d("climate").filter((e) => {
        const room = areas[e.entity_id] ?? e.attributes.friendly_name ?? "";
        return room.trim().toLocaleLowerCase("de") !== "garage";
      }).slice(0, 4),
      sensors: [...byClass("temperature"), ...byClass("humidity")].slice(0, 6),
      weather: d("weather")[0],
      pv,
      power,
      today,
      month,
      battery: find("battery", /batterie|battery|speicher|akku/i),
      persons: d("person").slice(0, 8),
      cameras: devices.cameras,
      security: [
        ...d("alarm_control_panel"),
        ...d("lock"),
        ...d("binary_sensor").filter((e) => ["door", "window", "motion", "garage_door"].includes(e.attributes.device_class)),
      ].slice(0, 10),
      smoke: d("binary_sensor").filter((e) => e.attributes.device_class === "smoke").slice(0, 12),
    };
  }, [states, config, registry, alwaysOnIds]);

  const rooms = useMemo(() => {
    const ids = [...g.lights, ...g.alwaysOn, ...g.climate, ...g.security, ...g.smoke, ...g.covers].map((e) => areas[e.entity_id]).filter((a): a is string => !!a);
    return [...new Set(ids)].sort((a, b) => a.localeCompare(b, "de"));
  }, [g, areas]);
  const shown = useMemo(() => ({
    lights: g.lights,
    alwaysOn: g.alwaysOn,
    climate: g.climate,
    security: g.security,
    smoke: g.smoke,
    covers: g.covers,
  }), [g]);

  const hour = now?.getHours() ?? 12;
  const greeting = hour < 11 ? "Guten Morgen" : hour < 18 ? "Guten Tag" : "Guten Abend";
  const lightsOn = g.lights.filter((e) => e.state === "on").length;
  const openSec =
    g.security.filter((e) => {
      if (e.entity_id.startsWith("lock.")) return e.state !== "locked";
      if (e.entity_id.startsWith("binary_sensor.")) return ["door", "window", "garage_door"].includes(e.attributes.device_class) && e.state === "on";
      return false;
    }).length +
    g.covers.filter((e) => ["open", "opening", "closing"].includes(e.state)).length;
  const smokeAlarm = g.smoke.filter((e) => e.state === "on").length;

  const statusLabel = { demo: "Demo-Modus", connecting: "Verbinde …", connected: "Verbunden", error: error ?? "Fehler" }[status];

  const actionCall = (domain: string, service: string, data: Record<string, any>) => {
    callService(domain, service, data);
    const id = typeof data.entity_id === "string" ? data.entity_id : undefined;
    const entity = id ? states[id] : undefined;
    const label = entity?.attributes.friendly_name ?? id ?? "Aktion";
    const current = entity?.state;
    let message = "Aktion ausgeführt.";
    if (service === "toggle") message = label + " ist jetzt " + (current === "on" ? "aus." : "an.");
    else if (service === "turn_off") message = label + " ist jetzt aus.";
    else if (service === "turn_on") message = label + " ist jetzt an.";
    else if (service === "set_temperature") message = label + " ist jetzt auf " + String(data.temperature) + " °C eingestellt.";
    else if (service === "open_cover") message = label + " wurde geöffnet.";
    else if (service === "close_cover") message = label + " wurde geschlossen.";
    else if (service === "stop_cover") message = label + " wurde gestoppt.";
    else if (service === "alarm_disarm") message = "Der Alarm ist jetzt abgeschaltet.";
    else if (service === "alarm_arm_away") message = "Der Alarm ist jetzt scharf.";
    else if (service === "lock") message = label + " ist jetzt verriegelt.";
    else if (service === "unlock") message = label + " ist jetzt offen.";
    setNotifyMessage(message);
  };

  const favoriteEntities = layout.favorites.map((id) => states[id]).filter((e): e is HassEntity => !!e);
  const favoriteCandidates = [...g.lights, ...g.alwaysOn, ...g.covers, ...g.climate];
  const widgets: Record<WidgetId, React.ReactNode> = {
    favorites: (
      <>
        {editing && <FavoritePicker candidates={favoriteCandidates} favorites={layout.favorites} onToggle={(id) => updateLayout((l) => toggleFavorite(l, id))} />}
        <FavoriteTiles entities={favoriteEntities} call={actionCall} alwaysOnIds={alwaysOnIds} />
      </>
    ),
    devices: <ActivityOverview groups={shown} call={actionCall} />,
    summary: null,
    consumers: <ConsumerRanking ids={config ? config.consumerEntityIds ?? [] : ["sensor.waermepumpe_energie", "sensor.trockner_energie", "sensor.kuehlschrank_energie"]} states={states} price={price} load={fetchConsumerUsage} onSettings={() => setOpen(true)} />,
    "consumption-anomalies": <ConsumptionAnomalies ids={config ? config.consumerEntityIds ?? [] : ["sensor.waermepumpe_energie", "sensor.trockner_energie", "sensor.kuehlschrank_energie"]} states={states} load={fetchConsumerUsage} />,
    "climate-sensors": g.sensors.length > 0 && (
            <Section title="Temperatur & Luftfeuchte">
              <div className="grid gap-3 md:grid-cols-2">
                {g.sensors.map((e) => <SensorChip key={e.entity_id} e={e} />)}
              </div>
            </Section>
          ),
    persons: g.persons.length > 0 && (
            <Section title="Anwesenheit">
              <div className="grid gap-3">
                {g.persons.map((e) => <PersonChip key={e.entity_id} e={e} />)}
              </div>
            </Section>
          ),
    weather: g.weather && (
            <Section title="Wetter">
              <WeatherTile e={g.weather} />
               <WeatherForecast entityId={g.weather.entity_id} unit={String(g.weather.attributes.temperature_unit ?? "°C")} load={fetchForecast} />
            </Section>
          ),
    "house-status": <HouseStatus connection={status} security={g.security} smoke={g.smoke} climate={g.climate} water={Object.values(states).filter((e) => e.entity_id.startsWith("binary_sensor.") && /wasser|leak|leck|water/i.test(e.entity_id + " " + (e.attributes.friendly_name ?? "")))} />,
    "energy-tips": <EnergyTips pv={g.pv} power={g.power} today={g.today} lightsOn={lightsOn} />,
    energy: (g.power || g.pv) && (
            <Section title="Energie">
              <EnergyCockpit pv={g.pv} power={g.power} today={g.today} />
              <details className="tile group p-4">
                <summary className="cursor-pointer list-none text-base font-medium [&::-webkit-details-marker]:hidden">
                  <span className="flex items-center justify-between gap-4">
                    <span>Mehr Energie-Details</span>
                    <span className="text-sm text-muted-foreground group-open:hidden">Anzeigen</span>
                    <span className="hidden text-sm text-muted-foreground group-open:inline">Ausblenden</span>
                  </span>
                </summary>
                <div className="mt-4 flex flex-col gap-4">
                  <EnergyFlowTile power={g.power} pv={g.pv} />
                  <EnergySurplusTile states={states} call={actionCall} />
                  <EnergyTile power={g.power} pv={g.pv} today={g.today} battery={g.battery} />
                  <EnergyCostTile today={g.today} month={g.month} price={price} />
                  <PvChart pvId={g.pv?.entity_id} powerId={g.power?.entity_id} load={fetchHistory} />
                  <ConsumptionChart entityId={g.today?.entity_id} load={fetchDailyUsage} />
                </div>
              </details>
            </Section>
          ),
  };

  const turnEverythingOff = () => {
    const active = g.lights.filter((e) => e.state === "on");
    if (active.length === 0) {
      setNotifyMessage("Alles ist bereits ausgeschaltet.");
      return;
    }
    if (!window.confirm("Wirklich alles ausschalten?")) return;
    const byDomain = new Map<string, string[]>();
    active.forEach((e) => {
      const domain = e.entity_id.split(".")[0] ?? "switch";
      const ids = byDomain.get(domain) ?? [];
      ids.push(e.entity_id);
      byDomain.set(domain, ids);
    });
    byDomain.forEach((entityIds, domain) => callService(domain, "turn_off", { entity_id: entityIds }));
    setNotifyMessage("Alles aus – die Lichter und Schalter sind jetzt aus.");
  };

  return (
    <main className={cn("mx-auto flex min-h-screen max-w-[1600px] flex-col gap-6 p-6 lg:p-8", kiosk && "cursor-none select-none")}>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow">
            {now?.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" }) ?? "\u00a0"}
          </p>
          <h1 className="mt-2 font-display text-5xl font-light lg:text-6xl">
            {greeting}
            <span className="text-primary">.</span>
          </h1>
          <p className="mt-2 text-lg text-muted-foreground">
            {smokeAlarm === 0 && openSec === 0 && <span className="font-medium text-success">Alles in Ordnung · </span>}
            {lightsOn} {lightsOn === 1 ? "Licht ist" : "Lichter sind"} an · {openSec === 0 ? "Alles geschlossen" : `${openSec} offen`} · {smokeAlarm === 0 ? "Rauchmelder bereit" : `Rauchalarm: ${smokeAlarm}`}
          </p>
          <CameraMotionIndicator states={states} selected={config?.cameraMotionEntity} connection={status} />
        </div>
        <div className="flex flex-wrap items-center justify-end gap-3 sm:gap-6">
          <div className="tile flex items-center gap-1 rounded-full p-1">
          {kiosk && <ConnectionStatusIndicator status={status} />}
          {!kiosk && !simple && <>
            <Button variant="ghost" size="icon" aria-label={editing ? "Anordnen beenden" : "Layout anordnen"} title={editing ? "Fertig" : "Layout anordnen"} onClick={() => setEditing((v) => !v)} className="size-10 rounded-full">
              {editing ? <Check /> : <LayoutGrid />}
            </Button>
            <Button variant="ghost" size="icon" aria-label={notify ? "Benachrichtigungen ausschalten" : "Benachrichtigungen einschalten"} aria-pressed={notify} title={notificationsSupported() ? "Benachrichtigungen bei Rauch-, Alarm- und Kamerabewegung (nur solange das Dashboard geöffnet ist)" : "Dieser Browser unterstützt keine Benachrichtigungen"} onClick={() => void toggleNotify()} className="size-10 rounded-full">
              {notify ? <Bell className="text-primary" /> : <BellOff />}
            </Button>
          </>}
          <Button variant="ghost" size="icon" aria-label={kiosk ? "Kiosk-Modus beenden" : "Kiosk-Modus starten"} title={kiosk ? "Kiosk-Modus beenden" : "Kiosk-Modus"} onClick={toggleKiosk} className="size-10 rounded-full">
            {kiosk ? <Minimize /> : <Maximize />}
          </Button>
          {!kiosk && <Button variant="ghost" onClick={() => setOpen(true)} className="flex h-10 items-center gap-2 rounded-full px-3 text-sm">
            <span
              className={cn(
                "size-2 rounded-full",
                status === "connected" ? "bg-success" : "bg-destructive",
              )}
            />
            {statusLabel}
            {simple && <span className="text-muted-foreground">· Einstellungen</span>}
            <Settings className="size-4 text-muted-foreground" />
          </Button>}
          </div>
        </div>
      </header>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-start">
        <Button
          type="button"
          onClick={turnEverythingOff}
          className="h-14 min-w-48 justify-center gap-3 rounded-xl px-6 text-lg font-semibold bg-success text-success-foreground hover:bg-success/90"
        >
          <Power className="size-6" />
          Alles aus
        </Button>
        <span className="text-sm text-muted-foreground sm:max-w-xs">Beim Verlassen des Hauses: Licht und Schalter mit einem Tipp ausschalten.</span>
      </div>
      {notifyMessage && (
        <p role="status" className="text-sm text-muted-foreground">
          {notifyMessage}
        </p>
      )}

      {!editing && (
        <section aria-label="Sammelstatus" className="grid gap-3 md:grid-cols-3">
          <details className="tile group">
            <summary className="flex min-h-20 cursor-pointer list-none items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
              <span className={cn("grid size-10 shrink-0 place-items-center rounded-full bg-secondary", openSec === 0 && smokeAlarm === 0 ? "text-success" : "text-destructive")}>
                <FontAwesomeIcon icon={faHouse} className="text-lg" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium">Zuhause</span>
                <span className="block text-sm text-muted-foreground">
                  {openSec === 0 ? "Alles geschlossen" : openSec + " offen"} · {lightsOn} {lightsOn === 1 ? "Licht" : "Lichter"} an
                </span>
              </span>
              <span className="text-sm text-muted-foreground group-open:hidden">Details</span>
              <span className="hidden text-sm text-muted-foreground group-open:inline">Schließen</span>
            </summary>
            <div className="border-t border-border/50 p-4 text-sm">
              <div className="flex justify-between gap-4 py-1"><span>Fenster, Türen, Tore</span><span className={openSec === 0 ? "text-success" : "text-destructive"}>{openSec === 0 ? "Alles geschlossen" : openSec + " offen"}</span></div>
              <div className="flex justify-between gap-4 py-1"><span>Lichter</span><span>{lightsOn} an</span></div>
              <div className="flex justify-between gap-4 py-1"><span>Rauchmelder</span><span className={smokeAlarm === 0 ? "text-success" : "text-destructive"}>{smokeAlarm === 0 ? "Bereit" : smokeAlarm + " Alarm"}</span></div>
            </div>
          </details>
          <details className="tile group">
            <summary className="flex min-h-20 cursor-pointer list-none items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-primary">
                <FontAwesomeIcon icon={faBolt} className="text-lg" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium">Energie</span>
                <span className="block text-sm text-muted-foreground">
                  {g.pv ? "PV " + g.pv.state + " W" : "Keine PV-Daten"}{g.power ? " · Haus " + g.power.state + " W" : ""}
                </span>
              </span>
              <span className="text-sm text-muted-foreground group-open:hidden">Details</span>
              <span className="hidden text-sm text-muted-foreground group-open:inline">Schließen</span>
            </summary>
            <div className="border-t border-border/50 p-4 text-sm">
              <div className="flex justify-between gap-4 py-1"><span>Vom eigenen Dach</span><span>{g.pv ? g.pv.state + " " + (g.pv.attributes.unit_of_measurement ?? "W") : "—"}</span></div>
              <div className="flex justify-between gap-4 py-1"><span>Hausverbrauch</span><span>{g.power ? g.power.state + " " + (g.power.attributes.unit_of_measurement ?? "W") : "—"}</span></div>
              <div className="flex justify-between gap-4 py-1"><span>Heute</span><span>{g.today ? g.today.state + " " + (g.today.attributes.unit_of_measurement ?? "kWh") : "—"}</span></div>
            </div>
          </details>
          <details className="tile group">
            <summary className="flex min-h-20 cursor-pointer list-none items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-cool">
                <FontAwesomeIcon icon={faTemperatureHalf} className="text-lg" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium">Klima</span>
                <span className="block text-sm text-muted-foreground">
                  {g.climate.length === 0 ? "Keine Heizungsdaten" : (() => {
                    const heating = g.climate.filter((e) => e.attributes.hvac_action === "heating").length;
                    const first = g.climate[0]?.attributes.current_temperature;
                    return (first != null ? String(first) + " °C" : "Heizung") + (heating ? " · " + heating + " aktiv" : " · Heizung ruhig");
                  })()}
                </span>
              </span>
              <span className="text-sm text-muted-foreground group-open:hidden">Details</span>
              <span className="hidden text-sm text-muted-foreground group-open:inline">Schließen</span>
            </summary>
            <div className="border-t border-border/50 p-4 text-sm">
              {g.climate.length === 0 ? <span className="text-muted-foreground">Keine Heizungsdaten vorhanden.</span> : g.climate.map((e) => (
                <div key={e.entity_id} className="flex justify-between gap-4 py-1">
                  <span className="truncate">{e.attributes.friendly_name ?? e.entity_id}</span>
                  <span>{e.attributes.current_temperature != null ? String(e.attributes.current_temperature) + " °C" : e.state}</span>
                </div>
              ))}
            </div>
          </details>
        </section>
      )}

      {!editing && (
        <section aria-label="Zuhause aktuell" className="flex flex-col gap-3">
          <WeatherContext weather={g.weather} />
          <HeatingContext
            climate={g.climate}
            security={g.security}
            weather={g.weather}
            persons={g.persons}
            areas={areas}
            selectedRoom={null}
            call={actionCall}
          />
          <SmartHomeCoach
            connection={status}
            pv={g.pv}
            power={g.power}
            weather={g.weather}
            climate={g.climate}
            security={g.security}
            areas={areas}
            openCount={openSec}
            lightsOn={lightsOn}
            smokeAlarm={smokeAlarm}
            peopleHome={g.persons.filter((e) => e.state === "home").length}
            hour={hour}
            lights={g.lights}
            call={actionCall}
            states={states}
            load={fetchStateChanges}
            generate={generateAiText}
          />
        </section>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        {(["main", "side"] as const).map((column) => (
          <div key={column} className={cn("flex flex-col gap-8", column === "main" ? "lg:col-span-8" : "lg:col-span-4")}>
            {layout[column].filter((id) => !simple || editing || (SIMPLE_WIDGETS as readonly string[]).includes(id)).map((id) => (
              <WidgetFrame
                key={id}
                label={WIDGETS.find((w) => w.id === id)?.label ?? id}
                editing={editing}
                hidden={layout.hidden.includes(id)}
                canMoveLeft={column === "side"}
                canMoveRight={column === "main"}
                onShift={(delta) => updateLayout((l) => shiftWidget(l, id, delta))}
                onMoveColumn={(target) => updateLayout((l) => moveWidget(l, id, target, l[target].length))}
                onToggleHidden={() => updateLayout((l) => toggleHidden(l, id))}
              >
                {widgets[id]}
              </WidgetFrame>
            ))}
          </div>
        ))}
      </div>
      {simple && !editing && (
        <details className="tile group p-4">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-medium [&::-webkit-details-marker]:hidden">
            <span>Mehr anzeigen: Verbrauch, Auswertungen, Tipps</span>
            <span className="text-base text-muted-foreground group-open:hidden">Öffnen</span>
            <span className="hidden text-base text-muted-foreground group-open:inline">Schließen</span>
          </summary>
          <div className="mt-6 grid gap-8 lg:grid-cols-2">
            {[...layout.main, ...layout.side].filter((id) => !layout.hidden.includes(id) && !(SIMPLE_WIDGETS as readonly string[]).includes(id)).map((id) => <div key={id}>{widgets[id]}</div>)}
          </div>
        </details>
      )}
      <SmokeAlarmOverlay alarms={g.smoke.filter((e) => e.state === "on")} />
      <NightClock now={now} />
      <SettingsDialog
        key={open ? "o" : "c"}
        open={open}
        onOpenChange={setOpen}
        config={config}
        states={states}
        registry={registry}
        alwaysOnIds={alwaysOnIds}
        onAlwaysOnChange={updateAlwaysOn}
        simple={simple}
        onSimpleChange={(on) => { setSimple(on); saveSimpleMode(on); }}
        style={style}
        onStyleChange={(value) => { setStyle(value); saveDashboardStyle(value); }}
        price={price}
        onPriceChange={(value) => { setPrice(value); saveEnergyPrice(value); }}
        onSave={(c) => {
          saveConfig(c);
          setConfig(c);
        }}
      />
    </main>
  );
}
