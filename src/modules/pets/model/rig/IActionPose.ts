/** 物种在动作原画局部坐标中定义的躯干、附肢、足端及脊柱运动。 */
interface IActionPose {
  body: number[];
  bones?: number[][];
  feet?: number[][];
  wave?: number[];
}

export type { IActionPose as default };
