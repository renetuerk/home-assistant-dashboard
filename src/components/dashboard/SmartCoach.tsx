import { Flame, Lightbulb, ShieldCheck, Sparkles, Sun, Thermometer, Wind, Zap, Power } from "lucide-react";
import type { HassEntity } from "@/lib/ha";
import { cn } from "@/lib/utils";

type Props = {
  connection: "demo" | "connecting" | "connected" | "error";
  pv?: HassEntity | undefined;
  power?: HassEntity | undefined;
  weather?: HassEntity | undefined;
  climate?: HassEntity[];
  security?: HassEntity[];
  areas?: Record<string, string>;
  openCount: number;
  lightsOn: number;
  smokeAlarm: number;
  peopleHome: number;
  hour: number;
  lights?: HassEntity[];
  call?: (domain: string, service: string, data: Record<string, any>) => void;
};

function powerValue(entity?: HassEntity) {
  const value = Number(entity?.state);
  const unit = String(entity?.attributes.unit_of_measurement ?? "");
  if (!Number.isFinite(value)) return 0;
  return unit === "kW" ? value * 1000 : value;
}

function temperature(value: unknown) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function formatTemperature(value: number | null) {
  return value == null ? "–" : `${value.toLocaleString("de-DE", { maximumFractionDigits: 1 })} °C`;
}

function isHeating(entity: HassEntity) {
  return entity.attributes.hvac_action === "heating" || entity.state === "heating";
}

function isOpenWindow(entity: HassEntity) {
  return entity.entity_id.startsWith("binary_sensor.") && entity.attributes.device_class === "window" && entity.state === "on";
}

const EXCLUDED_HEATING_ROOMS = new Set(["garage"]);

