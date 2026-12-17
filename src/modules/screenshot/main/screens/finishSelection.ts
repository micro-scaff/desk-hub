import type ICaptureHost from "../ICaptureHost";
import type IScrollRegion from "../IScrollRegion";
import {
  captureScroll
} from "../scroll";
import type IScreenImage from "./IScreenImage";

/** 滚动截图始终从已选屏幕的干净首帧开始拼接。 */
export default async function finishSelection(pending: Promise<IScreenImage[]>, selected: IScrollRegion | undefined, host: ICaptureHost, signal: AbortSignal): Promise<Uint8Array | undefined> {
  if (!selected) {
    return;
  }

  const screens = await pending;

  const first = screens.find(item => {
    return item.display.id === selected.displayId;
  });

  if (first) {
    return captureScroll(first, selected.box, host.createScrollBar, signal);
  }
}
