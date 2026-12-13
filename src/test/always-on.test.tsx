import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { dashboardDevices } from "@/lib/ha-devices";
import { loadAlwaysOnEntityIds, saveAlwaysOnEntityIds } from "@/lib/ha-device-preferences";
import { saveConfig, type HassEntity } from "@/lib/ha";
import { LightTile } from "@/components/dashboard/Tiles";
import { SmartCoach } from "@/components/dashboard/SmartCoach";

const e = (entity_id: string, state = "on"): HassEntity => ({
  entity_id,
  state,
  attributes: { friendly_name: entity_id },
});
const states = (...entities: HassEntity[]) => Object.fromEntries(entities.map(entity => [entity.entity_id, entity]));

beforeEach(() => localStorage.clear());

describe("Dauerbetrieb", () => {
  it("trennt permanente Steckdosen und Kamera-Schalter von normalen Lichtern und Schaltern", () => {
    const result = dashboardDevices(
      states(e("switch.kuehlschrank"), e("switch.kameras_enabled"), e("light.wohnzimmer")),
      [],
      ["switch.kuehlschrank", "switch.kameras_enabled"],
    );

    expect(result.alwaysOn.map(entity => entity.entity_id)).toEqual(["switch.kuehlschrank", "switch.kameras_enabled"]);
    expect(result.lights.map(entity => entity.entity_id)).toEqual(["light.wohnzimmer"]);
  });

  it("löst keine Smart-Coach-Ausschaltempfehlung aus, wenn nur Dauerbetrieb eingeschaltet ist", () => {
    const devices = dashboardDevices(
      states(e("switch.kuehlschrank"), e("switch.kameras_enabled"), e("switch.server")),
      [],
      ["switch.kuehlschrank", "switch.kameras_enabled", "switch.server"],
    );
    const lightsOn = devices.lights.filter(entity => entity.state === "on").length;

    render(<SmartCoach
      connection="demo"
      climate={[]}
      security={[]}
      openCount={0}
      lightsOn={lightsOn}
      smokeAlarm={0}
      peopleHome={1}
      hour={12}
      lights={devices.lights}
      call={vi.fn()}
    />);

    expect(screen.getByText("Alles ruhig")).toBeInTheDocument();
    expect(screen.queryByText(/ausschalten/i)).not.toBeInTheDocument();
  });

  it("sperrt die Kachel eines Dauerbetrieb-Geräts gegen versehentliches Schalten", () => {
    const call = vi.fn();
    render(<LightTile e={e("switch.kameras_enabled")} call={call} alwaysOn />);

    const button = screen.getByTitle("Bleibt immer an – Schalten im Dashboard gesperrt");
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(call).not.toHaveBeenCalled();
  });

  it("behält die Auswahl beim Löschen der Home-Assistant-Verbindung", () => {
    saveAlwaysOnEntityIds(["switch.kameras_enabled", "switch.kameras_enabled"]);
    saveConfig(null);

    expect(loadAlwaysOnEntityIds()).toEqual(["switch.kameras_enabled"]);
  });
});
