/**
 * 按源文件类型排列文档功能，首项为首次打开时的默认功能。
 */
const documentActions = {
  word: [
    "pdf",
    "images"
  ],
  ppt: [
    "images",
    "pdf"
  ],
  pdf: [
    "images",
    "word",
    "excel",
    "text",
    "merge",
    "split",
    "watermark"
  ]
} as const;

export default documentActions;
