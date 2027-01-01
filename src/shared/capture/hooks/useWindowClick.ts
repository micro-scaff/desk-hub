/**
 * 将首帧选窗与原地双击绑定到同一次手势，窗口列表迟到也只复制命中的选区。
 */
import {
  use,
  useLayoutEffect,
  useRef
} from "react";

import CaptureContext from "../components/Overlay/CaptureContext";
import type IBoardControls from "../types/IBoardControls";
import pendingWindow from "../utils/drag/pendingWindow";
import type {
  IPoint,
  IRect
} from "../utils/geometry";

interface IClick {
  cancel: () => void;
  box?: IRect;
  copy?: boolean;
}

interface IActions {
  pickWindow?: (point: IPoint, fallback: IRect) => void;
  doubleClick: (box?: IRect) => void;
}

/**
 * 选区提交后才调用最新的复制操作。刷新或退出时旧画板卸载，同时取消未决手势。
 * @param props 当前画板的选区、选取与复制操作。
 * @returns 尚需等待窗口提示的单击操作，以及画板双击处理函数。
 */
export default function useWindowClick(props: IBoardControls & { copy: () => void }): IActions {
  const {
    select, selection, copy
  } = props;

  const {
    pendingHints
  } = use(CaptureContext);

  const clickRef = useRef<IClick | undefined>(undefined);

  useLayoutEffect(() => {
    return () => {
      clickRef.current?.cancel();
      clickRef.current = undefined;
    };
  }, []);

  useLayoutEffect(() => {
    const click = clickRef.current;

    if (selection && click) {
      clickRef.current = undefined;
      click.cancel();

      if (click.copy && click.box === selection) {
        copy();
      }
    }
  }, [
    selection,
    copy
  ]);

  return {
    pickWindow: pendingHints ? (point, fallback) => {
      clickRef.current?.cancel();
      const click: IClick = {
        cancel: pendingWindow(pendingHints, point, box => {
          click.box = box;
          select(box);
        }, fallback)
      };

      clickRef.current = click;
    } : undefined,

    /**
     * 已有选区时直接复制，否则只标记本轮等待中的单击。
     * @param box 双击时画板上已存在的选区。
     * @returns {void} 无返回值。
     */
    doubleClick(box?: IRect): void {
      if (box) {
        copy();
      } else if (clickRef.current) {
        clickRef.current.copy = true;
      }
    }
  };
}
