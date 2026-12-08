"use client";

// Pengaturan outlet dari server (pajak, service, nama) dengan nilai awal
// konstanta sebelum data tiba.
import { useEffect, useState } from "react";
import { SETTINGS, type CafeSettingsDto } from "./settings";

export function useSettings(): CafeSettingsDto {
  const [settings, setSettings] = useState<CafeSettingsDto>(SETTINGS);
  useEffect(() => {
    let alive = true;
    void fetch("/api/settings", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { settings?: CafeSettingsDto } | null) => {
        if (alive && d?.settings) setSettings(d.settings);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);
  return settings;
}
