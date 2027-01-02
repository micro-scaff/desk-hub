/** 仅在庭院预览期间有效的奶糖模型参数。 */
import type IAvatarProps from "../../../contracts/IAvatarProps";
import type TCatAction from "../TCatAction";

/** 桌面只同步年龄，动作、原画对照和调试参数留在庭院内。 */
interface ICatPreview {
  stage: IAvatarProps["stage"];
  actual: boolean;
  action: TCatAction;
  art?: boolean;
  tour?: boolean;
  debug?: IAvatarProps["catDebug"];
}

export type { ICatPreview as default };
