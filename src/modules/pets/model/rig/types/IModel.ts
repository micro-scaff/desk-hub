/** 规定模型交付给时钟、网格装配和换色宿主的接口。 */
import type ICoat from "../../../renderer/avatar/types/ICoat";
import type IRoll from "./IRoll";
import type clock from "../../../animation/clock";
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import type palette from "../../appearance/palette";
import type IActionSurface from "./IActionSurface";
import type IActionPose from "./IActionPose";
import type IPart from "./IPart";

/** 每只桌宠独享动作状态，按指定年龄投影图层并生成局部染色参数。 */
interface IModel {
  roll?: IRoll;
  action?: (p: Record<string, number>, stage: number, surface: IActionSurface) => IActionPose;
  illustrate?: (p: Record<string, number>, stage: number, scale: number) => Record<string, number[]>;
  animator: () => ReturnType<typeof clock>;
  inspect?: (input: IAvatarProps) => ((parts: Record<string, IPart>) => void) | undefined;
  parts: (parameters: Record<string, number>, stage: IAvatarProps["stage"]) => Record<string, IPart>;
  palette: (coat: ICoat, ids: string[], stage: IAvatarProps["stage"], surfaces?: Parameters<typeof palette>[3]) => ReturnType<typeof palette>;
}

export type { IModel as default };
