/** 为字幕编译自测和打包提供同一份已校验的离线模型。 */
import modelSource from "../../src/modules/screen-recorder/main/media/modelSource.ts";
import download from "./download.ts";

/**
 * 根据模型来源和固定的 SHA-256 摘要复用或下载多语言模型。
 * @returns 通过摘要校验的模型文件绝对路径。
 */
export default function prepareModel(): Promise<string> {
  return download(modelSource);
}
