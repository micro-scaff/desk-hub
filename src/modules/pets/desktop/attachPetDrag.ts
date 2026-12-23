import {
  clamp
} from "@/shared/utils/geometry";

import type startRoaming from "./startRoaming";

interface IGrab {
  id: number;
  x: number;
  y: number;
  offsetX: number;
  offsetY: number;
  moved: boolean;
}

/**
 * 以按下时的抓取点拖动单只宠物，不移动承载猫狗的透明窗口。
 * @param element 当前宠物的位移容器。
 * @param controller 负责暂停并衔接新路线的漫游控制器。
 * @returns 取消当前拖动并解除监听。
 */
export default function attachPetDrag(element: HTMLElement, controller: ReturnType<typeof startRoaming>): () => void {
  let grab: IGrab | undefined;

  function press(event: PointerEvent): void {
    if (grab || !event.isPrimary || event.button !== 0) {
      return;
    }

    event.preventDefault();
    const rect = element.getBoundingClientRect();

    element.setPointerCapture(event.pointerId);
    element.dataset.petGrab = "true";
    grab = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
      moved: false
    };
    controller.hover(true);
  }

  function move(event: PointerEvent): void {
    if (!grab || event.pointerId !== grab.id) {
      return;
    }

    if (!grab.moved && Math.hypot(event.clientX - grab.x, event.clientY - grab.y) < 3) {
      return;
    }

    grab.moved = true;
    const width = Math.max(1, window.innerWidth - element.offsetWidth);

    const height = Math.max(1, window.innerHeight - element.offsetHeight);

    controller.drag({
      x: clamp((event.clientX - grab.offsetX) / width, 0, 1),
      y: clamp((event.clientY - grab.offsetY) / height, 0, 1)
    });
  }

  function cancel(): void {
    if (!grab) {
      return;
    }

    const {
      id
    } = grab;

    grab = undefined;
    delete element.dataset.petGrab;

    if (element.hasPointerCapture(id)) {
      element.releasePointerCapture(id);
    }

    controller.drop();
  }

  function end(event: PointerEvent): void {
    if (event.pointerId !== grab?.id) {
      return;
    }

    if (event.type === "pointerup") {
      move(event);
    }

    cancel();
  }

  element.addEventListener("pointerdown", press);
  element.addEventListener("pointermove", move);
  element.addEventListener("pointerup", end);
  element.addEventListener("pointercancel", end);
  element.addEventListener("lostpointercapture", end);
  window.addEventListener("blur", cancel);
  document.addEventListener("visibilitychange", cancel);

  return () => {
    cancel();
    element.removeEventListener("pointerdown", press);
    element.removeEventListener("pointermove", move);
    element.removeEventListener("pointerup", end);
    element.removeEventListener("pointercancel", end);
    element.removeEventListener("lostpointercapture", end);
    window.removeEventListener("blur", cancel);
    document.removeEventListener("visibilitychange", cancel);
  };
}
