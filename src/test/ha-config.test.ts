import { afterEach, describe, expect, it } from "vitest";
import { loadConfig, saveConfig, type HaConfig } from "@/lib/ha";

const config: HaConfig = {
  url: "http://192.168.1.10:8123",
  token: "test-token",
  pvEntity: "sensor.pv",
  consumerEntityIds: ["sensor.heatpump"],
};

afterEach(() => {
  localStorage.clear();
});

describe("Home Assistant connection persistence", () => {
  it("restores URL and token after the stored value is serialized and reloaded", () => {
    saveConfig(config);

    const stored = localStorage.getItem("ha-dashboard-config");
    expect(stored).toBeTruthy();

    // Simulate a browser refresh: the module reads the persisted value again.
    const restored = loadConfig();
    expect(restored).toEqual(config);
  });

  it("migrates the previous unversioned storage format", () => {
    localStorage.setItem("ha-dashboard-config", JSON.stringify(config));

    expect(loadConfig()).toEqual(config);

    const migrated = JSON.parse(localStorage.getItem("ha-dashboard-config") ?? "{}");
    expect(migrated.version).toBe(1);
    expect(migrated.config).toEqual(config);
  });

  it("does not erase a valid connection when loading fails to parse unrelated data", () => {
    localStorage.setItem("ha-dashboard-config", "{invalid");

    expect(loadConfig()).toBeNull();

    saveConfig(config);
    expect(loadConfig()).toEqual(config);
  });
});
