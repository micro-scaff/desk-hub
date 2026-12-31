import {
  useRef,
  useState
} from "react";
import type {
  HTMLAttributes,
  KeyboardEventHandler,
  PointerEvent
} from "react";

import type ISetup from "../ISetup";
import type {
  IBox
} from "../types";

type TLayer = "cameraBox" | "watermarkBox";

interface IDrag {
  x: number;
  y: number;
  id: number;
  key: TLayer | "masks";
  initial?: IBox;
}

interface IResult {
  box?: IBox;
  events: HTMLAttributes<HTMLDivElement>;
  moveByKey: (name:TLayer)=>KeyboardEventHandler;
}

function clamp(n:number, max = 1):number {
  return Math.min(max, Math.max(0, n));
}

function point(event:PointerEvent<HTMLDivElement>): {x: number;
y: number;} {
  const rect = event.currentTarget.getBoundingClientRect();

  return {
    x: clamp((event.clientX - rect.x) / rect.width),
    y: clamp((event.clientY - rect.y) / rect.height)
  };
}

function selection(drag:IDrag, event:PointerEvent<HTMLDivElement>): IBox {
  const {
    x, y
  } = point(event);

  return {
    x: Math.min(x, drag.x),
    y: Math.min(y, drag.y),
    width: Math.abs(x - drag.x),
    height: Math.abs(y - drag.y)
  };
}

/**
 * 以预览图为参照，移动画中画、水印或框选遮挡，指针取消时不写入未完成的遮挡。
 * @param props 对当前录制选项的访问与更新。
 * @param mask 是否处于框选遮挡状态。
 * @returns 实时选区、容器事件和键盘微调方法。
 */
export default function useOverlayDrag(props:ISetup, mask:boolean):IResult {
  const dragRef = useRef<IDrag | undefined>(undefined);

  const [
    box,
    setBox
  ] = useState<IBox>();

  function update(key:TLayer, initial:IBox, dx:number, dy:number):void {
    props.change({
      [key]: {
        ...initial,
        x: clamp(initial.x + dx, 1 - initial.width),
        y: clamp(initial.y + dy, 1 - initial.height)
      }
    });
  }

  function cancel():void {
    dragRef.current = undefined;
    setBox(undefined);
  }

  function start(event:PointerEvent<HTMLDivElement>):void {
    if (!event.isPrimary || event.button !== 0) {
      return;
    }

    const name = (event.target as Element).closest<HTMLElement>("[data-move]")?.dataset.move;

    if (mask) {
      dragRef.current = {
        ...point(event),
        id: event.pointerId,
        key: "masks"
      };
    } else if (name === "cameraBox" || name === "watermarkBox") {
      dragRef.current = {
        ...point(event),
        id: event.pointerId,
        key: name,
        initial: props.value[name]
      };
    } else {
      return;
    }

    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function move(event:PointerEvent<HTMLDivElement>):void {
    const drag = dragRef.current;

    if (!drag || drag.id !== event.pointerId) {
      return;
    }

    if (drag.key === "masks") {
      setBox(selection(drag, event));
    } else if (drag.initial) {
      const p = point(event);

      update(drag.key, drag.initial, p.x - drag.x, p.y - drag.y);
    }
  }

  function finish(event:PointerEvent<HTMLDivElement>):void {
    const drag = dragRef.current;

    if (drag?.key === "masks" && drag.id === event.pointerId) {
      const rect = selection(drag, event);

      if (rect.width > 0 && rect.height > 0) {
        props.change({
          masks: [
            ...props.value.masks,
            rect
          ]
        });
      }
    }

    cancel();
  }

  function moveByKey(name:TLayer): KeyboardEventHandler {
    return event => {
      const dx = Number(event.key === "ArrowRight") - Number(event.key === "ArrowLeft");

      const dy = Number(event.key === "ArrowDown") - Number(event.key === "ArrowUp");

      if(dx || dy) {
        event.preventDefault();
        update(name, props.value[name], dx * 0.01, dy * 0.01);
      }
    };
  }

  return {
    box,
    moveByKey,
    events: {
      onPointerDown: start,
      onPointerMove: move,
      onPointerUp: finish,
      onPointerCancel: cancel,
      onLostPointerCapture: cancel
    }
  };
}
