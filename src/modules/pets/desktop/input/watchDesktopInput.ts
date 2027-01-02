/** 管理桌宠浮层穿透和外部拖选。 */
import bridge from "../../ipc/bridge";
import onCursorHit from "./onCursorHit";

/**
 * 只在指针命中宠物或按钮时接收输入。抓住宠物后持续接收鼠标，直到松手或取消。
 * @returns 解除事件监听并恢复浮层穿透。
 */
export default function watchDesktopInput(): () => void {
  const {
    pets
  } = bridge;

  let hit = false;

  let externalDrag = false;

  const set = (next: boolean): void => {
    if (hit === next) {
      return;
    }

    hit = next;
    pets.hit(next);
  };

  const check = (x: number, y: number): void => {
    if (document.hidden) {
      set(false);

      return;
    }

    const held = document.querySelector("[data-pet-grab]");

    const target = document.elementFromPoint(x, y)?.closest("[data-pet-body], button:enabled");

    set(Boolean(held || (!externalDrag && target)));
  };

  function move(event: MouseEvent): void {

    // 从其他软件拖选文字经过宠物时，不接管已有手势。
    externalDrag = event.buttons !== 0 && !hit;
    check(event.clientX, event.clientY);
  }

  function checkPointer(event: PointerEvent): void {
    externalDrag = false;
    check(event.clientX, event.clientY);
  }

  function reset(): void {
    externalDrag = false;
    set(false);
  }

  const off = onCursorHit((_x, _y, held, body, button) => {
    set(!document.hidden && (held || (!externalDrag && Boolean(body || button))));
  });

  window.addEventListener("mousemove", move);
  window.addEventListener("pointerdown", checkPointer);
  window.addEventListener("pointerup", checkPointer);
  window.addEventListener("pointercancel", reset);
  window.addEventListener("blur", reset);
  document.addEventListener("visibilitychange", reset);

  return () => {
    reset();
    off();
    window.removeEventListener("mousemove", move);
    window.removeEventListener("pointerdown", checkPointer);
    window.removeEventListener("pointerup", checkPointer);
    window.removeEventListener("pointercancel", reset);
    window.removeEventListener("blur", reset);
    document.removeEventListener("visibilitychange", reset);
  };
}
