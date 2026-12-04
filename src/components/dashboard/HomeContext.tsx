import { Cloud, CloudRain, CloudSun, Droplets, Flame, Home, Moon, Sun, Wind } from "lucide-react";
import { cn } from "@/lib/utils";
import type { HassEntity } from "@/lib/ha";

type Call = (domain: string, service: string, data: Record<string, any>) => void;

const weatherIcon: Record<string, typeof Sun> = {
  sunny: Sun, "clear-night": Moon, partlycloudy: CloudSun, cloudy: Cloud, rainy: CloudRain,
  pouring: CloudRain, snowy: Cloud, lightning: CloudRain,
};
const weatherText: Record<string, string> = {
  sunny: "Sonnig", "clear-night": "Klar", partlycloudy: "Teils bewölkt", cloudy: "Bewölkt",
  rainy: "Regen", pouring: "Starkregen", snowy: "Schnee", fog: "Nebel", windy: "Windig", lightning: "Gewitter",
};

function temperature(value: unknown) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}
function formatTemperature(value: number | null) {
  return value == null ? "–" : `${value.toLocaleString("de-DE", { maximumFractionDigits: 1 })} °C`;
}

export function WeatherContext({ weather }: { weather?: HassEntity | undefined }) {
  if (!weather) return null;
  const Icon = weatherIcon[weather.state] ?? Cloud;
  const temp = temperature(weather.attributes.temperature);
  const humidity = temperature(weather.attributes.humidity);
  const wind = temperature(weather.attributes.wind_speed);

  return (
    <section aria-label="Aktuelles Wetter" className="tile flex min-h-0 items-center gap-4 px-4 py-2.5">
      <div className="flex min-w-0 items-center gap-3">
        <Icon className="size-6 shrink-0 text-primary" strokeWidth={1.5} />
        <div className="flex items-baseline gap-2">
          <span className="font-display text-2xl leading-none">{formatTemperature(temp)}</span>
          <span className="truncate text-sm text-muted-foreground">{weatherText[weather.state] ?? weather.state}</span>
        </div>
      </div>
      <div className="ml-auto flex items-center gap-4 text-sm text-muted-foreground">
        {humidity != null && <span className="flex items-center gap-1.5"><Droplets className="size-4 text-cool" />{humidity.toLocaleString("de-DE", { maximumFractionDigits: 0 })} %</span>}
        {wind != null && <span className="flex items-center gap-1.5"><Wind className="size-4" />{wind.toLocaleString("de-DE", { maximumFractionDigits: 0 })} km/h</span>}
      </div>
    </section>
  );
}

export function RoomStrip({ rooms, selected, onSelect }: {
  rooms: string[]; selected: string | null; onSelect: (room: string | null) => void;
}) {
  if (rooms.length <= 1) return null;
  return (
    <nav aria-label="Räume" className="flex min-w-0 items-center gap-2 overflow-x-auto">
      <button type="button" aria-current={selected === null ? "page" : undefined} onClick={() => onSelect(null)}
        className={cn("flex h-9 shrink-0 items-center gap-2 rounded-full border px-3.5 text-sm transition-colors",
          selected === null ? "border-primary bg-primary text-primary-foreground" : "border-border bg-secondary text-muted-foreground hover:bg-accent hover:text-foreground")}>
        <Home className="size-4" />Zuhause
      </button>
      {rooms.map((room) => (
        <button key={room} type="button" aria-current={selected === room ? "page" : undefined} onClick={() => onSelect(room)}
          className={cn("h-9 shrink-0 rounded-full border px-3.5 text-sm transition-colors",
            selected === room ? "border-primary bg-primary text-primary-foreground" : "border-border bg-secondary text-muted-foreground hover:bg-accent hover:text-foreground")}>
          {room}
        </button>
      ))}
    </nav>
  );
}

type HeatingItem = { entity: HassEntity; room: string | null; current: number; target: number; heating: boolean; windowOpen: boolean; };
function isHeating(e: HassEntity) { return e.attributes.hvac_action === "heating" || e.state === "heating"; }
const EXCLUDED_HEATING_ROOMS = new Set(["garage"]);
function isOpenWindow(e: HassEntity) {
  return e.entity_id.startsWith("binary_sensor.") && e.attributes.device_class === "window" && e.state === "on";
}
function heatingText(item: HeatingItem, outside: number | null, nobodyHome: boolean) {
  const delta = item.target - item.current;
  if (item.windowOpen && item.heating) return { title: "Fenster prüfen", tone: "text-primary" };
  if (delta >= 1 && !item.heating) return { title: "Raum wird kühl", tone: "text-primary" };
  if (item.heating) return { title: "Heizung läuft", tone: "text-primary" };
  if (nobodyHome && outside != null && outside <= 8) return { title: "Absenken prüfen", tone: "text-muted-foreground" };
  return { title: outside != null && outside >= 14 ? "Kaum nötig" : "Alles passt", tone: "text-success" };
}

