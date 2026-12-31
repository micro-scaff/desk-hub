import groupLabel from "@/i18/groupLabel";
import resources from "@/i18/resources";

import toolGroups from "./toolGroups";
import toolNames from "./toolNames";
import type TToolId from "./TToolId";

// 名称之外，兼容常用说法和按用途搜索的关键词。
const aliases: Partial<Record<TToolId, string[]>> = {
  screenshot: [
    "截屏",
    "屏幕捕捉",
    "截图标注",
    "白板",
    "贴图",
    "截图历史"
  ],
  scroll: [
    "长截图",
    "长图",
    "滚动截屏"
  ],
  "screen-recorder": [
    "录屏",
    "录音",
    "字幕",
    "录像",
    "recording"
  ],
  ocr: [
    "文字识别",
    "识别文字",
    "图片识别",
    "提取图片文字"
  ],
  stitch: [
    "拼图",
    "拼接图片"
  ],
  "id-photo": [
    "证件照换底",
    "换背景"
  ],
  "text-clean": [
    "去重",
    "去空行",
    "清理文本"
  ],
  calendar: [
    "日程",
    "农历"
  ],
  tasks: [
    "任务",
    "todo"
  ],
  notes: [
    "便笺",
    "备忘录"
  ]
};

function normalize(value: string): string {
  return value.replaceAll(/\s/g, "").toLowerCase().replace("powerpoint", "ppt");
}

/**
 * 搜索与设置保持分类顺序一致，侧栏只返回已启用的工具。
 * @param query 中英文工具名称或搜索词。
 * @param visible 可见工具编号，省略时搜索全部。
 * @returns 包含匹配工具的分类列表。
 */
export default function filterTools(query: string, visible?: TToolId[]): typeof toolGroups {
  const filter = normalize(query).replace("代办", "待办");

  return toolGroups.map(({
    label, ids
  }) => {
    return {
      label,
      ids: ids.filter(id => {
        if (visible && !visible.includes(id)) {
          return false;
        }

        // 单独搜索 PDF 时定位文档工具，图片转 PDF 可通过完整名称查找。
        if (filter === "pdf") {
          return id === "pdf";
        }

        const terms = [
          normalize(label + toolNames[id]),
          normalize(groupLabel(label) + resources.en.tools[id]),
          id,
          id.replaceAll("-", ""),
          ...(aliases[id] ?? [])
        ];

        return terms.some(term => {
          return term.includes(filter);
        });
      })
    };
  }).filter(group => {
    return group.ids.length > 0;
  });
}
