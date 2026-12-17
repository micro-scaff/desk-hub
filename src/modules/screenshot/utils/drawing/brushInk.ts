import type {
  TDrawingTool,
  TAnnotation
} from "./index";
import type IInk from "./IInk";
import type IPreferences from "../palette/IPreferences";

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
