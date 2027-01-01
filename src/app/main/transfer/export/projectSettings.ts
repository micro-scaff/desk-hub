/**
 * 过滤应用设置的导出字段。
 */
import selectionDefaults from "@/settings/schema/selectionDefaults";
import type {
  ISettings
} from "@/settings/schema";
import {
  toolIds
} from "@/shared/contracts/tools";

import pickFields from "./pickFields";

/**
 * 仅导出界面支持的应用偏好、收藏和标注设置，不携带未知内部字段。
 * @param settings 原始应用设置。
 * @returns 可迁移的设置。
 */
export default function projectSettings(settings: ISettings): ISettings {
  const result = pickFields(settings, [
    "appearance",
    "autoCheckUpdates",
    "closeToTray",
    "shortcut",
    "refreshShortcut",
    "selectionKeys",
    "enabled",
    "favorites",
    "annotation"
  ]);

  result.appearance = pickFields(result.appearance, [
    "mode",
    "primaryColor",
    "sidebarMode"
  ]);
  result.enabled = pickFields(result.enabled, toolIds);

  if (result.selectionKeys) {
    result.selectionKeys = pickFields(result.selectionKeys, Object.keys(selectionDefaults));
  }

  if (result.annotation) {
    const annotation = pickFields(result.annotation, [
      "name",
      "colors",
      "nibs",
      "brushes"
    ]);

    const brushes = pickFields(annotation.brushes, [
      "rectangle",
      "round",
      "ellipse",
      "line",
      "arrow",
      "polyline",
      "pen",
      "marker",
      "text",
      "badge",
      "lens",
      "mosaic",
      "blur",
      "eraser"
    ]);

    annotation.brushes = brushes && typeof brushes === "object" ? Object.fromEntries(Object.entries(brushes).map(([
      key,
      value
    ]) => {
      return [
        key,
        pickFields(value, [
          "color",
          "width"
        ])
      ];
    })) : brushes;
    result.annotation = annotation;
  }

  return result;
}
