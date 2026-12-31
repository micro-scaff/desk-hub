import type IDraft from "./IDraft";

/**
 * 导出选项，原片直接复制，其他格式应用编辑草稿。
 */
interface IExport {
  format: "original" | "mp4" | "webm" | "gif" | "mp3" | "wav";
  burn: boolean;
  draft: IDraft;
}

export default IExport;
