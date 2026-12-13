import type { HassEntity } from "@/lib/ha";
import { ActivitySummary } from "@/components/dashboard/ActivitySummary";
import { SmartCoach } from "@/components/dashboard/SmartCoach";
import { EnergyTips } from "@/components/dashboard/EnergyTips";

type Props = {
  connection: "demo" | "connecting" | "connected" | "error";
  pv?: HassEntity;
  power?: HassEntity;
  weather?: HassEntity;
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
  states: Record<string, HassEntity>;
  load: (entityIds: string[], hours: number) => Promise<Array<{ entity_id: string; state: string; last_changed: string; attributes?: Record<string, unknown> }>>;
  generate?: (taskEntityId: string, instructions: string, input: string) => Promise<{ text?: string; error?: string }>;
  today?: HassEntity;
};

export function SmartHomeCoach(props: Props) {
  return (
    <section aria-label="Smart Home Coach" className="tile flex flex-col gap-5 p-4 sm:p-5">
      <SmartCoach {...props} embedded />
      <div className="border-t border-border/50 pt-4">
        <EnergyTips pv={props.pv} power={props.power} today={props.today} lightsOn={props.lightsOn} embedded />
      </div>
      <div className="border-t border-border/50 pt-4">
        <ActivitySummary
          states={props.states}
          load={props.load}
          connection={props.connection}
          generate={props.generate}
          embedded
        />
      </div>
    </section>
  );
}
