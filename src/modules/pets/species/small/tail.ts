import type IPart from "../../pixi/rig/IPart";
import joint from "../../pixi/rig/joint";
import type TKind from "./TKind";

/**
 * 将绒球固定在兔子臀部，龙猫的长尾从根部向尾尖逐渐延迟，睡眠时贴地卷起。
 * @param kind 小宠物种。
 * @param result 本帧的图层表。
 * @param p 当前姿态。
 * @param root 小宠的根关节。
 * @returns {void} 无返回值。
 */
export default function tail(kind: TKind, result: Record<string, IPart>, p: Record<string, number>, root: IPart["point"]): void {
  const {
    ParamTail: wag, ParamRest: rest, ParamStretch: stretch, ParamRun: run
  } = p;

  const active = stretch + run;

  if (kind === "rabbit") {
    result.Tip_Cap = {
      point: joint(root, 63 - 25 * active, 191 - 37 * active + 10 * rest + 6 * wag + p.ParamBob, 9 * wag, .88 + .1 * p.ParamFluff)
    };
    result.TailLight = result.Tip_Cap;
  } else if (kind === "chinchilla") {
    const tail: IPart = {
      rows: 12,
      columns: 7,
      point(x, y) {
        const t = Math.max(0, (22 - y) / 118);

        const sway = t * 7 * wag + t * t * (11 * p.ParamTailTip + 6 * p.ParamTailLag);

        const lag = rest * 58 + 6 * wag + stretch * 16;

        return root(136 - 17 * active + x * (1 - .1 * active) + sway, 187 + p.ParamBob + y + t * lag - active * 22 + rest * 17);
      }
    };

    result.Base_Tail = tail;
    result.Tip_Cap = tail;
    result.TailLight = tail;
  }
}
