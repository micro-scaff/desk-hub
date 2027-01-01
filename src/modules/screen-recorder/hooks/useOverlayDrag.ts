/**
 * 处理遮挡框的新建、移动与缩放，以及录制预览中画中画和水印的位置调整。
 */
import {
  useRef,
  useState
} from "react";
import type {
  HTMLAttributes,
  PointerEvent
} from "react";

import type {
  ISetup,
  IOptions,
  IMaskEditor,
  IMask
} from "../types";
import message from "../utils/message";
import beginOverlayDrag from "../utils/setup/beginOverlayDrag";
import maskIssue from "../utils/setup/maskIssue";

type TEditor = Pick<IMaskEditor, "select" | "style">;

interface IResult {
  box?: IMask;
  editing?: number;
  events: HTMLAttributes<HTMLDivElement>;
}

/**
 * 移动摄像头和水印时实时更新配置，遮挡框只在确认松手后写入。
 * @param props 对当前录制选项的访问与更新。
 * @param mask 是否处于框选遮挡状态。
 * @param source 已载入的完整来源缩略图尺寸。
 * @param editor 遮挡选中状态和新建样式，省略时创建默认黑框。
 * @returns 遮挡草稿和预览容器的指针事件处理方法。
 */
export default function useOverlayDrag(props: ISetup, mask: boolean, source?: IOptions["maskSource"], editor?: TEditor): IResult {
  const dragRef = useRef<ReturnType<typeof beginOverlayDrag>>(undefined);

  const [
    draft,
    setDraft
  ] = useState<Pick<IResult, "box" | "editing">>();

  /**
   * 仅取消当前手势所属指针，其他指针离开不影响拖动。
   * @param event 结束、失去捕获或取消的指针事件。
   * @returns {void} 无返回值。
   */
  function cancel(event: PointerEvent): void {
    if (dragRef.current?.id !== event.pointerId) {
      return;
    }

    dragRef.current = undefined;
    setDraft(undefined);
  }

  /**
   * 在当前来源上开始拖动，按下已有遮挡框即选中。
   * @param event 按下的指针事件。
   * @returns {void} 无返回值。
   */
  function start(event: PointerEvent<HTMLDivElement>): void {
    if (!event.isPrimary || event.button !== 0 || dragRef.current) {
      return;
    }

    if (mask) {
      const issue = maskIssue(props.value, source);

      if (issue) {
        return void props.warn(message(issue));
      }
    }

    const drag = beginOverlayDrag(event, props.value, mask, source, editor?.style);

    if (!drag) {
      return;
    }

    dragRef.current = drag;
    event.currentTarget.setPointerCapture(event.pointerId);

    if (drag.index !== undefined) {
      editor?.select(drag.index);
    }
  }

  /**
   * 预览拖动中的矩形，不修改正在被编辑的遮挡列表。
   * @param event 当前指针事件。
   * @returns {void} 无返回值。
   */
  function move(event: PointerEvent<HTMLDivElement>): void {
    const drag = dragRef.current;

    if (drag?.id !== event.pointerId) {
      return;
    }

    const box = drag.read(event, props.value, source);

    if (drag.key === "masks") {
      setDraft(mask && box ? {
        box,
        editing: drag.index
      } : undefined);
    } else if (box) {
      props.change({
        [drag.key]: box
      });
    }
  }

  /**
   * 仅在来源和选区未变时原位替换选中项，空白处拖动则追加新遮挡。
   * @param event 松开的指针事件。
   * @returns {void} 无返回值。
   */
  function finish(event: PointerEvent<HTMLDivElement>): void {
    const drag = dragRef.current;

    cancel(event);

    if (mask && drag?.id === event.pointerId && drag.key === "masks") {
      const box = drag.read(event, props.value, source);

      if (box) {
        const masks = [
          ...props.value.masks
        ];

        const index = drag.index ?? masks.length;

        masks[index] = box;
        props.warn("");
        props.change({
          maskSource: source,
          masks
        });
        editor?.select(index);
      }
    }
  }

  return {
    ...draft,
    events: {
      onPointerDown: start,
      onPointerMove: move,
      onPointerUp: finish,
      onPointerCancel: cancel,
      onLostPointerCapture: cancel
    }
  };
}
