import {
  desktopCapturer
} from "electron";
import type {
  DesktopCapturerSource,
  WebContents
} from "electron";

/**
 * 只为一次系统音量检测临时提供无缩略图的屏幕源，不改动录屏来源列表。
 * @param web 主窗口内容。
 * @param occupied 当前是否已有选源。
 * @returns 取用一次临时授权及主动撤销的方法。
 */
export default function registerProbe(web: WebContents, occupied: () => boolean): {
  take: () => DesktopCapturerSource | undefined;
  clear: () => void;
} {
  let lease = "";

  let source: DesktopCapturerSource | undefined;

  let timer: ReturnType<typeof setTimeout> | undefined;

  function clear(): void {
    clearTimeout(timer);
    lease = "";
    source = undefined;
  }

  web.ipc.handle("recorder:probe", async (event, token: string, start: boolean) => {
    if (event.senderFrame !== web.mainFrame || typeof token !== "string" || !token) {
      throw new Error("无效的设备检测请求。");
    }

    if (!start) {
      if (token === lease) {
        clear();
      }

      return;
    }

    if (occupied()) {
      throw new Error("请先停止录制或预览。");
    }

    clear();
    lease = token;
    const list = await desktopCapturer.getSources({
      types: [
        "screen"
      ],
      thumbnailSize: {
        width: 0,
        height: 0
      }
    });

    if (lease !== token || list.length === 0 || occupied()) {
      throw new Error("无法检测系统音频。");
    }

    [
      source
    ] = list;
    timer = setTimeout(clear, 5000);
  });

  return {
    clear,
    take() {
      const result = source;

      clear();

      return result;
    }
  };
}
