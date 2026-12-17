import type {
  BrowserWindow
} from "electron";

import type TPinBackground from "../../types/TPinBackground";
import type IPin from "./IPin";

interface IPinSet {
  pins: Map<number, IPin>;
  groups: string[];
  solo: boolean;
  background: TPinBackground;
  main: () => BrowserWindow;
}

export type { IPinSet as default };
