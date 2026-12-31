import type {
  RefObject
} from "react";

import type {
  IRecording
} from "../types";
import type IHistoryView from "./IHistoryView";

/**
 * 历史列表与弹窗共享的页面状态和交互方法。
 */
interface IHistoryState {
  view: IHistoryView;
  listRef: RefObject<HTMLDivElement | null>;
  visible: IRecording[];
  state: "ready" | "failed" | "loading";
  notice: string;
  modal?: {
    item: IRecording;
    deleting: boolean;
  };
  change: (patch: Partial<IHistoryView>) => void;
  removed: (item: IRecording) => void;
  empty: boolean;
  reload: () => void;
  show: (item: IRecording, deleting: boolean) => void;
  close: () => void;
}

export default IHistoryState;
