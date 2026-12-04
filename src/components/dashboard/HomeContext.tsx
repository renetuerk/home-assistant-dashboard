import { Cloud, CloudRain, CloudSun, Droplets, Flame, Home, Moon, Sun, Thermometer, Wind } from "lucide-react";
import { cn } from "@/lib/utils";
import type { HassEntity } from "@/lib/ha";

type Call = (domain: string, service: string, data: Record<string, any>) => void;

const weatherIcon: Record<string, typeof Sun> = {
  sunny: Sun,
  "clear-night": Moon,
  partlycloudy: CloudSun,
  cloudy: Cloud,
  rainy: CloudRain,
  pouring: CloudRain,
  snowy: Cloud,
  lightning: CloudRain,
};

const weatherText: Record<string, string> = {
  sunny: "Sonnig",
  "clear-night": "Klar",
  partlycloudy: "Teils bewölkt",
  cloudy: "Bewölkt",
  rainy: "Regen",
  pouring: "Starkregen",
  snowy: "Schnee",
  fog: "Nebel",
  windy: "Windig",
  lightning: "Gewitter",
};

function temperature(value: unknown) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function formatTemperature(value: number | null) {
  return value == null ? "–" : `${value.toLocaleString("de-DE", { maximumFractionDigits: 1 })} °C`;
}

export function WeatherContext({ weather }: { weather?: HassEntity }) {
  if (!weather) return null;
  const Icon = weatherIcon[weather.state] ?? Cloud;
  const temp = temperature(weather.attributes.temperature);
  const humidity = temperature(weather.attributes.humidity);
  const wind = temperature(weather.attributes.wind_speed);

  return (
    <section aria-label="Aktuelles Wetter" className="tile flex flex-wrap items-center gap-x-5 gap-y-3 px-4 py-3.5 sm:px-5">
      <div className="flex items-center gap-3">
        <Icon className="size-8 text-primary" strokeWidth={1.5} />
        <div>
          <div className="font-display text-3xl leading-none">{formatTemperature(temp)}</div>
          <div className="mt-1 text-sm text-muted-foreground">{weatherText[weather.state] ?? weather.state}</div>
        </div>
      </div>
      <div className="hidden h-9 w-px bg-border sm:block" />
      {humidity != null && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Droplets className="size-4 text-cool" />
          <span>{humidity.toLocaleString("de-DE", { maximumFractionDigits: 0 })} %</span>
        </div>
      )}
      {wind != null && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Wind className="size-4" />
          <span>{wind.toLocaleString("de-DE", { maximumFractionDigits: 0 })} km/h</span>
        </div>
      )}
      <span className="ml-auto hidden text-xs text-muted-foreground lg:inline">Aktuelles Wetter</span>
    </section>
  );
}

export function RoomStrip({
  rooms,
  selected,
  onSelect,
}: {
  rooms: string[];
  selected: string | null;
  onSelect: (room: string | null) => void;
}) {
  if (rooms.length <= 1) return null;

  return (
    <nav aria-label="Räume" className="flex min-w-0 items-center gap-2 overflow-x-auto pb-1">
      <button
        type="button"
        aria-current={selected === null ? "page" : undefined}
        onClick={() => onSelect(null)}
        className={cn(
          "flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm transition-colors",
          selected === null
            ? "border-primary bg-primary text-primary-foreground"
            : "border-border bg-secondary text-muted-foreground hover:bg-accent hover:text-foreground",
        )}
      >
        <Home className="size-4" />
        Zuhause
      </button>
      {rooms.map((room) => (
        <button
          key={room}
          type="button"
          aria-current={selected === room ? "page" : undefined}
          onClick={() => onSelect(room)}
          className={cn(
            "h-10 shrink-0 rounded-full border px-4 text-sm transition-colors",
            selected === room
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-secondary text-muted-foreground hover:bg-accent hover:text-foreground",
          )}
        >
          {room}
        </button>
      ))}
    </nav>
  );
}

type HeatingItem = {
  entity: HassEntity;
  room: string | null;
  current: number;
  target: number;
  heating: boolean;
  windowOpen: boolean;
};

function isHeating(e: HassEntity) {
  return e.attributes.hvac_action === "heating" || e.state === "heating";
}

