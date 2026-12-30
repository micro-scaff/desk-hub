import type {
  Rectangle
} from "electron";

import type {
  IScreenImage
} from "@/platform/screens";
import type TScrollHandler from "@/shared/contracts/capture/TScrollHandler";

import type IScrollRegion from "../IScrollRegion";
import type {
  createOverlays
} from "../overlays";

interface ISelection {
  reset: () => void;
  select: (senderId: number, box: Rectangle) => void;
  finish: (pending: Promise<IScreenImage[]>, run: TScrollHandler, signal: AbortSignal) => Promise<Uint8Array | undefined>;
}

/**
 * 将滚动选区绑定到发起框选的显示器，并在开始采集时交接对应原图。
 * @param overlays 查询当前浮层并结束框选的接口。
 * @param session 当前截图会话的状态。
 * @param session.scroll 是否允许本轮浮层提交滚动选区。
 * @returns 重置、提交选区和启动滚动采集的操作。
 */
export default function createSelection(overlays: Pick<ReturnType<typeof createOverlays>, "frame" | "finish">, session: { scroll: boolean }): ISelection {
  let selected: IScrollRegion | undefined;

  return {
    reset() {
      selected = undefined;
    },
    select(id, box) {
      const frame = overlays.frame(id);

      if (session.scroll && frame?.ready) {
        selected = {
          box,
          displayId: frame.displayId
        };
        overlays.finish();
      }
    },
    async finish(pending, run, signal) {
      const region = selected;

      if (!region) {
        return;
      }

      const screens = await pending;

      const first = screens.find(item => {
        return item.display.id === region.displayId;
      });

      if (first && !signal.aborted) {
        return run(first, region.box, signal);
      }
    }
  };
}
