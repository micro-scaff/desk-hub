/**
 * 声明主窗口、录制控制条和标注浮层的通信接口。
 */
/** 录制工作区和悬浮窗口共用的控制接口。 */
import type ISource from "./ISource";
import type IBox from "./IBox";
import type IMark from "./IMark";
import type IFrame from "./IFrame";
import type IStatus from "./IStatus";
import type TAction from "./TAction";

/**
 * 主窗口与录屏工具条、标注窗口间的限定通信。
 */
interface IControl {
  probe: (token: string, start: boolean) => Promise<void>;
  sources: (windows: boolean) => Promise<ISource[]>;
  screenAccess: (openSettings: boolean) => Promise<boolean>;
  select: (sourceId: string) => Promise<void>;
  prepare: (settings: {
    sourceId: string;
    region?: IBox;
    hideExtras: boolean;
    clicks: boolean;
    keys: boolean;
    pointer: boolean;
    audioOnly: boolean;
    hideBar: boolean;
  }) => Promise<void>;
  release: () => Promise<void>;
  region: (id: string) => Promise<IBox | undefined>;
  overlay: () => Promise<{
    select: boolean;
    marks: IMark[];
  }>;
  submit: (data?: IBox | IMark[]) => void;
  draft: (mark?: IMark) => void;
  onDraft: (callback: (mark?: IMark) => void) => () => void;
  marks: (callback: (data: IMark[]) => void) => () => void;
  signal: (callback: (value: Pick<IFrame, "pointer" | "shortcut">) => void) => () => void;
  onVisibility: (callback: (visible: boolean) => void) => () => void;
  update: (state: IStatus) => void;
  status: (callback: (state: IStatus) => void) => () => void;
  action: (name: TAction) => void;
  onAction: (callback: (name: TAction) => void) => () => void;
  appStart: () => Promise<void>;
  appStop: () => void;
  appSamples: (callback: (samples: Float32Array) => void) => () => void;
}

export default IControl;
