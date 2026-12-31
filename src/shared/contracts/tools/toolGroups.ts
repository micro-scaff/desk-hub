import type TToolId from "./TToolId";

/**
 * 统一维护侧边栏、托盘与设置页的工具分类和顺序。
 */
const toolGroups: {
  label: string;
  ids: TToolId[];
}[] = [
  {
    "label": "截图与识别",
    "ids": [
      "screenshot",
      "scroll",
      "screen-recorder",
      "ocr"
    ]
  },
  {
    "label": "图片处理",
    "ids": [
      "id-photo",
      "id-layout",
      "batch-watermark",
      "stitch",
      "scan",
      "signature",
      "images-pdf"
    ]
  },
  {
    "label": "文档处理",
    "ids": [
      "word",
      "ppt",
      "pdf"
    ]
  },
  {
    "label": "文字与文件",
    "ids": [
      "rename",
      "text-clean",
      "text-extract",
      "text-mask",
      "id-check"
    ]
  },
  {
    "label": "日常办公",
    "ids": [
      "calendar",
      "notes",
      "tasks"
    ]
  },
  {
    "label": "桌面美化",
    "ids": [
      "pets"
    ]
  }
];

export default toolGroups;
