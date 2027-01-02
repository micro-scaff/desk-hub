/** 约定物种专属预览与庭院公共控件之间的数据边界。 */
import type {
  JSX,
  Ref
} from "react";

import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import type IGarden from "./IGarden";

interface IDisplay {
  stage: IGarden["stage"];
  controls: JSX.Element;
  overlay?: JSX.Element;
  previewing: boolean;
  width?: number;
  gardenRef?: Ref<HTMLDivElement>;
  petRef?: Ref<HTMLButtonElement>;
  input?: Partial<IAvatarProps>;
  decorate?: (avatar: JSX.Element) => JSX.Element;
}

/** 预览层只能覆盖本次显示，保存外观和漫游配置仍由庭院处理。 */
interface IGardenPreview extends Pick<IGarden, "kind" | "pet" | "stage" | "active"> {
  reacting: boolean;
  children: (display?: IDisplay) => JSX.Element;
}

export type { IGardenPreview as default };
