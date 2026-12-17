import {
  useState
} from "react";

import type {
  IPoint
} from "../utils/geometry";
import type {
  IShape
} from "../utils/drawing";

export default function usePolyline(commit: (mark: IShape) => void): {
  line?: IShape;
  cursor?: IPoint;
  setCursor: (p: IPoint) => void;
  append: (mark: IShape) => void;
  finish: (cancel?: boolean) => void;
} {
  const [
    line,
    setLine
  ] = useState<IShape>();

  const [
    cursor,
    setCursor
  ] = useState<IPoint>();

  function append(mark: IShape): void {
    const [
      point
    ] = mark.points;

    const last = line?.points.at(-1);

    if (last && Math.hypot(point.x - last.x, point.y - last.y) < 2 * (mark.scale ?? 1)) {
      return;
    }

    setLine(line
      ? {
        ...line,
        points: [
          ...line.points,
          point
        ]
      }
      : mark);
    setCursor(point);
  }

  function finish(cancel = false): void {
    if (!cancel && line && line.points.length > 1) {
      commit(line);
    }

    setLine(undefined);
    setCursor(undefined);
  }

  return {
    line,
    cursor,
    setCursor,
    append,
    finish
  };
}
