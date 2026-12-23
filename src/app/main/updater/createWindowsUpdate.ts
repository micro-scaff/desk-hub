import {
  createHash
} from "node:crypto";
import {
  createReadStream
} from "node:fs";
import {
  lstat,
  mkdir,
  rename,
  rm
} from "node:fs/promises";
import {
  join
} from "node:path";

import type {
  IUpdateInfo
} from "./IUpdateInfo";
import downloadInstaller from "./downloadInstaller";
import launchInstaller from "./launchInstaller";
import type windowsAsset from "./windowsAsset";

type TAsset = NonNullable<ReturnType<typeof windowsAsset>>;

type TStatus = NonNullable<IUpdateInfo["windows"]>;

interface IWindowsUpdate {
  status: TStatus;
  download: () => Promise<void>;
  install: () => Promise<void>;
  close: () => void;
}

async function matches(file: string, asset: TAsset): Promise<boolean> {
  try {
    const stat = await lstat(file);

    if (!stat.isFile() || stat.size !== asset.size) {
      return false;
    }

    const hash = createHash("sha256");

    for await (const chunk of createReadStream(file)) {
      hash.update(chunk);
    }

    return hash.digest("hex") === asset.sha256;
  } catch {
    return false;
  }
}

/**
 * 为一次已确认的正式发布创建更新操作。只复用摘要一致的安装包，交接前再次核验。
 * @param asset 由主进程核对的 Windows 附件。
 * @param directory 专用缓存目录。
 * @param notify 向主窗口推送进度。
 * @param quit 安装进程创建成功后退出应用。
 * @returns 本次版本的状态和操作。
 */
export default async function createWindowsUpdate(asset: TAsset, directory: string, notify: () => void, quit: () => void): Promise<IWindowsUpdate> {
  const file = join(directory, asset.name);

  const partial = join(directory, "download.part");

  // 更新后仍在运行旧版，说明此前已发起安装但未完成，例如用户取消了系统授权。
  const attempted = join(directory, `pending-${asset.name}`);

  let cached = file;

  const controller = new AbortController();

  const status: TStatus = {
    phase: "available",
    percent: 0,
    notes: asset.notes
  };

  if (await matches(attempted, asset)) {
    cached = attempted;
    status.phase = "failed";
    status.error = "install";
    status.percent = 100;
  } else if (await matches(file, asset)) {
    status.phase = "ready";
    status.percent = 100;
  }

  function update(phase: TStatus["phase"], percent: number, error?: TStatus["error"]): void {
    Object.assign(status, {
      phase,
      percent,
      error
    });
    notify();
  }

  async function download(): Promise<void> {
    if (status.phase !== "available" && !(status.phase === "failed" && status.error !== "install")) {
      throw new Error("当前状态不允许下载。");
    }

    update("downloading", 0);

    try {
      await mkdir(directory, {
        recursive: true
      });
      await rm(partial, {
        force: true
      });
      await downloadInstaller(asset, partial, percent => {
        update("downloading", percent);
      }, controller.signal);
      await rename(partial, file);
      cached = file;
      update("ready", 100);
    } catch (error) {
      update("failed", 0, (error as NodeJS.ErrnoException)?.code === "VERIFICATION_FAILED" ? "verification" : "download");
    }
  }

  async function install(): Promise<void> {
    const retry = status.phase === "failed" && status.error === "install";

    if (status.phase !== "ready" && !retry) {
      throw new Error("尚未完成下载。");
    }

    update("installing", 100);

    try {
      if (cached !== attempted) {
        await rename(file, attempted);
        cached = attempted;
      }

      if (!await matches(attempted, asset)) {
        update("failed", 0, "verification");

        return;
      }

      if (controller.signal.aborted) {
        return;
      }

      await launchInstaller(attempted);
    } catch {
      if (await matches(cached, asset)) {
        update("failed", 100, "install");
      } else {
        update("failed", 0, "verification");
      }

      return;
    }

    quit();
  }

  return {
    status,
    download,
    install,
    close() {
      controller.abort();
    }
  };
}
