/** 兼容新旧 Electron 的导航事件，保证庭院与桌面切换文档时清理临时状态。 */
import type {
  WebContents
} from "electron";

/**
 * 仅在主文档被替换时重置页面状态。Electron 22 通过位置参数传递导航信息。
 * @param contents 需要监听主文档导航的窗口内容。
 * @param reset 主文档被替换时清理页面状态的函数。
 * @returns {void} 无返回值。
 */
export default function onDocumentNavigation(contents: WebContents, reset: () => void): void {
  contents.on("did-start-navigation", (event, _url, isInPlace, isMainFrame) => {
    if ((event.isMainFrame ?? isMainFrame) && !(event.isSameDocument ?? isInPlace)) {
      reset();
    }
  });
}
