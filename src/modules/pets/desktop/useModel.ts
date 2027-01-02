/** 为桌面上已挂载的宠物接入物种专属的试放与动作映射。 */
import {
  useLayoutEffect,
  useState
} from "react";

import type IAvatarProps from "../contracts/IAvatarProps";
import type {
  ICue
} from "../interaction";
import cat from "../model/cat/behavior/desktop";

type TStage = IAvatarProps["stage"];

interface IModel {
  subscribe: (update: (stage: TStage | null) => void) => () => void;
  input: (cue: ICue) => Partial<IAvatarProps>;
}

const models: Partial<Record<IAvatarProps["kind"], IModel>> = {
  cat
};

/**
 * 桌宠按物种挂载，离开桌面时释放订阅。临时年龄只参与渲染与尺寸计算。
 * @param kind 宠物标识。
 * @param age 当前存档结算出的年龄。
 * @param cue 未被提醒覆盖的互动指令。
 * @returns 实际展示的成长阶段及可选的额外动作参数。
 */
export default function useModel(kind: IAvatarProps["kind"], age: TStage, cue?: ICue): {stage: TStage;
input?: Partial<IAvatarProps>;} {
  const model = models[kind];

  const [
    preview,
    setPreview
  ] = useState<TStage | null>(null);

  useLayoutEffect(() => {
    return model?.subscribe(setPreview);
  }, [
    model
  ]);

  return {
    stage: preview ?? age,
    input: cue ? model?.input(cue) : undefined
  };
}
