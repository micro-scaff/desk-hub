import {
  mkdirSync,
  readFileSync,
  writeFileSync
} from "node:fs";
import {
  join
} from "node:path";

/**
 * 按本地日期调度 Windows 更新检查，跨进程重启共享日期，不随设置迁移。
 * @param directory 当前用户的更新缓存目录。
 * @param check 触发一次自动检查。
 * @returns 开关控制和手动检查日期记录方法。
 */
export default function dailyCheck(directory: string, check: () => void): {
  enable: (value: boolean) => void;
  mark: () => void;
} {
  const file = join(directory, "last-check");

  let last = "";

  let timer: NodeJS.Timeout | undefined;

  try {
    last = readFileSync(file, "utf8");
  } catch {

    // 首次运行没有日期记录。
  }

  function mark(): void {
    const today = new Date().toDateString();

    if (last === today) {
      return;
    }

    // 请求开始前记录，断网或超时也不会导致后台不断重试。
    last = today;

    try {
      mkdirSync(directory, {
        recursive: true
      });
      writeFileSync(file, today);
    } catch (error) {
      console.warn("无法记录更新检查日期", error);
    }
  }

  function tick(): void {
    const now = new Date();

    const next = new Date(now);

    next.setHours(24, 0, 5, 0);
    timer = setTimeout(tick, next.getTime() - now.getTime());

    if (last !== now.toDateString()) {
      mark();
      check();
    }
  }

  return {
    mark,
    enable(value) {
      if (value) {
        timer ??= setTimeout(tick, 5000);
      } else {
        clearTimeout(timer);
        timer = undefined;
      }
    }
  };
}
