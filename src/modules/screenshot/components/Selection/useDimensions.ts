import {
  useState
} from "react";

import type {
  IRect,
  IPoint
} from "../../utils/geometry";
import pixelUnit from "./pixelUnit";
import anchoredBox from "../../utils/geometry/anchoredBox";

interface IOptions {
  box: IRect;
  width: number;
  height: number;
  scales: IPoint;
  ratio?: number;
}

interface IDraft {
  w: string;
  h: string;
  a: string;
  b: string;
  mode: string;
  anchor: number;
}

interface IState {
  edits: IDraft;
  edit: (changes: Partial<IDraft>) => void;
  target?: IRect;
  lock?: number;
}

/** 面板内使用草稿，只有“应用”才提交裁剪框和比例。 */
export default function useDimensions({
  box, width, height, scales, ratio
}: IOptions): IState {
  const [
    edits,
    setEdits
  ] = useState(() => {
    return {
      w: pixelUnit(box.width, scales.x),
      h: pixelUnit(box.height, scales.y),
      anchor: 0,
      mode: ratio ? "保留比例" : "自由",
      a: "3",
      b: "2"
    };
  });

  const ratioOf = ({
    mode, a, b
  }: IDraft): number | undefined => {
    const choices: Record<string, number | undefined> = {
      "保留比例": ratio,
      "原比例": box.width / box.height,
      "1∶1": 1,
      "4∶3": 4 / 3,
      "16∶9": 16 / 9,
      "自定义": Number(a) / Number(b)
    };

    return choices[mode];
  };

  function edit(changes: Partial<IDraft>): void {
    const next = {
      ...edits,
      ...changes
    };

    const lock = ratioOf(next);

    if (lock && Number.isFinite(lock) && lock > 0 && changes.anchor === undefined) {
      if (changes.h === undefined) {
        const px = Math.round(Number(next.w) * scales.x);

        next.h = pixelUnit(Math.round(px / lock), scales.y);

        if (changes.mode && Number(next.h) * scales.y > box.height) {
          next.h = pixelUnit(box.height, scales.y);
          next.w = pixelUnit(Math.round(box.height * lock), scales.x);
        }
      } else {
        const px = Math.round(Number(next.h) * scales.y);

        next.w = pixelUnit(Math.round(px * lock), scales.x);
      }
    }

    setEdits(next);
  }

  const target = anchoredBox(box, Math.round(Number(edits.w) * scales.x), Math.round(Number(edits.h) * scales.y), edits.anchor, {
    width,
    height
  });

  return {
    edits,
    edit,
    target,
    lock: ratioOf(edits)
  };
}