function isOpenWindow(e: HassEntity) {
  return e.domain === "binary_sensor" && e.attributes.device_class === "window" && e.state === "on";
}

function heatingText(item: HeatingItem, outside: number | null, nobodyHome: boolean) {
  const delta = item.target - item.current;
  if (item.windowOpen && item.heating) {
    return {
      title: "Fenster prüfen",
      detail: `${item.room ?? item.entity.attributes.friendly_name ?? "Raum"}: ${formatTemperature(item.current)} · Ziel ${formatTemperature(item.target)}`,
      action: "Fenster schließen, damit die Heizung effizient arbeiten kann.",
      tone: "text-primary",
    };
  }
  if (delta >= 1 && !item.heating) {
    return {
      title: "Raum wird kühl",
      detail: `${item.room ?? item.entity.attributes.friendly_name ?? "Raum"}: ${formatTemperature(item.current)} · Ziel ${formatTemperature(item.target)}`,
      action: outside != null && outside <= 8 ? "Bei Bedarf die Heizung prüfen." : "Die Raumtemperatur beobachten.",
      tone: "text-primary",
    };
  }
  if (item.heating) {
    return {
      title: "Heizung läuft",
      detail: `${item.room ?? item.entity.attributes.friendly_name ?? "Raum"}: ${formatTemperature(item.current)} · Ziel ${formatTemperature(item.target)}`,
      action: "Alles passt. Ich würde aktuell nichts ändern.",
      tone: "text-primary",
    };
  }
  if (nobodyHome && outside != null && outside <= 8) {
    return {
      title: "Absenkbetrieb sinnvoll",
      detail: `${item.room ?? item.entity.attributes.friendly_name ?? "Raum"}: ${formatTemperature(item.current)} · draußen ${formatTemperature(outside)}`,
      action: "Wenn niemand zuhause ist, kann die Temperatur abgesenkt werden.",
      tone: "text-muted-foreground",
    };
  }
  return {
    title: outside != null && outside >= 14 ? "Heizung derzeit kaum nötig" : "Alles passt",
    detail: `${item.room ?? item.entity.attributes.friendly_name ?? "Raum"}: ${formatTemperature(item.current)} · Ziel ${formatTemperature(item.target)}`,
    action: "Kein Eingriff nötig.",
    tone: "text-success",
  };
}

