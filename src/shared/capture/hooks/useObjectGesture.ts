import {
  useRef,
  useState,
  useLayoutEffect
} from "react";
import type {
  PointerEvent
} from "react";

import type {
  IBoardControls
} from "../types";
import {
  imageBounds,
  toPoint
} from "../utils/geometry";
import type {
  IPoint
} from "../utils/geometry";
import type {
  TAnnotation
} from "../utils/drawing";
import enclosed from "../utils/drawing/enclosed";
import hitMark from "../utils/drawing/hitMark";
import selectionPath from "../utils/drawing/selectionPath";
import transformMark from "../utils/drawing/transformMark";
import watchPointerEnd from "../utils/drag/watchPointerEnd";

interface IAction {
  id: number;
  board: HTMLDivElement;
  unwatch: () => void;
  start: IPoint;
  targets: TAnnotation[];
  handle?: string;
  path: IPoint[];
  extend: boolean;
}

export default function useObjectGesture({
  tool, marks, image, objects, choose, replace
}: IBoardControls): {
  start: (e: PointerEvent<HTMLDivElement>) => void;
  drag: (e: PointerEvent<HTMLDivElement>) => void;
  outline?: IPoint[];
  draft?: TAnnotation[];
} {
  const gestureRef = useRef<IAction | undefined>(undefined);

  const [
    draft,
    setDraft
  ] = useState<TAnnotation[]>();

  const [
    outline,
    setOutline
  ] = useState<IPoint[]>();

  const bounds = imageBounds(image);

  useLayoutEffect(() => {
    return () => {
      return gestureRef.current?.unwatch();
    };
  }, []);

  function start(event: PointerEvent<HTMLDivElement>): void {
    if (event.button !== 0 || gestureRef.current) {
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();

    const point = toPoint(event, rect, bounds);

    const handle = (event.target as HTMLElement).dataset.node;

    const extend = event.shiftKey || event.metaKey || event.ctrlKey;

    const hits = marks.filter(mark => {
      return hitMark(mark, point, (5 * bounds.width) / rect.width);
    });

    const current = hits.findLastIndex(mark => {
      return objects.includes(mark);
    });

    const hit = hits.at(event.altKey && current > 0 ? current - 1 : -1);

    let targets = objects;

    if (!handle) {
      if (hit && extend) {
        targets = objects.includes(hit)
          ? objects.filter(item => {
            return item !== hit;
          })
          : [
            ...objects,
            hit
          ];
      } else if (hit) {
        targets = objects.includes(hit) ? objects : [
          hit
        ];
      } else {
        targets = [];
      }

      if (hit || !extend) {
        choose(targets.map(mark => {
          return mark.id ?? "";
        }));
      }

      if (hit && !targets.includes(hit)) {
        return;
      }
    }

    event.currentTarget.setPointerCapture(event.pointerId);
    gestureRef.current = {
      id: event.pointerId,
      board: event.currentTarget,
      unwatch: watchPointerEnd(event.currentTarget, event.pointerId, finish, event.pointerType),
      start: point,
      handle,
      targets,
      path: [
        point
      ],
      extend
    };
  }

  function track(event: globalThis.PointerEvent, final = false): void {
    const action = gestureRef.current;

    if (!action || event.pointerId !== action.id) {
      return;
    }

    const {
      start: origin, targets, handle, extend
    } = action;

    const p = toPoint(event, action.board.getBoundingClientRect(), bounds);

    if (targets.length > 0) {
      const scene = marks.map(mark => {
        return targets.includes(mark) ? transformMark(mark, origin, p, handle) : mark;
      });

      if (!final) {
        setDraft(scene);
      } else if (origin.x !== p.x || origin.y !== p.y) {
        replace(scene);
      }
    } else {
      const path = selectionPath(action.path, p, tool === "lasso");

      action.path = path;

      if (final) {
        choose(marks.
            filter(mark => {
              return (extend && objects.includes(mark)) || enclosed(mark, path);
            }).
            map(mark => {
              return mark.id ?? "";
            }));
      } else {
        setOutline(path);
      }
    }
  }

  function finish(event?: globalThis.PointerEvent): void {
    try {
      if (event) {
        track(event, true);
      }
    } finally {
      gestureRef.current?.unwatch();
      gestureRef.current = undefined;
      setDraft(undefined);
      setOutline(undefined);
    }
  }

  return {
    start,
    drag: event => {
      return track(event.nativeEvent);
    },
    outline,
    draft
  };
}
