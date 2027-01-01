/**
 * 按视频帧合并标注事件，分开缓存已提交的标注和正在绘制的笔迹。
 */
import type {
  IFrame,
  IMark
} from "../types";
import paint from "../utils/paint";

interface ILayers {
  commit: (marks: IMark[]) => void;
  update: (next?: IMark) => void;
  frame: (width: number, height: number) => Pick<IFrame, "overlay" | "draft">;
}

/**
 * 每个录制会话独立维护画布。收到多次移动时仅在下一帧绘制一次。
 * @returns 提交、更新草稿及读取当前图层的方法。
 */
export default function annotationLayers(): ILayers {
  let marks: IMark[] = [];

  let current: IMark | undefined;

  let committed: HTMLCanvasElement | undefined;

  let preview: HTMLCanvasElement | undefined;

  let dirty = false;

  let drawn = 0;

  /**
   * 更新本次手势。相邻画笔增量共用一个端点，箭头、矩形只需保留最新位置。
   * @param next 新增笔迹或图形，省略时丢弃草稿。
   * @returns {void} 无返回值。
   */
  function update(next?: IMark): void {
    if (next?.tool === "pen" && current?.tool === "pen") {
      current.points.push(...next.points.slice(1));

      return;
    }

    // 桥接过来的点列可能是只读的，追加时只修改会话自己的副本。
    current = next?.tool === "pen" ? {
      ...next,
      points: [
        ...next.points
      ]
    } : next;
    drawn = 0;
  }

  return {

    /**
     * 让最终笔迹与草稿在同一帧切换，撤销、清空也使用同一入口。
     * @param list 浮层提交的完整标注。
     * @returns {void} 无返回值。
     */
    commit(list) {
      marks = list;
      dirty = true;
      update();
    },
    update,

    /**
     * 使用有效视频区域的尺寸，避免竖屏、窗口或自定义选区被拉伸。
     * @param width 有效区域的宽度，单位为像素。
     * @param height 有效区域的高度，单位为像素。
     * @returns 仅包含当前有内容的图层。
     */
    frame(width, height) {
      const layers: Pick<IFrame, "overlay" | "draft"> = {};

      if (marks.length > 0) {
        committed ??= document.createElement("canvas");

        if (committed.width !== width || committed.height !== height) {
          committed.width = width;
          committed.height = height;
          dirty = true;
        }

        if (dirty) {
          paint(committed, marks);
          dirty = false;
        }

        layers.overlay = committed;
      }

      if (current) {
        preview ??= document.createElement("canvas");

        if (preview.width !== width || preview.height !== height) {
          preview.width = width;
          preview.height = height;
          drawn = 0;
        }

        if (drawn < current.points.length) {
          const segment = drawn ? {
            ...current,
            points: current.points.slice(drawn - 1)
          } : current;

          paint(preview, [
            segment
          ], drawn > 0);
          drawn = current.points.length;
        }

        layers.draft = preview;
      }

      return layers;
    }
  };
}