export function HeatingContext({
  climate,
  security,
  weather,
  persons,
  areas,
  selectedRoom,
  onOpenRoom,
  call,
}: {
  climate: HassEntity[];
  security: HassEntity[];
  weather?: HassEntity;
  persons: HassEntity[];
  areas: Record<string, string>;
  selectedRoom: string | null;
  onOpenRoom?: (room: string) => void;
  call?: Call;
}) {
  const outside = temperature(weather?.attributes.temperature);
  const nobodyHome = persons.length > 0 && !persons.some((e) => e.state === "home");
  const windows = security.filter(isOpenWindow);
  const source = selectedRoom ? climate.filter((e) => areas[e.entity_id] === selectedRoom) : climate;
  const items = source
    .map((entity) => {
      const current = temperature(entity.attributes.current_temperature);
      const target = temperature(entity.attributes.temperature);
      if (current == null || target == null) return null;
      const room = areas[entity.entity_id] ?? entity.attributes.friendly_name ?? null;
      return {
        entity,
        room,
        current,
        target,
        heating: isHeating(entity),
        windowOpen: windows.some((w) => areas[w.entity_id] === room),
      } satisfies HeatingItem;
    })
    .filter((item): item is HeatingItem => item !== null);

  if (!items.length) return null;

  const relevant = items.toSorted((a, b) => (b.target - b.current) - (a.target - a.current));
  const lead = relevant[0]!;
  const message = heatingText(lead, outside, nobodyHome);
  const heatingCount = items.filter((item) => item.heating).length;
  const coldCount = items.filter((item) => item.target - item.current >= 1).length;
  const windowCount = items.filter((item) => item.windowOpen && item.heating).length;

  return (
    <section aria-label="Heizung" className="tile flex flex-col gap-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-start gap-4">
        <div className={cn("grid size-11 shrink-0 place-items-center rounded-full bg-secondary", message.tone)}>
          <Flame className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-2xl">Heizung</h2>
            <span className={cn("rounded-full bg-secondary px-2.5 py-1 text-xs", message.tone)}>
              {heatingCount > 0 ? `${heatingCount} aktiv` : "kein Heizbetrieb"}
            </span>
          </div>
          <p className={cn("mt-1 text-lg font-medium", message.tone)}>{message.title}</p>
          <p className="mt-1 text-sm text-muted-foreground">{message.detail}</p>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        <div className="rounded-xl bg-secondary px-3 py-2.5">
          <div className="flex items-center gap-2 text-xs text-muted-foreground"><Thermometer className="size-3.5" /> Außen</div>
          <div className="mt-1 font-medium">{formatTemperature(outside)}</div>
        </div>
        <div className="rounded-xl bg-secondary px-3 py-2.5">
          <div className="flex items-center gap-2 text-xs text-muted-foreground"><Flame className="size-3.5" /> Betrieb</div>
          <div className="mt-1 font-medium">{heatingCount > 0 ? `${heatingCount} Raum${heatingCount === 1 ? "" : "e"} heizt` : "Heizung aus"}</div>
        </div>
        <div className="rounded-xl bg-secondary px-3 py-2.5">
          <div className="flex items-center gap-2 text-xs text-muted-foreground"><Thermometer className="size-3.5" /> Temperatur</div>
          <div className="mt-1 font-medium">{coldCount > 0 ? `${coldCount} Raum${coldCount === 1 ? "" : "e"} unter Ziel` : "Alle im Zielbereich"}</div>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {relevant.map((item) => {
          const label = item.room ?? item.entity.attributes.friendly_name ?? "Raum";
          const set = (target: number) => call?.("climate", "set_temperature", { entity_id: item.entity.entity_id, temperature: target });
          return (
            <div key={item.entity.entity_id} className={cn("rounded-2xl bg-secondary p-4", item.heating && "ring-1 ring-primary/30")}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{label}</div>
                  <div className="mt-1 flex items-baseline gap-1">
                    <span className="font-display text-4xl leading-none">{item.current.toLocaleString("de-DE", { maximumFractionDigits: 1 })}</span>
                    <span className="text-sm text-muted-foreground">°C</span>
                  </div>
                </div>
                <span className={cn("rounded-full px-2.5 py-1 text-xs", item.heating ? "bg-primary/10 text-primary" : "bg-background text-muted-foreground")}>
                  {item.heating ? "Heizt" : item.entity.state === "off" ? "Aus" : "Bereit"}
                </span>
              </div>
              <div className="mt-4 flex items-center justify-between rounded-full bg-background p-1">
                <button type="button" disabled={!call} onClick={() => set(item.target - 0.5)} className="grid size-10 place-items-center rounded-full hover:bg-accent disabled:opacity-40" aria-label={`In ${label} kälter`}>−</button>
                <span className="text-sm">Ziel {item.target.toLocaleString("de-DE", { maximumFractionDigits: 1 })}°</span>
                <button type="button" disabled={!call} onClick={() => set(item.target + 0.5)} className="grid size-10 place-items-center rounded-full hover:bg-accent disabled:opacity-40" aria-label={`In ${label} wärmer`}>+</button>
              </div>
            </div>
          );
        })}
      </div>

      {(windowCount > 0 || nobodyHome || onOpenRoom) && (
        <div className="flex flex-wrap items-center gap-2 border-t border-border/50 pt-3">
          {windowCount > 0 && (
            <span className="text-sm text-primary">
              {windowCount} Fenster bei laufender Heizung
            </span>
          )}
          {nobodyHome && outside != null && outside <= 8 && (
            <span className="text-sm text-muted-foreground">Niemand zuhause · Absenken prüfen</span>
          )}
          {selectedRoom && onOpenRoom && (
            <button type="button" onClick={() => onOpenRoom(selectedRoom)} className="ml-auto rounded-lg bg-secondary px-3 py-2 text-xs font-medium hover:bg-accent">
              {selectedRoom} öffnen
            </button>
          )}
        </div>
      )}
    </section>
  );
}
