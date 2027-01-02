/** 将整腿原画的四个连续色区绑定到同一套关节与掌底阴影。 */
import type IPart from "../../rig/types/IPart";
import type ILegPart from "./ILegPart";
import type skeleton from "./skeleton";
import skin from "./skin";
import solve from "./solve";

/**
 * 让躯干、腿和跃起的脚掌共享当前动作中的坐标，近侧爪可抬到脸前。
 * @param out 网格容器。
 * @param rig 躯干与头部所在的坐标系。
 * @param leg 分别标识前后与近远侧。
 * @returns {void} 无返回值。
 */
export default function limb(out: Record<string, IPart>, rig: ReturnType<typeof skeleton>, leg: string): void {
  const {
    p, flip, spec
  } = rig;

  const front = leg[0] === "F";

  const near = leg[1] === "R";

  const chain = solve(rig, leg);

  const {
    lift, end, ground, grip, tilt
  } = chain;

  const project = skin(chain, rig, front);

  const alpha = near ? 1 : 1 - p.sit * .12;

  // 靠近镜头的腿越过颊毛时，沿用同一套肩腕和爪子。收腿后回到胸毛后面。
  const reaching = near && grip > .26;

  const depth = reaching ? 2 : 0;

  /**
   * 将图集中的独立色区映射回整腿，边界行逐点共用原画的纵坐标。
   * @param from 色区起点。
   * @param to 色区终点。
   * @param rows 纵向网格数。
   * @returns 可单独换色的网格。
   */
  function zone(from: number, to: number, rows: number): IPart {
    return {
      columns: 3,
      rows,
      alpha,
      depth,
      point(u, v) {
        return project(u, from * (1 - v) + to * v);
      }
    };
  }

  const arm: ILegPart = {
    ...zone(0, .45, 9),
    joints() {
      const {
        axis, toe
      } = front ? spec.arm : spec.haunch;

      return [
        project(axis[0] / 100, .2),
        project(axis[5] / 100, .45),
        project(axis[10] / 100, .7),
        project(toe, .89)
      ];
    }
  };

  out[`${leg}Upper`] = arm;
  out[`${leg}Lower`] = zone(.45, .7, 5);
  out[`${leg}Sock`] = zone(.7, .8, 2);
  out[`${leg}Paw`] = zone(.8, 1, 1);
  out[`${leg}Ink`] = {
    ...arm,
    alpha: alpha * p.colored * p.strength
  };

  /**
   * 仅当掌心转向镜头时展示肉垫，抓耳时脚背朝向镜头。
   * @param u 掌垫贴图横坐标。
   * @param v 掌垫贴图纵坐标。
   * @returns 与末节骨骼共用掌心的位置。
   */
  function palm(u: number, v: number): [number, number] {
    const x = (u - .5) * spec.paw * -.69;

    const y = (v - .5) * spec.paw * -.53;

    return rig.world(end[0] + x * Math.cos(tilt) - y * Math.sin(tilt), end[1] + x * Math.sin(tilt) + y * Math.cos(tilt));
  }

  out[`${leg}Pad`] = {
    point: palm,
    depth,
    alpha: Math.max(flip, p.drag * .18)
  };
  out[`${leg}Shade`] = {
    alpha: Math.max(0, .83 - (lift + p.jump) * .052 - grip - flip - p.drag),
    point(u, v) {
      const x = end[0] + (u - .5) * spec.paw * 1.48;

      return [
        p.turn > .5 ? 256 - x : x,
        ground + 9 + (v - .5) * 11
      ];
    }
  };
}
