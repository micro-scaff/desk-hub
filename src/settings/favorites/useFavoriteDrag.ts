/**
 * 管理侧栏和设置页内的收藏拖放交互。
 */
import {
  useRef,
  useState
} from "react";
import type {
  DragEvent,
  HTMLAttributes
} from "react";

import type {
  TToolId
} from "@/shared/contracts/tools";

/**
 * 为收藏项提供拖动、放置反馈及排序事件。
 * @param order 当前可排序的收藏项。
 * @param reorder 拖动放置后的回调。
 * @returns 指定工具的拖动属性。
 */
export default function useFavoriteDrag(order: TToolId[], reorder: (source: TToolId, target: TToolId) => void): (id: TToolId) => HTMLAttributes<HTMLElement> & { "data-reorder"?: string } {
  const sourceRef = useRef<TToolId | undefined>(undefined);

  const [
    drag,
    setDrag
  ] = useState<{ source: TToolId;
target?: TToolId; }>();

  /**
   * 放下或取消时清除拖动来源和位置提示。
   * @returns {void} 无返回值。
   */
  function clear(): void {
    sourceRef.current = undefined;
    setDrag(undefined);
  }

  return id => {
    let indicator: string | undefined;

    if (drag?.source === id) {
      indicator = "source";
    } else if (drag?.target === id) {
      indicator = order.indexOf(drag.source) < order.indexOf(id) ? "after" : "before";
    }

    return {
      draggable: order.includes(id) && order.length > 1,
      "data-reorder": indicator,
      onDragStart: (event: DragEvent<HTMLElement>) => {
        if (!order.includes(id)) {
          event.preventDefault();

          return;
        }

        sourceRef.current = id;
        setDrag({
          source: id
        });
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", id);
      },
      onDragOver: (event: DragEvent<HTMLElement>) => {
        if (!(sourceRef.current && order.includes(id))) {
          return;
        }

        event.preventDefault();
        event.dataTransfer.dropEffect = "move";

        if (drag?.target !== id) {
          setDrag({
            source: sourceRef.current,
            target: id
          });
        }
      },
      onDrop: (event: DragEvent<HTMLElement>) => {
        if (!(sourceRef.current && order.includes(id))) {
          return;
        }

        event.preventDefault();
        const from = sourceRef.current;

        clear();

        if (from !== id && order.includes(from)) {
          reorder(from, id);
        }
      },
      onDragEnd: clear
    };
  };
}
