import type {
  TPdfMode
} from "../types";

const actions: Record<TPdfMode, string> = {
  "images-pdf": "生成 PDF",
  "pdf-merge": "合并并保存",
  "pdf-split": "拆分并保存",
  "pdf-watermark": "添加水印",
  "pdf-text": "提取文字",
  "pdf-word": "导出 Word",
  "pdf-excel": "导出 Excel"
};

export default actions;
