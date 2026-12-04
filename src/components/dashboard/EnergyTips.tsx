import { Lightbulb, Sun, Zap, BatteryCharging } from "lucide-react";
import { useMemo } from "react";
import type { HassEntity } from "@/lib/ha";

type Tip = { title: string; text: string; action: string; icon: "sun" | "zap" | "light" | "battery" };

function powerValue(entity?: HassEntity) {
  const value = Number(entity?.state);
  const unit = String(entity?.attributes.unit_of_measurement ?? "");
  if (!Number.isFinite(value)) return NaN;
  return unit === "kW" ? value * 1000 : unit === "MW" ? value * 1_000_000 : value;
}

export function EnergyTips({ pv, power, today, states }: { pv?: HassEntity | undefined; power?: HassEntity | undefined; today?: HassEntity | undefined; states: Record<string, HassEntity> }) {
  const tip = useMemo<Tip | null>(() => {
    const pvW = powerValue(pv);
    const loadW = powerValue(power);
    const todayKwh = Number(today?.state);
    const active = Object.values(states).filter((e) => e.state === "on" && ["switch", "light"].some((d) => e.entity_id.startsWith(d + "."))).length;

    if (Number.isFinite(pvW) && Number.isFinite(loadW)) {
      const balance = pvW - loadW;
      if (balance >= 750) return { title: "PV jetzt nutzen", text: `Rund ${Math.round(balance).toLocaleString("de-DE")} W sind aktuell übrig.`, action: "Wenn möglich, einen flexiblen Verbraucher jetzt starten.", icon: "sun" };
      if (balance <= -1000) return { title: "Netzbezug reduzieren", text: `Das Haus benötigt aktuell rund ${Math.round(Math.abs(balance)).toLocaleString("de-DE")} W mehr als die PV liefert.`, action: "Größere Verbraucher möglichst in sonnige Zeiten verschieben.", icon: "zap" };
    }
    if (active >= 8) return { title: "Verbraucher prüfen", text: `${active} Lichter oder Schalter sind gerade eingeschaltet.`, action: "Schalte nicht benötigte Verbraucher aus.", icon: "light" };
    if (Number.isFinite(todayKwh) && todayKwh > 15) return { title: "Tagesverbrauch im Blick behalten", text: `Heute wurden bereits ${todayKwh.toLocaleString("de-DE", { maximumFractionDigits: 1 })} kWh verbraucht.`, action: "Prüfe bei Gelegenheit, ob ein größerer Verbraucher ungewöhnlich lange läuft.", icon: "battery" };
    if (Number.isFinite(todayKwh) && todayKwh > 0) return { title: "Verbrauch im grünen Bereich", text: `Bisher heute: ${todayKwh.toLocaleString("de-DE", { maximumFractionDigits: 1 })} kWh.`, action: "Kein Eingriff nötig – beobachte den Verbrauch einfach weiter.", icon: "light" };
    return null;
  }, [pv, power, today, states]);

  const Icon = tip?.icon === "sun" ? Sun : tip?.icon === "zap" ? Zap : tip?.icon === "battery" ? BatteryCharging : Lightbulb;
  return <section aria-label="Intelligente Energie-Tipps" className="tile min-w-0 p-4">
    <div className="mb-3 flex items-center gap-2"><Lightbulb className="size-4 shrink-0 text-primary" /><div><h2 className="text-sm">Energie-Coach</h2><p className="mt-0.5 text-xs text-muted-foreground">Ein konkreter Tipp statt vieler Hinweise</p></div></div>
    {tip ? <div className="rounded-xl bg-secondary/60 p-4"><div className="flex items-start gap-3"><Icon className="mt-0.5 size-5 shrink-0 text-primary" /><div className="min-w-0"><p className="font-medium">{tip.title}</p><p className="mt-1 text-sm leading-relaxed">{tip.text}</p><p className="mt-3 text-sm font-medium">Mein Vorschlag</p><p className="mt-1 text-sm text-muted-foreground">{tip.action}</p></div></div></div> : <p className="text-sm text-muted-foreground">Noch nicht genügend Energiedaten für einen sinnvollen Tipp.</p>}
  </section>;
}