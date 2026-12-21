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

/** 选区只绑定当前浮层，采集开始时按显示器编号交接原图。 */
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
