/** 新动作原画的独立投影范围。floor 记录各列末端轮廓，零为空列。 */
interface IActionSurface {
  action: "Walk" | "Run" | "Roll" | "Sleep";
  box: number[];
  floor: number[];
}

export type { IActionSurface as default };
