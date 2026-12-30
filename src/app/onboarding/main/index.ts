import {
  app
} from "electron";
import type {
  BrowserWindow,
  IpcMainInvokeEvent
} from "electron";

import parseReleaseVersion from "@/app/main/updater/parseReleaseVersion";
import onDocumentNavigation from "@/platform/windows/onDocumentNavigation";

import type {
  THomeContext
} from "../contracts";
import guideFor from "./guideFor";
import type IPendingPresentation from "./IPendingPresentation";

type TProvider = (context: THomeContext, version: string) => IPendingPresentation | undefined;

/**
 * 在主窗口注册首页展示接口。同一文档重复查询时复用当前内容，确认成功后才释放。
 * @param main 应用主窗口。
 * @param development 是否为开发构建。
 * @param additional 引导之后按优先级查询的其他展示来源。
 * @returns 判断当前是否需暂停全局截图和菜单截图的函数。
 */
export default function registerHomePresentation(main: BrowserWindow, development: boolean, additional: TProvider[] = []): () => boolean {
  const contents = main.webContents;

  const providers = [
    guideFor,
    ...additional
  ];

  let active: IPendingPresentation | undefined;

  function select(context: THomeContext): IPendingPresentation | undefined {
    const version = parseReleaseVersion(app.getVersion());

    for (const provider of providers) {
      const pending = provider(context, version);

      if (pending) {
        return pending;
      }
    }
  }

  function validate(event: IpcMainInvokeEvent): void {
    if (main.isDestroyed() || event.sender !== contents || event.senderFrame !== contents.mainFrame) {
      throw new Error("仅主窗口可操作首页展示。");
    }
  }

  function visible(): boolean {
    return !main.isDestroyed() && main.isVisible() && !main.isMinimized();
  }

  function notify(): void {
    contents.send("home-presentation:show");
  }

  function reset(): void {
    active = undefined;
  }

  main.on("show", notify);
  main.on("restore", notify);
  onDocumentNavigation(contents, reset);
  contents.on("render-process-gone", reset);

  contents.ipc.handle("home-presentation:get", (event, context: unknown) => {
    validate(event);

    if (context !== "startup" && context !== "reopen" && context !== "home" && context !== "replay") {
      throw new TypeError("首页展示场景无效。");
    }

    if (!visible() || (context === "replay" && (!development || app.isPackaged))) {
      return null;
    }

    active ??= select(context);

    return active?.content ?? null;
  });
  contents.ipc.handle("home-presentation:complete", (event, id: unknown, outcome: unknown) => {
    validate(event);

    if (!active || id !== active.content.id || (outcome !== "completed" && outcome !== "skipped" && outcome !== "closed")) {
      throw new TypeError("首页展示标识或确认结果无效。");
    }

    active.complete(outcome);
    reset();
  });

  return () => {
    return Boolean(active?.blockCapture) && visible();
  };
}