export function HeatingContext({ climate, security, weather, persons, areas, selectedRoom, onOpenRoom, call }: {
  climate: HassEntity[]; security: HassEntity[]; weather?: HassEntity | undefined; persons: HassEntity[];
  areas: Record<string, string>; selectedRoom: string | null; onOpenRoom?: (room: string) => void; call?: Call;
}) {
  const outside = temperature(weather?.attributes.temperature);
  const nobodyHome = persons.length > 0 && !persons.some((e) => e.state === "home");
  const windows = security.filter(isOpenWindow);
  const source = selectedRoom ? climate.filter((e) => areas[e.entity_id] === selectedRoom) : climate;
  const items = source.map((entity) => {
    const current = temperature(entity.attributes.current_temperature);
    const target = temperature(entity.attributes.temperature);
    if (current == null || target == null) return null;
    const room = areas[entity.entity_id] ?? entity.attributes.friendly_name ?? null;
    if (room && EXCLUDED_HEATING_ROOMS.has(room.trim().toLocaleLowerCase("de"))) return null;
    return { entity, room, current, target, heating: isHeating(entity), windowOpen: windows.some((w) => areas[w.entity_id] === room) } satisfies HeatingItem;
  }).filter((item): item is HeatingItem => item !== null);

  if (!items.length) return null;
  const relevant = [...items].sort((a, b) => (b.target - b.current) - (a.target - a.current));
  const lead = relevant[0]!;
  const message = heatingText(lead, outside, nobodyHome);
  const heatingCount = items.filter((item) => item.heating).length;
  const windowCount = items.filter((item) => item.windowOpen && item.heating).length;

  return (
    <section aria-label="Heizung" className="tile min-h-0 px-4 py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <div className={cn("grid size-8 shrink-0 place-items-center rounded-full bg-secondary", message.tone)}><Flame className="size-4" /></div>
        <h2 className="font-display text-xl">Heizung</h2>
        <span className={cn("rounded-full bg-secondary px-2 py-0.5 text-xs", message.tone)}>{heatingCount > 0 ? `${heatingCount} aktiv` : "kein Heizbetrieb"}</span>
        <span className={cn("ml-auto text-sm font-medium", message.tone)}>{message.title}</span>
      </div>

      <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {relevant.map((item) => {
          const label = item.room ?? item.entity.attributes.friendly_name ?? "Raum";
          const set = (target: number) => call?.("climate", "set_temperature", { entity_id: item.entity.entity_id, temperature: target });
          return (
            <div key={item.entity.entity_id} className={cn("rounded-lg bg-secondary px-3 py-2", item.heating && "ring-1 ring-primary/30")}>
              <div className="flex items-center justify-between gap-2">
                <span className="min-w-0 truncate text-sm font-medium">{label}</span>
                <span className={cn("shrink-0 rounded-full px-1.5 py-0.5 text-[10px]", item.heating ? "bg-primary/10 text-primary" : "bg-background text-muted-foreground")}>
                  {item.heating ? "Heizt" : item.entity.state === "off" ? "Aus" : "Bereit"}
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between gap-2">
                <span className="font-display text-xl leading-none">
                  {item.current.toLocaleString("de-DE", { maximumFractionDigits: 1 })}°
                  <span className="mx-1 text-muted-foreground">→</span>
                  <span className="text-sm font-normal">Ziel {item.target.toLocaleString("de-DE", { maximumFractionDigits: 1 })}°</span>
                </span>
                <div className="flex shrink-0 items-center rounded-full bg-background p-0.5">
                  <button type="button" disabled={!call} onClick={() => set(item.target - 0.5)} className="grid size-6 place-items-center rounded-full text-sm hover:bg-accent disabled:opacity-40" aria-label={`In ${label} kälter`}>−</button>
                  <button type="button" disabled={!call} onClick={() => set(item.target + 0.5)} className="grid size-6 place-items-center rounded-full text-sm hover:bg-accent disabled:opacity-40" aria-label={`In ${label} wärmer`}>+</button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {(windowCount > 0 || (nobodyHome && outside != null && outside <= 8) || (selectedRoom && onOpenRoom)) && (
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border/50 pt-2">
          {windowCount > 0 && <span className="text-xs text-primary">{windowCount} Fenster bei laufender Heizung</span>}
          {nobodyHome && outside != null && outside <= 8 && <span className="text-xs text-muted-foreground">Niemand zuhause · Absenken prüfen</span>}
          {selectedRoom && onOpenRoom && <button type="button" onClick={() => onOpenRoom(selectedRoom)} className="ml-auto rounded-lg bg-secondary px-2.5 py-1 text-xs font-medium hover:bg-accent">{selectedRoom} öffnen</button>}
        </div>
      )}
    </section>
  );
}
