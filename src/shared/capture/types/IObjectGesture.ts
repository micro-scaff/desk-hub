/**
 * 定义标注选择和变换期间保留的手势数据。
 */
import type TAnnotation from "../utils/drawing/TAnnotation";
import type {
  IPoint
} from "../utils/geometry";

/**
 * 从按下到释放指针期间保留的标注拖动状态，包括原始对象、轨迹和监听清理函数。
 */
interface IObjectGesture {
  id: number;
  board: HTMLDivElement;

  /**
   * 移除本次手势注册的指针结束监听器。
   * @returns {void} 无返回值。
   */
  unwatch: () => void;
  start: IPoint;
  targets: TAnnotation[];
  handle?: string;
  path: IPoint[];
}

export type { IObjectGesture as default };
