/**
 * 录制前和录制期间检查保存磁盘的可用空间。
 */
import message from "../utils/message";

const minimumFreeBytes = 10 * 1024 ** 3;

/**
 * 判断可用空间是否低于录制下限，忽略系统无法查询时返回的负数。
 * @param bytes 保存磁盘的可用字节数。
 * @returns 是否需要阻止或停止录制。
 */
function isLowSpace(bytes: number): boolean {
  return bytes >= 0 && bytes < minimumFreeBytes;
}

/**
 * 限制磁盘空间查询频率，低空间时先收尾，避免旧会话的查询影响新任务。
 * @param warn 显示磁盘错误。
 * @param end 停止本次录制并向回放界面传递原因。
 * @returns 开始检查、定期更新和读取可用字节数的方法。
 */
export default function spaceMonitor(warn: (error: unknown) => void, end: (reason: string) => void): {
 read: ()=>number;
 check: ()=>Promise<void>;
 refresh: ()=>void;
 stop: ()=>void;
} {
  const api = window.deskHub.recorder;

  let free = 0;

  let busy = false;

  let stopped = false;

  let next = 0;

  return {
    read: () => {
      return free;
    },
    stop() {
      stopped = true;
    },
    async check() {
      free = await api.space();

      if (isLowSpace(free)) {
        throw new Error(message("lowSpace"));
      }
    },
    refresh() {
      if(stopped || busy || Date.now() < next) {
        return;
      }

      next = Date.now() + 5000;
      busy = true;
      void api.space().then(value => {
        free = value;

        if (!stopped && isLowSpace(value)) {
          const reason = message("lowSpaceStopped");

          stopped = true;
          warn(reason);
          end(reason);
        }
      }).catch(warn).finally(() => {
        busy = false;
      });
    }
  };
}
