import type IScrollCapture from "@/shared/contracts/capture/IScrollCapture";

/** 主进程通过该接口触发截图或按工具开关调整待命窗口。 */
interface ICaptureService extends IScrollCapture {
  start: (fromTray?: boolean) => Promise<void>;
  setEnabled: (enabled: boolean) => void;
}

export type { ICaptureService as default };
