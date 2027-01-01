/** 统一的本机空闲检测，系统不支持时禁用相关行为。 */
import {
  powerMonitor
} from "electron";

/**
 * 提供空闲时长，不采集按键或窗口内容。
 * @returns 空闲毫秒数，系统不可用或锁定时为空。
 */
export default function readIdle(): number | undefined {
  try {
    const status = powerMonitor.getSystemIdleState(300);

    const idle = powerMonitor.getSystemIdleTime();

    if (status !== "unknown" && Number.isFinite(idle) && idle >= 0) {
      return status === "locked" ? undefined : idle * 1000;
    }
  } catch {

    // 系统未实现空闲检测时保持不可用，绝不根据应用运行时长推断。
  }
}
