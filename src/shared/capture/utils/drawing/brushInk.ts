import type {
  TDrawingTool,
  TAnnotation
} from "./index";
import type IInk from "./IInk";
import type IPreferences from "../palette/IPreferences";

/**
 * 根据当前工具的画笔偏好生成样式，序号标注从最近一枚编号继续计数。
 * @param tool 当前选中的绘图工具。
 * @param prefs 包含各工具颜色和笔宽的标注偏好。
 * @param marks 按提交顺序排列的已有标注。
 * @param sequence 可选的重新编号设置，指定接续的标注和起始编号。
 * @param sequence.after 重新编号前最后一枚序号标注的标识，首次编号时省略。
 * @param sequence.start 新一组序号使用的起始数字。
 * @returns 分离了颜色与透明度的笔触样式，含对应工具的默认值。
 */
export default function brushInk(tool: TDrawingTool, prefs: IPreferences, marks: TAnnotation[], sequence?: { after?: string;
start: number; }): IInk {
  const brush = typeof tool === "string" ? prefs.brushes[tool] : undefined;

  const color = brush?.color ?? (tool === "marker" ? "#ffdb3666" : "#ee3939ff");

  let counter = 1;

  if (tool === "badge") {
    const previous = marks.findLast(mark => {
      return mark.tool === "badge";
    });

    if (previous?.tool === "badge") {
      counter = (previous.counter ?? 1) + 1;
    }

    if (sequence && previous?.id === sequence.after) {
      counter = sequence.start;
    }
  }

  return {
    color: color.slice(0, 7),
    opacity: Number.parseInt(color.slice(7), 16) / 255,
    lineWidth: brush?.width ?? (tool === "marker" || tool === "eraser" ? 18 : 2.5),
    counter: tool === "badge" ? counter : undefined,

    // 文字标注默认透明底 + 描边，让文字在深浅背景上都不被底色遮挡且清晰可读。
    ...(tool === "text" && {
      outline: "#ffffff",
      outlineWidth: 2
    })
  };
}
