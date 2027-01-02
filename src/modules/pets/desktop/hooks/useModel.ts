/** 为桌面上已挂载的宠物接入物种专属的试放与动作映射。 */
import {
  useLayoutEffect,
  useState
} from "react";

import bridge from "../../ipc/bridge";
import type IAvatarProps from "../../types/avatar/IAvatarProps";
import type {
  ICue
} from "../../interaction";
import cat from "../../model/cat/behavior/desktop";

type TStage = IAvatarProps["stage"];

interface IPreview {
  kind: IAvatarProps["kind"];
  stage: TStage;
}

interface IModel {
  stage: TStage;
  input?: Partial<IAvatarProps>;
}

/**
 * 将落地翻滚、点头伸手和探身观察映射到本物种的动作，保留手势和照顾的优先级。
 * @param kind 当前桌宠。
 * @param cue 排除提醒后的互动指令。
 * @returns 当前物种的动作输入，没有额外动作时为空。
 */
function modelInput(kind: IAvatarProps["kind"], cue: ICue): Partial<IAvatarProps> | undefined {
  if (kind === "cat") {
    return cat.input(cue);
  }

  if (cue.action) {
    return {
      action: cue.action,
      refreshKey: cue.action
    };
  }

  if (cue.effect === "nod" && cue.gesture === "reach") {
    return {
      action: "nuzzle",
      refreshKey: "nuzzle"
    };
  }

  if (cue.effect === "peek" && !cue.gesture) {
    return {
      action: "look",
      refreshKey: "look"
    };
  }

  return undefined;
}

/**
 * 桌宠按物种挂载，离开桌面时释放订阅。由外层带动整个画幅跳跃、旋转时收起投影。
 * @param kind 宠物标识。
 * @param age 当前存档结算出的年龄。
 * @param cue 未被提醒覆盖的互动指令。
 * @returns 实际展示的成长阶段及可选的额外动作参数。
 */
export default function useModel(kind: IAvatarProps["kind"], age: TStage, cue?: ICue): IModel {
  const [
    preview,
    setPreview
  ] = useState<IPreview>();

  useLayoutEffect(() => {

    /**
     * 将试放阶段与订阅物种一起保存，避免换宠后误用上一只的值。
     * @param stage 试放阶段，null 为恢复存档年龄。
     * @returns {void} 无返回值。
     */
    const update = (stage: TStage | null): void => {
      setPreview(stage === null ? undefined : {
        kind,
        stage
      });
    };

    return kind === "cat" ? cat.subscribe(update) : bridge.pets.avatars.onStagePreview(kind, update);
  }, [
    kind
  ]);

  return {
    stage: preview?.kind === kind ? preview.stage : age,
    input: cue ? {
      ...modelInput(kind, cue),
      airborne: cue.airborne || cue.effect === "roll" || cue.effect === "bounce"
    } : undefined
  };
}
