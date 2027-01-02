/** 为单个物种绑定物种自己的关节、动作时钟、年龄和染色配置。 */
import type ICoat from "../../renderer/avatar/types/ICoat";
import clock from "../../animation/clock";
import type IAvatarProps from "../../types/avatar/IAvatarProps";
import palette from "../appearance/palette";
import type IPart from "./types/IPart";
import type IModel from "./types/IModel";
import neutral from "./joints/neutral";

type TFrame = Record<string, number>;

interface ISpec {
  kind: IAvatarProps["kind"];
  sample: Parameters<typeof clock>[0];
  roll: NonNullable<IModel["roll"]>;
  action?: IModel["action"];
  illustrate: NonNullable<IModel["illustrate"]>;
  project: (p: TFrame) => Record<string, IPart>;
  rates: readonly [number, number, number];
  transition?: Parameters<typeof clock>[2];
}

/**
 * 仅复用通用网格、时钟及染色接口，关节布局和动作由物种提供。
 * @param spec 当前物种的实现。
 * @returns 不包含离线制图依赖的绘制入口。
 */
export default function bind(spec: ISpec): IModel {
  return {
    roll: spec.roll,
    action: spec.action,
    illustrate: spec.illustrate,

    /**
     * 每个窗口或每一次预览使用独立的时钟。
     * @returns 仅属于当前绘制会话的控制器。
     */
    animator() {
      return clock(spec.sample, spec.rates, spec.transition);
    },

    /**
     * 把未指定的关节补回中性值，保留图集的年龄比例。
     * @param input 动作与外观输入。
     * @param stage 当前体型。
     * @returns 当前帧的网格映射。
     */
    parts(input: TFrame, stage: IAvatarProps["stage"]) {
      return spec.project({
        ...neutral,
        ParamGrow: stage / 2,
        ParamTongue: 0,
        ParamMouthOpenY: 0,
        ...input
      });
    },

    /**
     * 以本物种的默认颜色为基准染色。
     * @param coat 当前外观。
     * @param ids 实际网格的图层顺序。
     * @returns 各层乘色和局部花纹参数。
     */
    palette(coat: ICoat, ids: string[], _stage, surfaces) {
      return palette(spec.kind, coat, ids, surfaces);
    }
  };
}
