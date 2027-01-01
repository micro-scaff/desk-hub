/**
 * 将一次拖动拆为按帧发送的临时标注和松手时提交的完整笔迹。
 */
import {
  createDraft
} from "@/shared/capture/utils/drawing";
import type {
  IPoint
} from "@/shared/utils/geometry";

import type {
  IMark
} from "../../types";
import inkShape from "../../utils/inkShape";

interface IStroke {
  pointerId: number;
  move: (point: IPoint) => void;
  finish: (point: IPoint) => IMark;
  cancel: () => void;
}

/**
 * 管理单个指针的笔迹，选区模式不传同步回调。
 * @param source 已提交的标注画布。
 * @param layer 当前手势独占的预览画布。
 * @param mark 包含起点的完整标注，拖动时持续补齐。
 * @param pointerId 捕获本次手势的指针编号。
 * @param sync 将临时笔迹发送到录制画布，空值表示取消。
 * @returns 当前指针编号及移动、完成、取消方法。
 */
export default function inkStroke(source: HTMLCanvasElement, layer: HTMLCanvasElement, mark: IMark, pointerId: number, sync?: (value?: IMark) => void): IStroke {
  const draft = createDraft(source, layer, source.getBoundingClientRect());

  const shape = inkShape(mark, source);

  const pen = mark.tool === "pen";

  let from = 0;

  let frame: number | undefined;

  /**
   * 更新本地草稿并把新增点一并发出，相邻两批画笔共用一个端点。
   * @returns {void} 无返回值。
   */
  function flush(): void {
    frame = undefined;
    draft.show(shape);
    sync?.({
      ...mark,
      points: mark.points.slice(from)
    });

    if (pen) {
      from = mark.points.length - 1;
    }
  }

  /**
   * 释放本地草稿，防止已经提交或取消的手势在下一帧重新出现。
   * @returns {void} 无返回值。
   */
  function dispose(): void {
    if (frame !== undefined) {
      window.cancelAnimationFrame(frame);
      frame = undefined;
    }

    draft.dispose();
  }

  return {
    pointerId,

    /**
     * 记录所有采样点，矩形和箭头只更新终点。
     * @param point 归一化的指针当前位置。
     * @returns {void} 无返回值。
     */
    move(point: IPoint): void {
      const index = pen ? mark.points.length : 1;

      mark.points[index] = point;
      shape.points[index] = {
        x: point.x * source.width,
        y: point.y * source.height
      };

      if (frame === undefined) {
        frame = window.requestAnimationFrame(flush);
      }
    },

    /**
     * 停止发送草稿，最后的指针位置直接包含在正式提交中。
     * @param point 指针松开时的归一化坐标。
     * @returns 本轮完整标注。
     */
    finish(point: IPoint): IMark {
      dispose();
      mark.points[pen ? mark.points.length : 1] = point;

      return mark;
    },

    /**
     * 放弃本轮手势并通知录制端清除临时图层。
     * @returns {void} 无返回值。
     */
    cancel(): void {
      dispose();
      sync?.();
    }
  };
}
