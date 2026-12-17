import type {
  WebContents
} from "electron";

/** 仅在主文档被替换时重置页面状态。Electron 22 通过位置参数传递导航信息。 */
export default function onDocumentNavigation(contents: WebContents, reset: () => void): void {
  contents.on("did-start-navigation", (event, _url, isInPlace, isMainFrame) => {
    if ((event.isMainFrame ?? isMainFrame) && !(event.isSameDocument ?? isInPlace)) {
      reset();
    }
  });
}
