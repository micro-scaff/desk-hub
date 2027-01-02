/** 注册独立模型，让图集装配和动画时钟按同一份静态定义分发。 */
import type ICoat from "@/shared/avatar/types/ICoat";

import type actor from "../animation/actor";
import type IAvatarProps from "../contracts/IAvatarProps";
import catalog from "../species/catalog";
import type palette from "./appearance/palette";
import * as cat from "./cat";
import type IPart from "./rig/IPart";
import type TSkeleton from "./TSkeleton";
import type TTemplateSkeleton from "./TTemplateSkeleton";

interface IModel {
  animator: typeof actor;
  inspect?: (input: IAvatarProps) => ((parts: Record<string, IPart>) => void) | undefined;
  parts: (parameters: Record<string, number>, stage: IAvatarProps["stage"]) => Record<string, IPart>;
  palette: (coat: ICoat, ids: string[], stage: IAvatarProps["stage"]) => ReturnType<typeof palette>;
}

const models: Record<Exclude<TSkeleton, TTemplateSkeleton>, IModel> = {
  cat
};

/**
 * 获取当前物种的独立模块，模板物种由原有绘制管线处理。
 * @param kind 持久化的宠物标识。
 * @returns 独立骨架、动作控制器和染色器，模板物种返回 undefined。
 */
export default function registry(kind: IAvatarProps["kind"]): IModel | undefined {
  const pet = catalog[kind];

  return "atlasStages" in pet ? models[pet.skeleton] : undefined;
}
