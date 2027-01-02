/** 以尾根为轴依次落向身体外侧、贴地再卷向前掌，保持尾根和尾尖的先后关系。 */
import ease from "../../../utils/math/ease";
import type skeleton from "./skeleton";

interface ITailPath {
  nodes: number[][];
  depth: number;
  tuck: number;
  sweep: number;
}

/**
 * 记录尾椎在身体坐标系中的投影。
 * @param x 水平坐标。
 * @param y 竖直坐标。
 * @returns 供样条插值使用的尾椎坐标。
 */
function node(x: number, y: number): number[] {
  return [
    x,
    y
  ];
}

/**
 * 将抬尾的背面轮廓、身侧的落尾和坐姿环尾连成一条运动路径。
 * @param rig 当前骨架，含骨盆、尾长和落座进度。
 * @returns 六节尾骨坐标、前后景和尾根收窄程度。
 */
export default function tailPath(rig: ReturnType<typeof skeleton>): ITailPath {
  const {
    hip, stage, p
  } = rig;

  const root = hip[0] - 23;

  const height = hip[1] - 12;

  const reach = rig.spec.tailLength;

  const arc = Math.min(1, (height - 30 - p.jump - p.drag * 14) / 106) * reach;

  const bend = p.tail * 14 - p.balance * 9;

  const run = Math.min(1, p.walk * .32 + p.sprint * .64 + p.low * .57);

  const up = stage === 0 ? [
    node(root + 8, height + 4),
    node(root - 3, height),
    node(root - 9, height - 10),
    node(root - 13 + bend * .24, height - 23),
    node(root - 19 + bend * .41, height - 35),
    node(root - 30 + bend * .49, height - 41),
    node(root - 43 + bend * .47, height - 40 + 10 * p.tip)
  ] : [
    node(root + 10, height + 5),
    node(root - 11, height - 9),
    node(root - 14 + bend * .33, height - 34 * arc),
    node(root + 9 + bend * .7, height - 64 * arc),
    node(root + 12 + bend, height - 92 * arc),
    node(root - 5 + bend, height - 106 * arc),
    node(root - 29 + bend * .57 + 6 * p.tip, height - 97 * arc + 6 * p.tip)
  ];

  // 幼猫平常蜷腿也能竖尾，真正伏下时才放低。坐姿与卧姿混合时尾巴始终在地面附近。
  const rest = stage === 0 ? Math.max(0, (p.lie - .62 * (1 - p.sit)) / .38) : p.lie;

  const lowered = Math.min(1, p.sit / .62 + rest);

  if (!lowered && !run) {
    return {
      nodes: up,
      depth: 0,
      tuck: 0,
      sweep: 0
    };
  }

  const wrap = ease((p.sit - .62) / .38);

  const outer = stage === 0 ? 19 : (stage === 1 ? 23 : 26);

  const ground = 220 + 7 * (1 - reach);

  const wave = Math.max(0, .38 * bend + p.tip * 14);

  const side = [
    node(root + 9, height + 2),
    node((root + outer) * .5, height + 5),
    node(outer + 2, height + 15),
    node(outer, height + 29),
    node(outer + 3, ground - 13),
    node(outer + 11, ground - 4),
    node(outer + 25 + p.tip * 4, ground - wave * .36)
  ];

  const down = [
    node(root + 7, height + 6),
    node(root + 1, height + 22),
    node(root - 9, 202),
    node(root - 7, 217),
    node(root + 11, 223 - wave * .11),
    node(root + 35 * reach - .19 * bend, 224 - wave * .35),
    node(root + 73 * reach - .52 * bend, 221 - wave)
  ];

  const sweep = Math.sin(Math.PI * lowered) ** 1.6;

  const end = up[6][1] + (side[6][1] - up[6][1]) * lowered;

  const nodes = up.map(([
    x,
    y
  ], i) => {
    const distance = i / 6;

    const behind = root - 34 * distance + 5 * p.tip;

    const heightAt = height - 24 * reach * distance + p.tip * 7 * distance;

    // 穿过水平线时向身后伸展开，防止相邻尾骨互相折返造成尾尖切断。
    const across = root + 8 - (root + 8 - outer + 6) * distance ** 1.34;

    const arcY = height + (end - height) * distance - 9 * Math.sin(distance * Math.PI);

    const lateral = side[i][0] + (down[i][0] - side[i][0]) * wrap;

    const vertical = side[i][1] + (down[i][1] - side[i][1]) * wrap;

    const width = lateral + (x + (behind - x) * distance * run - lateral) * (1 - lowered);

    const level = vertical + (y + (heightAt - y) * distance * run * .69 - vertical) * (1 - lowered);

    return [
      width + (across - width) * sweep,
      level + (arcY - level) * sweep
    ];
  });

  return {
    nodes,
    sweep,
    tuck: lowered * (1 - wrap),
    depth: p.sit > .62 ? 1 : 0
  };
}
