/** 将奶糖预览的可选调试回调交给网格装配器。 */
import type ICatInput from "./runtime/ICatInput";

/**
 * 仅在打开骨架检查时将本帧的关节投影交给预览层。
 * @param input 本次绘制的角色输入。
 * @returns 预览使用的调试回调，未打开检查时为空。
 */
export default function inspect(input: ICatInput): ICatInput["onCatFrame"] {
  return input.onCatFrame;
}
