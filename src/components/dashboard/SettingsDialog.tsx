import { useEffect, useState, type ReactNode } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ChevronDown, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { HaConfig, HassEntity } from "@/lib/ha";
import { Checkbox } from "@/components/ui/checkbox";
import { consumerMeters } from "@/lib/ha-consumers";
import { cameraMotionCandidates } from "@/lib/ha-camera-motion";
import { dashboardDevices, type EntityRegistryEntry } from "@/lib/ha-devices";
import { dashboardStyles, type DashboardStyle } from "@/lib/dashboard-appearance";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PRODUCT_VERSION } from "@/lib/version";

const fieldClass = "h-12 rounded-xl px-4 text-base md:text-base";

function SettingsSection({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card/40 p-4 sm:p-5">
      <div className="space-y-1">
        <h3 className="text-lg font-semibold">{title}</h3>
        {description && <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">{description}</p>}
      </div>
      {children}
    </section>
  );
}

export function SettingsDialog({
  open,
  onOpenChange,
  config,
  onSave,
  style,
  onStyleChange,
  price,
  onPriceChange,
  states,
  registry,
  alwaysOnIds,
  onAlwaysOnChange,
  simple,
  onSimpleChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  config: HaConfig | null;
  onSave: (c: HaConfig | null) => void;
  style: DashboardStyle;
  onStyleChange: (style: DashboardStyle) => void;
  price: number;
  onPriceChange: (price: number) => void;
  states: Record<string, HassEntity>;
  registry: EntityRegistryEntry[];
  alwaysOnIds: readonly string[];
  onAlwaysOnChange: (ids: string[]) => void;
  simple: boolean;
  onSimpleChange: (on: boolean) => void;
}) {
  const [url, setUrl] = useState(config?.url ?? "http://homeassistant.local:8123");
  const [token, setToken] = useState(config?.token ?? "");
  const [pvEntity, setPvEntity] = useState(config?.pvEntity ?? "");
  const [powerEntity, setPowerEntity] = useState(config?.powerEntity ?? "");
  const [todayEntity, setTodayEntity] = useState(config?.todayEntity ?? "");
  const [monthEntity, setMonthEntity] = useState(config?.monthEntity ?? "");
  const [consumerIds, setConsumerIds] = useState(config?.consumerEntityIds ?? []);
  const [consumerSearch, setConsumerSearch] = useState("");
  const [cameraMotionEntity, setCameraMotionEntity] = useState(config?.cameraMotionEntity ?? "");
  const [alwaysOnSearch, setAlwaysOnSearch] = useState("");
  const [advancedOpen, setAdvancedOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    setUrl(config?.url ?? "http://homeassistant.local:8123");
    setToken(config?.token ?? "");
    setPvEntity(config?.pvEntity ?? "");
    setPowerEntity(config?.powerEntity ?? "");
    setTodayEntity(config?.todayEntity ?? "");
    setMonthEntity(config?.monthEntity ?? "");
    setConsumerIds(config?.consumerEntityIds ?? []);
    setCameraMotionEntity(config?.cameraMotionEntity ?? "");
    setAdvancedOpen(!config);
  }, [open, config]);
  const meters = consumerMeters(states);
  const filteredMeters = meters.filter((e) => {
    const query = consumerSearch.trim().toLocaleLowerCase("de-DE");
    if (!query) return true;
    return `${e.attributes.friendly_name ?? ""} ${e.entity_id}`.toLocaleLowerCase("de-DE").includes(query);
  });
  const switchable = dashboardDevices(states, registry).lights;
  const filteredSwitchable = switchable.filter((e) => {
    const query = alwaysOnSearch.trim().toLocaleLowerCase("de-DE");
    if (!query) return true;
    return `${e.attributes.friendly_name ?? ""} ${e.entity_id}`.toLocaleLowerCase("de-DE").includes(query);
  });
  const switchableIds = [...new Set([
    ...filteredSwitchable.map(e => e.entity_id),
    ...alwaysOnIds.filter(id => !alwaysOnSearch.trim()),
  ])];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[92dvh] max-h-[92dvh] w-[calc(100%-1rem)] max-w-2xl flex-col gap-0 overflow-hidden p-0 sm:rounded-2xl [&>button]:right-3 [&>button]:top-3 [&>button]:grid [&>button]:size-11 [&>button]:place-items-center [&>button]:rounded-xl [&>button]:opacity-100 [&>button_svg]:size-5">
        <DialogHeader className="border-b border-border p-5 pr-16 text-left sm:p-6 sm:pr-16">
          <DialogTitle className="font-display text-3xl font-normal">Einstellungen</DialogTitle>
          <DialogDescription className="text-base leading-relaxed">
            Darstellung, Strompreis und Geräte anpassen. Diese Änderungen gelten sofort.
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5">
          <SettingsSection title="Bedienung und Aussehen">
            <label className="flex min-h-14 cursor-pointer items-start gap-4 rounded-xl bg-secondary p-4">
              <input type="checkbox" className="mt-1 size-6 shrink-0 accent-primary" checked={simple} onChange={(e) => onSimpleChange(e.target.checked)} />
              <span className="text-base"><span className="font-semibold">Einfache Ansicht verwenden</span><span className="mt-1 block leading-relaxed text-muted-foreground">Große Schrift, nur die wichtigsten Informationen und eine Sicherheitsfrage vor dem Öffnen von Toren.</span></span>
            </label>
            <label htmlFor="dashboard-style" className="flex flex-col gap-2 text-base font-medium">
              Farbstil
              <Select value={style} onValueChange={(value) => {
                const selected = dashboardStyles.find((item) => item.id === value);
                if (selected) onStyleChange(selected.id);
              }}>
                <SelectTrigger id="dashboard-style" className={fieldClass}><SelectValue /></SelectTrigger>
                <SelectContent>{dashboardStyles.map((item) => <SelectItem key={item.id} value={item.id} className="min-h-11 px-3 text-base">{item.label}</SelectItem>)}</SelectContent>
              </Select>
            </label>
          </SettingsSection>

          <SettingsSection title="Stromkosten" description="Der Preis wird für die Berechnung Ihrer Stromkosten verwendet.">
            <label htmlFor="energy-price" className="flex flex-col gap-2 text-base font-medium">
              Preis für 1 Kilowattstunde (kWh)
              <span className="relative block">
                <Input
                  id="energy-price"
                  inputMode="decimal"
                  defaultValue={String(price).replace(".", ",")}
                  onChange={(e) => {
                    const value = Number(e.target.value.replace(",", "."));
                    if (Number.isFinite(value) && value >= 0) onPriceChange(value);
                  }}
                  placeholder="0,30"
                  className={`${fieldClass} pr-14`}
                />
                <span aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-base text-muted-foreground">€</span>
              </span>
            </label>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">Zum Beispiel: 0,30 € pro kWh. Ein Komma oder ein Punkt ist möglich.</p>
          </SettingsSection>

          <SettingsSection
            title="Geräte, die immer eingeschaltet bleiben"
            description="Zum Beispiel Kameras oder Steckdosen für wichtige Geräte. Sie werden nicht zum Ausschalten vorgeschlagen und sind gegen versehentliches Schalten gesperrt."
          >
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
              <Input value={alwaysOnSearch} onChange={(e) => setAlwaysOnSearch(e.target.value)} placeholder="Gerät suchen …" aria-label="Gerät suchen" className={`${fieldClass} pl-12`} />
            </div>
            <div className="max-h-64 space-y-2 overflow-y-auto">
              {switchableIds.map(id => <label key={id} className="flex min-h-14 cursor-pointer items-center gap-4 rounded-xl px-3 py-3 text-base hover:bg-secondary/70">
                <Checkbox
                  className="size-6 rounded-md"
                  aria-label={`Immer eingeschaltet: ${String(states[id]?.attributes.friendly_name ?? id)}`}
                  checked={alwaysOnIds.includes(id)}
                  onCheckedChange={checked => onAlwaysOnChange(checked === true ? [...new Set([...alwaysOnIds, id])] : alwaysOnIds.filter(value => value !== id))}
                />
                <span className="min-w-0 break-words font-medium">{states[id]?.attributes.friendly_name ?? id}</span>
              </label>)}
              {!switchableIds.length && <p className="p-3 text-base text-muted-foreground">Kein passendes Gerät gefunden.</p>}
            </div>
          </SettingsSection>

          <details
            className="group rounded-2xl border border-border bg-card/40"
            open={advancedOpen}
            onToggle={(event) => setAdvancedOpen(event.currentTarget.open)}
          >
            <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 p-4 text-base font-semibold sm:p-5">
              <span>Erweiterte Einstellungen<span className="mt-1 block text-sm font-normal text-muted-foreground">Verbindung und technische Sensoren – nur bei Bedarf ändern.</span></span>
              <ChevronDown className="size-6 shrink-0 transition-transform group-open:rotate-180" />
            </summary>
            <div className="flex flex-col gap-4 border-t border-border p-4 sm:p-5">
              <SettingsSection
                title="Home Assistant verbinden"
                description="Adresse und Zugangsschlüssel bleiben nur auf diesem Gerät gespeichert. Einen Zugangsschlüssel erstellen Sie in Home Assistant unter Profil → Sicherheit → „Langlebige Zugangs-Token“."
              >
                <label htmlFor="ha-url" className="flex flex-col gap-2 text-base font-medium">
                  Adresse von Home Assistant
                  <Input id="ha-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="http://192.168.1.10:8123" className={fieldClass} />
                </label>
                <label htmlFor="ha-token" className="flex flex-col gap-2 text-base font-medium">
                  Zugangsschlüssel (Token)
                  <Input id="ha-token" value={token} onChange={(e) => setToken(e.target.value)} type="password" placeholder="Zugangsschlüssel einfügen" className={fieldClass} />
                </label>
              </SettingsSection>

              <SettingsSection title="Bewegung der Kameras" description="Dieser Sensor zeigt oben auf dem Dashboard „Bewegung“ oder „Keine Bewegung“ an.">
                <label htmlFor="camera-motion-entity" className="flex flex-col gap-2 text-base font-medium">
                  Sensor für Kamerabewegung
                  <Input id="camera-motion-entity" list="camera-motion-options" value={cameraMotionEntity} onChange={e => setCameraMotionEntity(e.target.value)} placeholder="z. B. binary_sensor.kamera_bewegung" className={fieldClass} />
                </label>
                <datalist id="camera-motion-options">{cameraMotionCandidates(states).map(e => <option key={e.entity_id} value={e.entity_id}>{e.attributes.friendly_name ?? e.entity_id}</option>)}</datalist>
              </SettingsSection>

              <SettingsSection
                title="Stromverbrauch und Solaranlage"
                description="Nur ausfüllen, wenn die automatische Erkennung nicht den richtigen Sensor findet. Tragen Sie den technischen Namen des Sensors aus Home Assistant ein."
              >
                <label htmlFor="pv-entity" className="flex flex-col gap-2 text-base font-medium">
                  Aktuelle Solarleistung – Sensor
                  <Input id="pv-entity" value={pvEntity} onChange={(e) => setPvEntity(e.target.value)} placeholder="z. B. sensor.wechselrichter_wirkleistung" className={fieldClass} />
                </label>
                <label htmlFor="power-entity" className="flex flex-col gap-2 text-base font-medium">
                  Aktueller Hausverbrauch – Sensor
                  <Input id="power-entity" value={powerEntity} onChange={(e) => setPowerEntity(e.target.value)} placeholder="z. B. sensor.hausverbrauch" className={fieldClass} />
                </label>
                <label htmlFor="today-entity" className="flex flex-col gap-2 text-base font-medium">
                  Verbrauch heute – Sensor in kWh
                  <Input id="today-entity" value={todayEntity} onChange={(e) => setTodayEntity(e.target.value)} placeholder="z. B. sensor.hausverbrauch_heute" className={fieldClass} />
                </label>
                <label htmlFor="month-entity" className="flex flex-col gap-2 text-base font-medium">
                  Verbrauch diesen Monat – Sensor in kWh
                  <Input id="month-entity" value={monthEntity} onChange={(e) => setMonthEntity(e.target.value)} placeholder="z. B. sensor.hausverbrauch_monat" className={fieldClass} />
                </label>
              </SettingsSection>

              <SettingsSection
                title="Verbrauch einzelner Geräte"
                description="Wählen Sie pro Gerät den passenden Stromzähler aus. Haus-, Solar- und Gesamtzähler bitte nicht auswählen."
              >
                <div className="relative">
                  <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
                  <Input value={consumerSearch} onChange={(e) => setConsumerSearch(e.target.value)} placeholder="Stromzähler suchen …" aria-label="Stromzähler suchen" className={`${fieldClass} pl-12`} />
                </div>
                <div className="max-h-64 space-y-2 overflow-y-auto">
                  {[...new Set([...filteredMeters.map(e => e.entity_id), ...consumerIds.filter(id => !consumerSearch.trim())])].map(id => <label key={id} className="flex min-h-14 cursor-pointer items-start gap-4 rounded-xl px-3 py-3 text-base hover:bg-secondary/70">
                    <Checkbox className="mt-1 size-6 rounded-md" aria-label={String(states[id]?.attributes.friendly_name ?? id)} checked={consumerIds.includes(id)} onCheckedChange={checked => setConsumerIds(current => checked === true ? [...new Set([...current, id])] : current.filter(value => value !== id))} />
                    <span className="min-w-0 break-words font-medium">{states[id]?.attributes.friendly_name ?? id}<span className="mt-1 block break-all text-sm font-normal text-muted-foreground">{id}</span></span>
                  </label>)}
                  {!meters.length && !consumerIds.length && <p className="p-3 text-base text-muted-foreground">Keine Stromzähler mit Verbrauchsstatistik gefunden.</p>}
                </div>
              </SettingsSection>
            </div>
          </details>
        </div>

        <div className="flex flex-col-reverse gap-3 border-t border-border bg-background p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <Button variant="ghost" className="h-12 px-5 text-base" onClick={() => { onSave(null); onOpenChange(false); }}>
            Demo anzeigen
          </Button>
          <Button
            className="h-12 px-6 text-base"
            onClick={() => {
              onSave({
                url: url.trim(),
                token: token.trim(),
                ...(pvEntity.trim() ? { pvEntity: pvEntity.trim() } : {}),
                ...(powerEntity.trim() ? { powerEntity: powerEntity.trim() } : {}),
                ...(todayEntity.trim() ? { todayEntity: todayEntity.trim() } : {}),
                ...(monthEntity.trim() ? { monthEntity: monthEntity.trim() } : {}),
                ...(cameraMotionEntity.trim() ? { cameraMotionEntity: cameraMotionEntity.trim() } : {}),
                consumerEntityIds: consumerIds,
              });
              onOpenChange(false);
            }}
            disabled={!url || !token}
          >
            Speichern & verbinden
          </Button>
          <div className="mt-5 border-t border-border pt-4 text-sm text-muted-foreground">
            Produktversion <span className="font-medium text-foreground">{PRODUCT_VERSION}</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
