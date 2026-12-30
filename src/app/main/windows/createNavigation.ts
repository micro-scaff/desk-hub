import type {
  WebContents
} from "electron";

import onDocumentNavigation from "@/platform/windows/onDocumentNavigation";
import type {
  TPage
} from "@/shared/contracts/tools";

/**
 * 主窗口显示时 React 可能还在加载，等页面注册完两类监听器再投递消息。
 * @param contents 接收页面切换和图片消息的主窗口内容。
 * @returns 在监听器就绪后投递页面标识或图片的函数。
 */
export default function createNavigation(contents: WebContents): (target: TPage | Uint8Array) => void {
  let ready = false;

  let pendingImage: Uint8Array | undefined;

  let pendingPage: TPage | undefined;

  function flush(): void {
    if (!ready || contents.isDestroyed()) {
      return;
    }

    if (pendingImage) {
      contents.send("extract", pendingImage);
      pendingImage = undefined;
    }

    if (pendingPage) {
      contents.send("navigate", pendingPage);
      pendingPage = undefined;
    }
  }

  onDocumentNavigation(contents, () => {
    ready = false;
  });

  // 只接收本窗口的就绪信号，截图浮层与主窗口共用同一个预加载脚本。
  contents.ipc.on("navigation:ready", () => {
    ready = true;
    flush();
  });

  return target => {
    if (typeof target === "string") {
      pendingPage = target;
    } else {

      // 新截图会自动打开文字识别页，只有之后明确选择的页面才应覆盖它。
      pendingImage = target;
      pendingPage = undefined;
    }

    flush();
  };
}
