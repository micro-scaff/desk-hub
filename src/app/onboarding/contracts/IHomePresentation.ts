import type TGuideStep from "./TGuideStep";

/**
 * 主进程选定的本轮首页展示内容，确认时只回传标识和用户操作。
 */
interface IHomePresentation {
  id: string;
  type: "welcome" | "update";
  version: string;
  steps: TGuideStep[];
}

export type { IHomePresentation as default };
