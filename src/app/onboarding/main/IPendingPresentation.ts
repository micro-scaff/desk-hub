import type {
  IHomePresentation,
  THomeOutcome
} from "../contracts";

/**
 * 每类展示自行判断展示频率，并在确认时更新自己的记录。
 * @property content 交给主窗口显示的本轮内容。
 * @property blockCapture 展示期间是否暂停全局截图。
 * @property complete 同步提交确认结果，写入失败时抛出错误以保留本轮内容。
 */
interface IPendingPresentation {
  content: IHomePresentation;
  blockCapture: boolean;
  complete: (outcome: THomeOutcome) => void;
}

export type { IPendingPresentation as default };
