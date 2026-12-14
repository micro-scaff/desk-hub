import type TToolId from "./TToolId";

// 侧边栏、托盘和设置共用分类，避免更新工具后各处入口不一致。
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
    "label": "PDF 文档",
    "ids": [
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
  }
];

export default toolGroups;
