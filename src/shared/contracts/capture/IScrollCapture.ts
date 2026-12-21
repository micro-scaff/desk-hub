import type {
  Rectangle
} from "electron";

import type TScrollHandler from "./TScrollHandler";

interface IScrollCapture {
  startScroll: (run: TScrollHandler) => Promise<Uint8Array | undefined>;
  selectRegion: (senderId: number, box: Rectangle) => void;
}

export type { IScrollCapture as default };
