import {
  defaultAppearance,
  isHex
} from "@/theme/defaults";
import {
  toolIds
} from "@/shared/contracts/tools";
import type {
  TToolId
} from "@/shared/contracts/tools";

export interface ISettings {
  appearance: typeof defaultAppearance;
  closeToTray: boolean;
  shortcut: string;
  enabled: Record<TToolId, boolean>;
}

// Use a stable modifier order so equivalent accelerators never compete for the same key.
export function normalizeShortcut(input: unknown, mac: boolean): string | undefined {
  if (typeof input !== "string") {
    return;
  }

  const parts = input.split("+");

  const key = parts.pop();

  if (!key || !(/^(?:[A-Z0-9]|F(?:[1-9]|1[0-2]))$/).test(key)) {
    return;
  }

  const modifiers = [
    "Command",
    "Control",
    "Alt",
    "Shift"
  ].filter(name => {
    return (mac || name !== "Command") && parts.includes(name);
  });

  if (modifiers.length !== parts.length || modifiers.every(name => {
    return name === "Shift";
  })) {
    return;
  }

  return [
    ...modifiers,
    key
  ].join("+");
}

export function defaultSettings(mac: boolean): ISettings {
  return {
    appearance: {
      ...defaultAppearance
    },
    closeToTray: true,
    shortcut: mac ? "Command+Shift+2" : "Alt+Shift+S",
    enabled: Object.fromEntries(toolIds.map(id => {
      return [
        id,
        true
      ];
    })) as Record<TToolId, boolean>
  };
}

export function parseSettings(input: unknown, mac: boolean): ISettings {
  const prefs = defaultSettings(mac);

  if (!input || typeof input !== "object") {
    return prefs;
  }

  const saved = input as Partial<ISettings>;

  if (typeof saved.appearance?.primaryColor === "string" && isHex(saved.appearance.primaryColor)) {
    prefs.appearance.primaryColor = saved.appearance.primaryColor.toUpperCase();
  }

  if (saved.appearance && [
    "dark",
    "light",
    "system"
  ].includes(saved.appearance.mode)) {
    prefs.appearance.mode = saved.appearance.mode;
  }

  if (typeof saved.closeToTray === "boolean") {
    prefs.closeToTray = saved.closeToTray;
  }

  prefs.shortcut = normalizeShortcut(saved.shortcut, mac) ?? prefs.shortcut;

  for (const id of toolIds) {
    const enabled = saved.enabled?.[id];

    if (typeof enabled === "boolean") {
      prefs.enabled[id] = enabled;
    }
  }

  return prefs;
}
