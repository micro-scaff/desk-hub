/**
 * 监听窗口级手势结束，处理跨屏幕丢失松手事件及窗口失焦。
 * @param target 捕获指针的画板。
 * @param pointerId 当前手势的指针编号。
 * @param finish 正常结束传入末点，系统取消或失焦时不传入坐标。
 * @param pointerType 指针类型；跨屏鼠标重新按下时编号可能变化。
 * @returns 清理本次手势监听的函数。
 */
export default function watchPointerEnd(target: HTMLElement, pointerId: number, finish: (event?: PointerEvent) => void, pointerType?: string): () => void {
  const capture = {
    capture: true
  };

  function up(event: PointerEvent): void {
    if (event.pointerId === pointerId) {
      finish(event);
    }
  }

  function cancel(event: PointerEvent): void {
    if (event.pointerId === pointerId) {
      finish();
    }
  }

  function move(event: PointerEvent): void {
    if (event.pointerType === "mouse" && (event.buttons & 1) === 0) {
      up(event);
    }
  }

  function blur(): void {
    finish();
  }

  // 已经开始下一次点击时，上一次鼠标手势必然结束；补回可能未送达的松手事件。
  function down(event: PointerEvent): void {
    if (event.button === 0 && (event.pointerId === pointerId || (pointerType === "mouse" && event.pointerType === "mouse"))) {
      finish();
    }
  }

  function lost(event: PointerEvent): void {
    if (event.target === target) {
      cancel(event);
    }
  }

  target.addEventListener("lostpointercapture", lost);
  window.addEventListener("pointerup", up, capture);
  window.addEventListener("pointercancel", cancel, capture);
  window.addEventListener("pointermove", move, capture);
  window.addEventListener("pointerdown", down, capture);
  window.addEventListener("blur", blur);

  return () => {
    target.removeEventListener("lostpointercapture", lost);
    window.removeEventListener("pointerup", up, capture);
    window.removeEventListener("pointercancel", cancel, capture);
    window.removeEventListener("pointermove", move, capture);
    window.removeEventListener("pointerdown", down, capture);
    window.removeEventListener("blur", blur);

    try {
      if (target.hasPointerCapture(pointerId)) {
        target.releasePointerCapture(pointerId);
      }
    } catch {

      // 系统可能已释放该指针，继续完成手势状态清理。
    }
  };
}
