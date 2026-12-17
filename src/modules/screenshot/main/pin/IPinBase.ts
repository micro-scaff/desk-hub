import type {
  Size
} from "electron";

interface IPinBase {
  bytes: Uint8Array;
  size: Size;
  gray: boolean;
  invert: boolean;
}

export type { IPinBase as default };
