import {
  useEffect,
  useRef,
  useState
} from "react";
import type {
  PointerEvent
} from "react";

import Ink from "./Ink";
import type {
  IMark
} from "../../types";
import message from "../../utils/message";
import paint from "../../utils/paint";
import styles from "./controls.module.css";

const api = window.deskHub.recorder;

function point(event:PointerEvent):{x: number;
y: number;} {
  return {
    x: Math.max(0, Math.min(1, event.clientX / innerWidth)),
    y: Math.max(0, Math.min(1, event.clientY / innerHeight))
  };
}

/**
 * 在指定屏幕上框选区域，或在录制期间绘制后续视频帧需要的标注。
 * @returns 支持撤销、清空和退出的透明叠加层。
 */
export default function Overlay(): React.JSX.Element {
  const [
    select,
    setSelect
  ] = useState(false);

  const [
    tool,
    setTool
  ] = useState<IMark["tool"]>("pen");

  const [
    color,
    setColor
  ] = useState("#fb394c");

  const [
    text,
    setText
  ] = useState("");

  const listRef = useRef<IMark[]>([]);

  const currentRef = useRef<IMark | undefined>(undefined);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    document.body.style.background = "transparent";
    void api.overlay().then(value => {
      setSelect(value.select);
      listRef.current = value.marks;

      if(canvasRef.current) {
        paint(canvasRef.current, value.marks);
      }
    });

    function key(event:KeyboardEvent):void {
      if(event.key === "Escape") {
        api.submit();
      }
    }

    window.addEventListener("keydown", key);

    return () => {
      window.removeEventListener("keydown", key);
    };
  }, []);

  function send():void {
    if(canvasRef.current) {
      paint(canvasRef.current, listRef.current);
    }

    api.submit(listRef.current);
  }

  function move(event:PointerEvent<HTMLCanvasElement>):void {
    const mark = currentRef.current;

    if(!mark) {
      return;
    }

    if(mark.tool === "pen") {
      mark.points.push(point(event));
    } else{
      mark.points[1] = point(event);
    }

    paint(event.currentTarget, [
      ...listRef.current,
      mark
    ]);
  }

  function finish(event:PointerEvent<HTMLCanvasElement>):void {
    const mark = currentRef.current;

    if(!mark) {
      return;
    }

    move(event);
    currentRef.current = undefined;

    if(select) {
      const [
        a,
        b
      ] = mark.points;

      const width = Math.abs(a.x - b.x);

      const height = Math.abs(a.y - b.y);

      if(width * innerWidth >= 16 && height * innerHeight >= 16) {
        api.submit({
          x: Math.min(a.x, b.x),
          y: Math.min(a.y, b.y),
          width,
          height
        });
      }
    }else{
      listRef.current.push(mark);
      send();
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
        onPointerDown={event => {
          if(event.button !== 0) {
            api.submit();

            return;
          }

          event.currentTarget.setPointerCapture(event.pointerId);
          currentRef.current = {
            tool: select ? "box" : tool,
            color: select ? "#37ccf5" : color,
            text,
            points: [
              point(event)
            ]
          };
        }}
        onPointerMove={move}
        onPointerUp={finish} />

      {select ? (
        <div className={styles.hint}>
          {message("pick")}
        </div>
      ) : (
        <Ink
          {...{
            tool,
            setTool,
            color,
            setColor,
            text,
            setText
          }}
          undo={() => {
            listRef.current.pop();
            send();
          }}
          clear={() => {
            listRef.current = [];
            send();
          }} />
      )}
    </div>
  );
}