export function SmartCoach({
  connection,
  pv,
  power,
  weather,
  climate = [],
  security = [],
  areas = {},
  openCount,
  lightsOn,
  smokeAlarm,
  peopleHome,
  hour,
  lights = [],
  call,
}: Props) {
  const pvW = Math.max(0, powerValue(pv));
  const useW = Math.max(0, powerValue(power));
  const surplusW = Math.max(0, pvW - useW);
  const weatherState = weather?.state ?? "";
  const outside = temperature(weather?.attributes.temperature);
  const rain = ["rainy", "pouring", "snowy", "lightning"].includes(weatherState);
  const evening = hour >= 18;
  const night = hour >= 22 || hour < 6;

  const heatingItems = climate
    .map((entity) => {
      const room = areas[entity.entity_id] ?? entity.attributes.friendly_name ?? "";
      if (EXCLUDED_HEATING_ROOMS.has(room.trim().toLocaleLowerCase("de"))) return null;
      const current = temperature(entity.attributes.current_temperature);
      const target = temperature(entity.attributes.temperature);
      if (current == null || target == null) return null;
      return {
        entity,
        room,
        current,
        target,
        heating: isHeating(entity),
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const windows = security.filter(isOpenWindow);
  const heatingWindowOpen = heatingItems.some((item) =>
    windows.some((window) => areas[window.entity_id] === item.room),
  );
  const coldRooms = heatingItems
    .filter((item) => item.target - item.current >= 1)
    .sort((a, b) => (b.target - b.current) - (a.target - a.current));
  const heatingRunning = heatingItems.some((item) => item.heating);
  const nobodyHome = peopleHome === 0;
  const canAct = connection === "connected" || connection === "demo";

  let icon = Sparkles;
  let title = "Alles ruhig";
  let text = "Im Moment gibt es nichts Wichtiges zu tun.";
  let detail = "Ich beobachte dein Zuhause und melde mich, wenn etwas auffällt.";
  let tone = "text-success";
  let action = "Du musst gerade nichts tun.";
  let priority = "Beobachtung";

  // Smart Coach is the single priority layer: safety → heating → presence → energy → weather → calm.
  if (!canAct) {
    icon = Zap;
    title = "Verbindung prüfen";
    text = "Home Assistant ist gerade nicht verbunden.";
    detail = "Die Live-Daten können deshalb unvollständig sein.";
    tone = "text-destructive";
    action = "Prüfe zuerst die Verbindung zu Home Assistant.";
    priority = "Wichtig";
  } else if (smokeAlarm > 0) {
    icon = ShieldCheck;
    title = "Bitte sofort prüfen";
    text = `${smokeAlarm} Rauchmelder melden einen Alarm.`;
    detail = "Bitte zuerst die Meldung vor Ort prüfen.";
    tone = "text-destructive";
    action = "Prüfe den betroffenen Rauchmelder vor Ort.";
    priority = "Sofort";
  } else if (heatingWindowOpen) {
    icon = Flame;
    title = "Heizung und Fenster prüfen";
    text = "Ein Fenster ist geöffnet, während ein Heizkreis läuft.";
    detail = "Dadurch geht unnötig Wärme verloren.";
    tone = "text-primary";
    action = "Fenster schließen oder die Heizung im betroffenen Raum prüfen.";
    priority = "Heizung";
  } else if (coldRooms.length > 0) {
    const room = coldRooms[0]!;
    icon = Thermometer;
    title = "Ein Raum wird kühl";
    text = `${room.room || "Ein Raum"} hat ${formatTemperature(room.current)} bei einem Ziel von ${formatTemperature(room.target)}.`;
    detail = outside != null
      ? `Draußen sind es ${formatTemperature(outside)}. ${room.heating ? "Die Heizung läuft bereits." : "Die Heizung läuft dort derzeit nicht."}`
      : room.heating
        ? "Die Heizung läuft bereits."
        : "Die Heizung läuft dort derzeit nicht.";
    tone = "text-cool";
    action = room.heating ? "Aktuell nichts ändern – die Raumtemperatur beobachten." : "Heizung im betroffenen Raum prüfen.";
    priority = "Heizung";
  } else if (nobodyHome && heatingRunning && outside != null && outside <= 8) {
    icon = Flame;
    title = "Absenken kann sinnvoll sein";
    text = "Niemand ist zuhause und die Heizung läuft.";
    detail = `Draußen sind es ${formatTemperature(outside)}.`;
    tone = "text-primary";
    action = "Prüfe, ob die Raumtemperaturen während der Abwesenheit abgesenkt werden können.";
    priority = "Heizung";
  } else if (openCount > 0) {
    icon = ShieldCheck;
    title = "Ein Blick lohnt sich";
    text = `${openCount} ${openCount === 1 ? "Meldung ist" : "Meldungen sind"} noch offen.`;
    detail = "Prüfe Türen, Fenster oder Abdeckungen, bevor du das Haus verlässt.";
    tone = "text-primary";
    action = "Prüfe die offenen Türen oder Fenster.";
    priority = "Hinweis";
  } else if (nobodyHome && lightsOn > 0) {
    icon = Lightbulb;
    title = "Niemand zuhause";
    text = `${lightsOn} ${lightsOn === 1 ? "Licht ist" : "Lichter sind"} noch eingeschaltet.`;
    detail = "Wenn niemand zuhause ist, müssen diese Lichter vermutlich nicht weiter brennen.";
    tone = "text-primary";
    action = "Schalte nicht benötigte Lichter aus.";
    priority = "Energiesparen";
  } else if (surplusW >= 450) {
    icon = Sun;
    title = "Guter Zeitpunkt für PV";
    text = `Du hast gerade etwa ${Math.round(surplusW).toLocaleString("de-DE")} W PV-Überschuss.`;
    detail = "Wenn möglich, verschiebe einen flexiblen Verbraucher in diese Zeit.";
    tone = "text-primary";
    action = "Wenn möglich, starte jetzt einen flexiblen Verbraucher.";
    priority = "Guter Zeitpunkt";
  } else if (night && lightsOn >= 2) {
    icon = Lightbulb;
    title = "Gute Nacht";
    text = `${lightsOn} Lichter sind noch eingeschaltet.`;
    detail = "In der Nacht lohnt sich ein kurzer Blick auf nicht benötigte Beleuchtung.";
    tone = "text-primary";
    action = "Schalte nicht benötigte Lichter aus.";
    priority = "Energiesparen";
  } else if (rain) {
    icon = Wind;
    title = "Heute besser drinnen";
    text = "Draußen ist Regen oder unbeständiges Wetter.";
    detail = outside != null ? `Aktuell sind es ${formatTemperature(outside)}.` : "Ein Blick auf die Wettervorhersage lohnt sich.";
    tone = "text-cool";
    action = "Plane heute eher Aktivitäten im Haus.";
    priority = "Wetter";
  } else if (nobodyHome && evening) {
    icon = ShieldCheck;
    title = "Niemand zuhause";
    text = "Es ist Abend und aktuell ist niemand zuhause.";
    detail = "Ein kurzer Blick auf Türen, Fenster und Geräte kann sinnvoll sein.";
    action = "Prüfe vor dem Weggehen, ob alles sicher und ausgeschaltet ist.";
    priority = "Abwesenheit";
    tone = "text-primary";
  } else if (lightsOn >= 3) {
    icon = Lightbulb;
    title = "Kleiner Energiespar-Tipp";
    text = `${lightsOn} Lichter sind gerade eingeschaltet.`;
    detail = "Wenn Räume nicht genutzt werden, kannst du einige davon ausschalten.";
    tone = "text-primary";
    action = "Schalte nicht benötigte Lichter aus.";
    priority = "Energiesparen";
  } else if (outside != null && outside < 17) {
    icon = Thermometer;
    title = "Es ist eher kühl";
    text = `Draußen sind es ${formatTemperature(outside)}.`;
    detail = "Wenn es zuhause ebenfalls kühl ist, prüfe die Heizung.";
    tone = "text-cool";
    action = "Prüfe bei Bedarf die Heizung.";
    priority = "Temperatur";
  }

  const Icon = icon;
  const canSwitchOffLights = canAct && lightsOn > 0 && lights.some((e) => e.state === "on");
  const coldRoom = coldRooms[0];
  const canAdjustHeating = canAct && !!call;
  const raiseHeating = () => {
    if (!coldRoom || !call) return;
    const max = temperature(coldRoom.entity.attributes.max_temp) ?? 30;
    const target = Math.min(max, Math.round((coldRoom.target + 0.5) * 2) / 2);
    call("climate", "set_temperature", { entity_id: coldRoom.entity.entity_id, temperature: target });
  };
  const lowerHeating = () => {
    if (!coldRoom || !call) return;
    const min = temperature(coldRoom.entity.attributes.min_temp) ?? 5;
    const target = Math.max(min, Math.round((coldRoom.target - 0.5) * 2) / 2);
    call("climate", "set_temperature", { entity_id: coldRoom.entity.entity_id, temperature: target });
  };
  const lowerAllHeating = () => {
    if (!call) return;
    heatingItems.filter((item) => item.heating).forEach((item) => {
      const min = temperature(item.entity.attributes.min_temp) ?? 5;
      const target = Math.max(min, Math.round((item.target - 2) * 2) / 2);
      call("climate", "set_temperature", { entity_id: item.entity.entity_id, temperature: target });
    });
  };
  const switchOffLights = () => {
    if (!call) return;
    const onLights = lights.filter((e) => e.state === "on");
    if (onLights.length === 0) return;
    call("light", "turn_off", { entity_id: onLights.map((e) => e.entity_id) });
  };

  return (
    <section aria-label="Smart Coach" className="tile p-5 sm:p-6">
      <div className="flex items-start gap-4">
        <div className={cn("grid size-12 shrink-0 place-items-center rounded-full bg-secondary", tone)}>
          <Icon className="size-6" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-2xl font-normal">Smart Coach</h2>
            <span className="rounded-full bg-secondary px-2.5 py-1 text-xs text-muted-foreground">Für dich</span>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <p className={cn("text-xl font-medium leading-snug", tone)}>{title}</p>
            <span className="rounded-full bg-secondary px-2.5 py-1 text-xs text-muted-foreground">{priority}</span>
          </div>
          <p className="mt-1 text-base leading-relaxed">{text}</p>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{detail}</p>
          <div className="mt-4 rounded-xl bg-secondary/60 px-4 py-3">
            <p className="text-sm font-medium">Mein Vorschlag</p>
            <p className="mt-1 text-sm leading-relaxed">{action}</p>
            {priority === "Heizung" && coldRoom && coldRoom.target - coldRoom.current >= 1 && canAdjustHeating && (
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={raiseHeating} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-transform active:scale-[0.98]">
                  <Flame className="size-4" />
                  Zieltemperatur +0,5 °
                </button>
                <button type="button" onClick={lowerHeating} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-secondary px-4 py-2 text-sm font-medium transition-transform active:scale-[0.98]">
                  Zieltemperatur −0,5 °
                </button>
              </div>
            )}
            {priority === "Heizung" && nobodyHome && heatingRunning && outside != null && outside <= 8 && canAdjustHeating && (
              <button type="button" onClick={lowerAllHeating} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-transform active:scale-[0.98]">
                <Flame className="size-4" />
                Heizung um 2 °C absenken
              </button>
            )}
            {canSwitchOffLights && (peopleHome === 0 || night || lightsOn >= 3) && (
              <button
                type="button"
                onClick={switchOffLights}
                className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-transform active:scale-[0.98]"
              >
                <Power className="size-4" />
                Alle eingeschalteten Lichter ausschalten
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
