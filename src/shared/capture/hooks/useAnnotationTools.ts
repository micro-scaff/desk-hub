import {
  useState
} from "react";

import type {
  IToolPickerProps
} from "../types";
import type {
  TDrawingTool
} from "../utils/drawing";
import type IInk from "../utils/drawing/IInk";
import brushInk from "../utils/drawing/brushInk";
import translateMark from "../utils/drawing/translateMark";
import hexAlpha from "../utils/palette/hexAlpha";
import usePolyline from "./usePolyline";
import useDrawingPreferences from "./useDrawingPreferences";

type TInput = Pick<IToolPickerProps, "marks" | "replace" | "commit" | "setNotice">;

/**
 * 协调工具切换、样式变更与选中标注的编辑。
 * @param props 标注数据及提交操作。
 * @param props.marks 当前所有标注。
 * @param props.replace 替换整组标注的回调。
 * @param props.commit 追加单个标注的回调。
 * @param props.setNotice 显示操作提示的回调。
 * @param initialTool 初始绘制工具，默认用于选择裁剪范围。
 * @returns 工具栏与画板共用的状态和操作。
 */
export default function useAnnotationTools(
    {
      marks, replace, commit, setNotice
    }: TInput,
    initialTool: TDrawingTool = "select"
): IToolPickerProps {
  const [
    tool,
    setTool
  ] = useState<TDrawingTool>(initialTool);

  const [
    ids,
    setIds
  ] = useState<string[]>([]);

  const [
    custom,
    setCustom
  ] = useState<Record<string, Partial<IInk>>>({});

  const {
    prefs, savePrefs
  } = useDrawingPreferences(setNotice);

  // 起始值锚定在前一个序号上，撤销后还会回到用户指定的起始值。
  const [
    sequence,
    setSequence
  ] = useState<{ after?: string;
start: number; }>();

  const polyline = usePolyline(commit);

  const objects = marks.filter(mark => {
    return ids.includes(mark.id ?? "");
  });

  const target = objects.length === 1 ? objects[0] : undefined;

  const kind = target?.tool ?? tool;

  const key = typeof tool === "string" ? tool : "cover";

  const ink =
    target && target.tool !== "watermark"
      ? {
        ...target,
        lineWidth: target.lineWidth / (target.scale ?? 1)
      }
      : {
        ...brushInk(tool, prefs, marks, sequence),
        ...custom[key],
        angle: target?.angle
      };

  function activateTool(value: TDrawingTool): void {
    polyline.finish();
    setTool(value);
    setIds([]);
  }

  function change(patch: Partial<IInk>): void {
    if (target) {
      const next =
        target.tool === "watermark"
          ? {
            ...target,
            angle: patch.angle
          }
          : {
            ...target,
            ...patch,
            lineWidth: patch.lineWidth === undefined ? target.lineWidth : patch.lineWidth * (target.scale ?? 1)
          };

      replace(marks.map(mark => {
        return mark === target ? next : mark;
      }));

      return;
    }

    const {
      color, opacity, lineWidth, counter, ...options
    } = patch;

    if (counter !== undefined) {
      setSequence({
        after: marks.findLast(mark => {
          return mark.tool === "badge";
        })?.id,
        start: counter
      });
    }

    if (color !== undefined || opacity !== undefined || lineWidth !== undefined) {
      savePrefs({
        brushes: {
          ...prefs.brushes,
          [key]: {
            color: (color ?? ink.color) + hexAlpha(opacity ?? ink.opacity),
            width: lineWidth ?? ink.lineWidth
          }
        }
      });
    }

    if (Object.keys(options).length > 0) {
      setCustom({
        ...custom,
        [key]: {
          ...custom[key],
          ...options
        }
      });
    }
  }

  function duplicate(): void {
    const copies = objects.map(mark => {
      return {
        ...translateMark(mark, 12, 12),
        id: crypto.randomUUID()
      };
    });

    replace([
      ...marks,
      ...copies
    ]);
    setIds(copies.map(mark => {
      return mark.id;
    }));
  }

  function remove(): void {
    replace(marks.filter(mark => {
      return !objects.includes(mark);
    }));
    setIds([]);
  }

  return {
    tool,
    polyline,
    setTool: activateTool,
    kind,
    setNotice,
    ink,
    change,
    prefs,
    savePrefs,
    marks,
    objects,
    choose: setIds,
    replace,
    commit,
    remove,
    duplicate
  };
}
