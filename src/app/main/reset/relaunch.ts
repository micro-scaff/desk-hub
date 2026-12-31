import {
  app
} from "electron";

import loginSettings from "../loginSettings";

/**
 * 保留原进程的运行参数，移除后台登录标志，让重置后主窗口可见。
 * @returns {void} 安排重启后留出本轮消息处理时间，再请求正常退出。
 */
export default function relaunch(): void {
  app.relaunch({
    args: process.argv.slice(1).filter(arg => {
      return arg !== loginSettings.flag;
    })
  });
  setImmediate(() => {
    app.quit();
  });
}
