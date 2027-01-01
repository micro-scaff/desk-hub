/**
 * 导入截图快捷键时处理平台差异及本机占键。
 */
import {
  defaultSettings,
  normalizeShortcut
} from "@/settings/schema";
import normalizeOverlayShortcut from "@/settings/schema/normalizeOverlayShortcut";
import resolveSelectionKeys from "@/settings/schema/resolveSelectionKeys";
import type {
  ISettings
} from "@/settings/schema";

import type IImportSnapshot from "./IImportSnapshot";

type TBindings = Pick<ISettings, "shortcut" | "refreshShortcut" | "selectionKeys">;

interface IResult {
  bindings: TBindings;
  kept: boolean;
}

/**
 * 优先保留可用的全局键，逐项合并刷新和选区键。
 * @param base 本机已校验的设置。
 * @param incomingSettings 迁移文件中存在的设置。
 * @param mac 当前平台是否为 macOS。
 * @returns 合并后的绑定和是否需要提示保留本机按键。
 */
export default function importShortcuts(base: ISettings, incomingSettings: NonNullable<IImportSnapshot["settings"]>, mac: boolean): IResult {
  const shortcut = normalizeShortcut(incomingSettings.shortcut, mac);

  const capture = shortcut ?? base.shortcut;

  const refresh = normalizeOverlayShortcut(incomingSettings.refreshShortcut, mac);

  // 两个按键分别回退时可能产生新的冲突。优先保留全局截图键。
  const local = base.refreshShortcut === capture ? defaultSettings.refreshShortcut(capture) : base.refreshShortcut;

  const refreshShortcut = refresh && refresh !== capture ? refresh : local;

  const selection = resolveSelectionKeys(incomingSettings.selectionKeys, mac, [
    capture,
    refreshShortcut
  ], base.selectionKeys);

  const kept = !shortcut || !selection.valid || (incomingSettings.refreshShortcut !== undefined && refresh !== refreshShortcut);

  return {
    kept,
    bindings: {
      shortcut: capture,
      refreshShortcut,
      selectionKeys: selection.keys
    }
  };
}
