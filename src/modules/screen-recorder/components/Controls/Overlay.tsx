/**
 * 在目标窗口或录制区域上框选画面、绘制标注和输入文字。
 */
import {
  useRef,
  useState
} from "react";
import type {
  PointerEvent
} from "react";

import {
  clamp,
  rectangle
} from "@/shared/capture/utils/geometry";
import type IPoint from "@/shared/utils/geometry/IPoint";

import Ink from "./Ink";
import InkText from "./InkText";
import inkStroke from "./inkStroke";
import type {
  IMark
} from "../../types";
import message from "../../utils/message";
import useInkHistory from "./useInkHistory";
import styles from "./controls.module.css";

const api = window.deskHub.recorder;

/**
 * 将指针约束在浮层范围内，捕获后移出窗口也能在边缘结束笔迹。
 * @param event 当前指针事件。
 * @returns 相对录制区域的归一化坐标。
 */
function point(event: PointerEvent): IPoint {
  return {
    x: clamp(event.clientX / innerWidth, 0, 1),
    y: clamp(event.clientY / innerHeight, 0, 1)
  };
}

/**
 * 保持已提交画布不变，在独立图层预览一次手势。
 * @returns 支持撤销、清空和退出的透明标注窗口。
 */
export default function Overlay(): React.JSX.Element {
  const [
    tool,
    setTool
  ] = useState<IMark["tool"]>("pen");

  const [
    color,
    setColor
  ] = useState("#fb394c");

  const [
    label,
    setLabel
  ] = useState<IMark>();

  const layerRef = useRef<HTMLCanvasElement>(null);

  const strokeRef = useRef<ReturnType<typeof inkStroke> | undefined>(undefined);

  /**
   * 中断尚未提交的笔迹，忽略其他指针的取消事件。
   * @param event 取消手势的指针，主动关闭时省略。
   * @returns {void} 无返回值。
   */
  function cancel(event?: PointerEvent): void {
    if (event && strokeRef.current?.pointerId !== event.pointerId) {
      return;
    }

    strokeRef.current?.cancel();
    strokeRef.current = undefined;
  }

  const {
    select, canvasRef, commit, done, undo, clear
  } = useInkHistory(cancel);

  /**
   * 文字单击即编辑，其他工具捕获当前指针直到松开。
   * @param event 主指针按下事件。
   * @returns {void} 无返回值。
   */
  function start(event: PointerEvent<HTMLCanvasElement>): void {
    if (event.button !== 0) {
      done();

      return;
    }

    if (!event.isPrimary || select === undefined || !layerRef.current || label || strokeRef.current) {
      return;
    }

    const mark: IMark = {
      tool: select ? "box" : tool,
      color: select ? "#37ccf5" : color,
      text: "",
      points: [
        point(event)
      ]
    };

    if (mark.tool === "text") {
      event.preventDefault();
      setLabel(mark);

      return;
    }

    event.currentTarget.setPointerCapture(event.pointerId);
    strokeRef.current = inkStroke(event.currentTarget, layerRef.current, mark, event.pointerId, select ? undefined : api.draft);
  }

  /**
   * 松手时只发送最终结果，过小的录制选区可重新框选。
   * @param event 主指针松开事件。
   * @returns {void} 无返回值。
   */
  function finish(event: PointerEvent<HTMLCanvasElement>): void {
    if (strokeRef.current?.pointerId !== event.pointerId) {
      return;
    }

    const mark = strokeRef.current.finish(point(event));

    strokeRef.current = undefined;

    if (select) {
      const box = rectangle(mark.points[0], mark.points[1]);

      if (box.width * innerWidth >= 16 && box.height * innerHeight >= 16) {
        api.submit(box);
      }
    } else {
      commit(mark);
    }
  }

  return (
    <div
      className={styles.overlay}
      data-select={select}>
      <canvas
        ref={canvasRef}
        width={innerWidth}
        height={innerHeight}
        onPointerDown={start}
        onPointerMove={event => {
          if (strokeRef.current?.pointerId === event.pointerId) {
            strokeRef.current.move(point(event));
          }
        }}
        onPointerCancel={cancel}
        onLostPointerCapture={cancel}
        onPointerUp={finish} />

      <canvas
        ref={layerRef}
        width={0}
        height={0}
        aria-hidden />

      {select && (
        <div className={styles.hint}>
          {message("pick")}
        </div>
      )}

      {select === false && (
        <Ink
          tool={tool}
          setTool={setTool}
          color={color}
          setColor={setColor}
          done={done}
          undo={undo}
          clear={clear} />
      )}

      {label && (
        <InkText
          mark={label}
          finish={mark => {
            setLabel(undefined);

            if (mark) {
              commit(mark);
            }
          }} />
      )}
    </div>
  );
}
