import { Activity, Sun, Zap, Gauge, ArrowDownToLine, ArrowUpFromLine } from "lucide-react";
import type { HassEntity } from "@/lib/ha";
import { cn } from "@/lib/utils";

function powerValue(entity?: HassEntity) {
  const value = Number(entity?.state);
  const unit = String(entity?.attributes.unit_of_measurement ?? "");
  if (!Number.isFinite(value)) return 0;
  return unit === "kW" ? value * 1000 : unit === "MW" ? value * 1_000_000 : value;
}

function formatPower(value: number) {
  if (!Number.isFinite(value)) return "–";
  return value >= 1000
    ? `${(value / 1000).toLocaleString("de-DE", { maximumFractionDigits: 1 })} kW`
    : `${Math.round(value).toLocaleString("de-DE")} W`;
}

function formatEnergy(value: number, unit?: string) {
  if (!Number.isFinite(value)) return "–";
  const normalized = unit === "Wh" ? value / 1000 : unit === "MWh" ? value * 1000 : value;
  return `${normalized.toLocaleString("de-DE", { maximumFractionDigits: 1 })} kWh`;
}

export function EnergyCockpit({
  pv,
  power,
  today,
}: {
  pv: HassEntity | undefined;
  power: HassEntity | undefined;
  today: HassEntity | undefined;
}) {
  if (!pv && !power && !today) return null;

  const pvW = powerValue(pv);
  const useW = powerValue(power);
  const surplusW = Math.max(0, pvW - useW);
  const gridW = Math.max(0, useW - pvW);
  const ownW = Math.min(pvW, useW);
  const pvSelfUse = pvW > 0 ? Math.round((ownW / pvW) * 100) : 0;
  const coverage = useW > 0 ? Math.round((ownW / useW) * 100) : 0;
  const solarActive = pvW > 50;
  const balanced = Math.abs(pvW - useW) <= 150;

  const status = surplusW >= 450
    ? { text: "PV liefert mehr als das Haus gerade braucht.", action: "Wenn möglich, einen flexiblen Verbraucher jetzt starten.", tone: "text-primary" }
    : gridW >= 450
      ? { text: "Das Haus bezieht aktuell spürbar Strom aus dem Netz.", action: "Größere Verbraucher wenn möglich auf sonnige Zeiten verschieben.", tone: "text-cool" }
      : { text: balanced && solarActive ? "PV und Hausverbrauch sind gerade gut ausbalanciert." : "Der aktuelle Energiefluss ist unauffällig.", action: "Kein Eingriff nötig.", tone: "text-success" };

  return (
    <div className="tile flex flex-col gap-4 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="font-medium">Energie-Cockpit</div>
          <div className="text-xs text-muted-foreground">Was passiert gerade?</div>
        </div>
        <Gauge className="size-5 text-primary" />
      </div>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <div className="rounded-xl bg-secondary p-3">
          <Sun className="mb-1.5 size-4 text-primary" />
          <div className="font-display text-2xl">{formatPower(pvW)}</div>
          <div className="text-xs text-muted-foreground">PV-Erzeugung</div>
        </div>

        <div className="rounded-xl bg-secondary p-3">
          <Activity className="mb-1.5 size-4 text-muted-foreground" />
          <div className="font-display text-2xl">{formatPower(useW)}</div>
          <div className="text-xs text-muted-foreground">Hausverbrauch</div>
        </div>

        <div className="rounded-xl bg-secondary p-3">
          {surplusW > 0 ? <ArrowUpFromLine className="mb-1.5 size-4 text-primary" /> : <ArrowDownToLine className="mb-1.5 size-4 text-cool" />}
          <div className={cn("font-display text-2xl", surplusW > 0 ? "text-primary" : "text-cool")}>{formatPower(surplusW > 0 ? surplusW : gridW)}</div>
          <div className="text-xs text-muted-foreground">{surplusW > 0 ? "PV-Überschuss" : "Netzbezug"}</div>
        </div>

        <div className="rounded-xl bg-secondary p-3">
          <Zap className="mb-1.5 size-4 text-success" />
          <div className="font-display text-2xl">{formatEnergy(Number(today?.state ?? NaN), today?.attributes.unit_of_measurement)}</div>
          <div className="text-xs text-muted-foreground">Verbrauch heute</div>
        </div>
      </div>

      {(pv || power) && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-border/50 p-3">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>PV deckt Hausverbrauch</span>
              <span className="font-medium text-foreground">{coverage} %</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
              <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.min(100, coverage)}%` }} />
            </div>
          </div>
          <div className="rounded-xl border border-border/50 p-3">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>PV direkt selbst genutzt</span>
              <span className="font-medium text-foreground">{pvSelfUse} %</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
              <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.min(100, pvSelfUse)}%` }} />
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-1 border-t border-border/50 pt-3">
        <span className={cn("text-sm font-medium", status.tone)}>{status.text}</span>
        <span className="text-xs text-muted-foreground">Mein Vorschlag: {status.action}</span>
      </div>
    </div>
  );
}
