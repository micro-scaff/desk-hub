import t from "./index";

/** 根据原有稳定分类名称返回当前语言的展示名称。 */
export default function groupLabel(label: string): string {
  const keys: Record<string, string> = {
    "截图与识别": "captureRecognition",
    "图片处理": "imageProcessing",
    "文档处理": "documentProcessing",
    "文字与文件": "textFiles",
    "日常办公": "productivity",
    "桌面美化": "desktopCustomization",
    "全部工具": "allTools",
    "已收藏": "favorites"
  };

  const key = keys[label];

  return key ? t(`common:${key}`) : label;
}
