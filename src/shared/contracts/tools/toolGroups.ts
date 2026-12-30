/** 统一维护侧边栏、托盘与设置页的工具分类和顺序。 */
import type TToolId from "./TToolId";

const toolGroups: {
  label: string;
  ids: TToolId[];
}[] = [
  {
    "label": "截图与识别",
    "ids": [
      "screenshot",
      "scroll",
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
      "signature"
    ]
  },
  {
    "label": "文档处理",
    "ids": [
      "word-pdf",
      "word-images",
      "ppt-images",
      "pdf-images",
      "images-pdf",
      "pdf-merge",
      "pdf-split",
      "pdf-watermark",
      "pdf-text",
      "pdf-word",
      "pdf-excel"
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
