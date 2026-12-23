import {
  app,
  powerMonitor
} from "electron";

import RestClock from "../domain/RestClock";

interface IIdle {
  clock: RestClock;
  sleeping: () => boolean;
  sample: () => boolean;
  available: () => boolean;
}

/**
 * 空闲状态只能由系统提供。锁屏与休眠可能嵌套，二者全部解除才恢复。
 * @param tick 屏幕状态变化时立即隐藏或检查气泡。
 * @returns 本轮计时、可用性和采样入口。
 */
export default function registerIdle(tick: () => void): IIdle {
  const clock = new RestClock();

  const reasons = new Set<string>();

  function update(reason: string, pause: boolean): void {
    if (pause) {
      reasons.add(reason);
      clock.pause(Date.now());
    } else {
      reasons.delete(reason);

      if (reasons.size === 0) {
        clock.resume(Date.now());
      }
    }

    tick();
  }

  const suspend = (): void => {
    update("sleep", true);
  };

  const resume = (): void => {
    update("sleep", false);
  };

  const lock = (): void => {
    update("lock", true);
  };

  const unlock = (): void => {
    update("lock", false);
  };

  powerMonitor.on("suspend", suspend);
  powerMonitor.on("resume", resume);
  powerMonitor.on("lock-screen", lock);
  powerMonitor.on("unlock-screen", unlock);
  app.once("will-quit", () => {
    powerMonitor.off("suspend", suspend);
    powerMonitor.off("resume", resume);
    powerMonitor.off("lock-screen", lock);
    powerMonitor.off("unlock-screen", unlock);
  });

  function readIdle(): number | undefined {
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

  return {
    clock,
    sleeping: () => {
      return reasons.size > 0;
    },
    available: () => {
      return readIdle() !== undefined;
    },
    sample: () => {
      const idle = readIdle();

      if (idle === undefined) {
        clock.reset();

        return false;
      }

      return clock.sample(performance.now(), idle);
    }
  };
}
