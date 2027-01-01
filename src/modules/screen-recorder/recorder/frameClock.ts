/**
 * 统一管理录制帧定时器，在暂停且窗口不可见时停止绘制。
 */
import type {
  IControl
} from "../types";

interface IClock {
  pause: () => void;
  resume: () => boolean;
  close: () => void;
}

/**
 * 录制期间始终按指定帧率绘制，恢复时先合成完整画面再允许编码。
 * @param fps 目标帧率。
 * @param tick 包含尺寸校验和隐私遮挡的单帧合成函数。
 * @param observe 可选的主窗口可见性订阅，无订阅时保留预览。
 * @returns 暂停、恢复及销毁定时器的方法。
 */
export default function frameClock(fps: number, tick: () => void, observe?: IControl["onVisibility"]): IClock {
  let visible = true;

  let paused = false;

  let closed = false;

  let timer: number | undefined = window.setInterval(tick, 1000 / fps);

  /**
   * 仅切换绘制状态时修改定时器，避免重复订阅。
   * @returns {void} 无返回值。
   */
  function sync(): void {
    if (closed || (paused && !visible)) {
      window.clearInterval(timer);
      timer = undefined;
    } else if (timer === undefined) {
      timer = window.setInterval(tick, 1000 / fps);
      tick();
    }
  }

  const stop = observe?.(value => {
    visible = value;
    sync();
  });

  return {

    /**
     * 暂停编码后仅按预览需要绘制。
     * @returns {void} 无返回值。
     */
    pause() {
      paused = true;
      sync();
    },

    /**
     * 重启合成，若首帧校验失败则阻止恢复编码。
     * @returns 是否可以继续录制。
     */
    resume() {
      paused = false;
      sync();

      return !closed;
    },

    /**
     * 关闭后忽略迟到的可见性事件。
     * @returns {void} 无返回值。
     */
    close() {
      if (closed) {
        return;
      }

      closed = true;
      stop?.();
      sync();
    }
  };
}
