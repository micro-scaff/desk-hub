/**
 * 协调录屏标注窗口加载、退出和已提交标注的撤销与清空。
 */
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState
} from "react";

import type {
  IMark
} from "../../types";
import paint from "../../utils/paint";

const api = window.deskHub.recorder;

interface IHistory {
  select?: boolean;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  commit: (mark?: IMark) => void;
  done: () => void;
  undo: () => void;
  clear: () => void;
}

/**
 * 维护已提交标注，关闭浮层时丢弃仍在绘制的临时内容。
 * @param cancel 取消当前指针手势。
 * @returns 标注窗口模式、画布引用、历史操作及退出方法。
 */
export default function useInkHistory(cancel: () => void): IHistory {
  const [
    select,
    setSelect
  ] = useState<boolean>();

  const listRef = useRef<IMark[]>([]);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  /**
   * 结束本轮标注或取消框选。
   * @returns {void} 无返回值。
   */
  function done(): void {
    cancel();
    api.submit();
  }

  const close = useEffectEvent(done);

  const dispose = useEffectEvent(cancel);

  useEffect(() => {
    let active = true;

    document.body.style.background = "transparent";
    void api.overlay().then(value => {
      if (!active || !canvasRef.current) {
        return;
      }

      setSelect(value.select);
      listRef.current = [
        ...value.marks
      ];
      paint(canvasRef.current, value.marks);
    });

    /**
     * 优先让原地编辑器和输入法处理取消操作。
     * @param event 浮层键盘事件。
     * @returns {void} 无返回值。
     */
    function key(event: KeyboardEvent): void {
      if (event.key === "Escape" && !event.isComposing && !event.defaultPrevented && !(event.target instanceof HTMLTextAreaElement)) {
        close();
      }
    }

    window.addEventListener("keydown", key);

    return () => {
      active = false;
      window.removeEventListener("keydown", key);
      dispose();
    };
  }, []);

  /**
   * 追加一条标注，撤销或清空时按最新列表重绘。
   * @param mark 需要追加的标注，省略时重绘整个历史。
   * @returns {void} 无返回值。
   */
  function commit(mark?: IMark): void {
    if (mark) {
      listRef.current.push(mark);
    }

    if (canvasRef.current) {
      paint(canvasRef.current, mark ? [
        mark
      ] : listRef.current, Boolean(mark));
    }

    api.submit(listRef.current);
  }

  return {
    select,
    canvasRef,
    commit,
    done,

    /**
     * 撤销最近一次提交。
     * @returns {void} 无返回值。
     */
    undo(): void {
      listRef.current.pop();
      commit();
    },

    /**
     * 清空已提交的标注。
     * @returns {void} 无返回值。
     */
    clear(): void {
      listRef.current = [];
      commit();
    }
  };
}
