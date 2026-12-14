/** 每种宠物各有一份独立的养成进度与桌面显示偏好。 */
import type IPet from "./IPet";

interface IPetHome {
  cat: IPet;
  dog: IPet;
}

export type { IPetHome as default };
