/** 仅用于奶糖原画预览的视图状态。 */
import type IAvatarProps from "../../contracts/IAvatarProps";

/** 临时查看的年龄和是否按桌面尺寸展示，不影响真实成长值和缩放设置。 */
interface ICatPreview {
  stage: IAvatarProps["stage"];
  actual: boolean;
}

export type { ICatPreview as default };
