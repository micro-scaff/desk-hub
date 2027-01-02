/** 仅在庭院预览期间有效的宠物模型参数。 */
import type IAvatarProps from "../../types/avatar/IAvatarProps";
import type TModelAction from "../../types/action/TModelAction";

/** 桌面只同步年龄，动作、原画对照和调试参数留在庭院内。 */
interface IModelPreview {
  stage: IAvatarProps["stage"];
  actual: boolean;
  action: TModelAction;
  art?: boolean;
  tour?: boolean;
  debug?: IAvatarProps["catDebug"];
}

export type { IModelPreview as default };
