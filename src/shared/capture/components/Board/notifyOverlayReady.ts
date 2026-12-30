/**
 * macOS 透明浮层已提前入场。画布绘制后等一次渲染机会，避免露出空白底色。
 * @returns 取消延迟通知的函数，已同步通知时返回 undefined。
 */
export default function notifyOverlayReady(): (() => void) | undefined {
  const {
    ready
  } = window.deskHub.capture;

  if (!window.deskHub.mac) {
    ready();

    return;
  }

  // requestAnimationFrame 在绘制前执行，下一任务再通知主进程。窗口被遮挡停帧时仍可唤起。
  let timer: number;

  const frame = requestAnimationFrame(() => {
    clearTimeout(timer);
    timer = window.setTimeout(ready, 0);
  });

  timer = window.setTimeout(() => {
    cancelAnimationFrame(frame);
    ready();
  }, 34);

  return () => {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
  };
}
