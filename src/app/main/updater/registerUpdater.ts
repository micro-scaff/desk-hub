import {
  app,
  ipcMain,
  shell
} from "electron";
import type {
  BrowserWindow,
  IpcMainInvokeEvent
} from "electron";

import {
  release as systemRelease
} from "node:os";
import {
  join
} from "node:path";

import type {
  IUpdateInfo
} from "./IUpdateInfo";
import clearUpdates from "./clearUpdates";
import createWindowsUpdate from "./createWindowsUpdate";
import dailyCheck from "./dailyCheck";
import fetchLatest from "./fetchLatest";
import windowsAsset from "./windowsAsset";

/**
 * 共享自动与手动检查，仅允许主窗口对已确认的版本执行下载和安装。
 * @param main DeskHub 主窗口。
 * @param autoCheck Windows 自动检查开关。
 * @returns 设置变更时启停自动检查的方法。
 */
export default function registerUpdater(main: BrowserWindow, autoCheck = true): (enabled: boolean) => void {
  const windows = process.platform === "win32" && app.isPackaged;

  const directory = windows ? join(app.getPath("userData"), "windows-update") : "";

  const cleanup = windows ? clearUpdates(directory, app.getVersion()) : undefined;

  let pending: Promise<IUpdateInfo> | undefined;

  let release: IUpdateInfo | undefined;

  let update: Awaited<ReturnType<typeof createWindowsUpdate>> | undefined;

  function notify(): void {
    if (release && !main.isDestroyed()) {
      main.webContents.send("update:result", release);
    }
  }

  async function query(): Promise<IUpdateInfo> {
    let asset: ReturnType<typeof windowsAsset>;

    const info = await fetchLatest(app.getVersion(), undefined, windows ? (data, proxy) => {
      asset = windowsAsset(data, proxy, systemRelease());
    } : undefined);

    await cleanup;

    if (asset) {
      await clearUpdates(directory, info.current, asset.name);
      update = await createWindowsUpdate(asset, directory, notify, () => {
        app.quit();
      });
      info.windows = update.status;
    } else {
      update = undefined;
    }

    release = info;
    notify();

    return info;
  }

  function check(): Promise<IUpdateInfo> {
    if (release && (release.windows?.phase === "downloading" || release.windows?.phase === "installing")) {
      notify();

      return Promise.resolve(release);
    }

    pending ??= query().finally(() => {
      pending = undefined;
    });

    return pending;
  }

  function validate(event: IpcMainInvokeEvent): void {
    if (main.isDestroyed() || main.webContents !== event.sender || event.senderFrame !== main.webContents.mainFrame) {
      throw new Error("仅主窗口可操作更新。");
    }
  }

  function requireUpdate(event: IpcMainInvokeEvent, version: unknown): NonNullable<typeof update> {
    validate(event);

    if (pending || !update || !release?.latest || release.latest !== version) {
      throw new Error("请重新确认更新版本。");
    }

    return update;
  }

  function automatic(): void {
    void check().catch(error => {
      console.warn("检查更新失败", error);
    });
  }

  const daily = process.platform === "win32" ? dailyCheck(join(app.getPath("userData"), "windows-update"), automatic) : undefined;

  const timer = daily ? undefined : setTimeout(automatic, 5000);

  daily?.enable(autoCheck);

  ipcMain.handle("update:check", event => {
    validate(event);
    daily?.mark();

    return check();
  });
  ipcMain.handle("update:open", async event => {
    validate(event);

    if (!release?.latest) {
      throw new Error("没有可用的发布页。");
    }

    await shell.openExternal(release.url);
  });
  ipcMain.handle("update:download", (event, version: unknown) => {
    return requireUpdate(event, version).download();
  });
  ipcMain.handle("update:install", (event, version: unknown) => {
    return requireUpdate(event, version).install();
  });

  main.webContents.on("did-finish-load", notify);

  app.once("will-quit", () => {
    clearTimeout(timer);
    daily?.enable(false);
    update?.close();
  });

  return enabled => {
    daily?.enable(enabled);
  };
}
