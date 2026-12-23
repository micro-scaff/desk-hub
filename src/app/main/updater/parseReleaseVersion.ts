const releaseTitle = /^(?:DeskHub +)?v?((?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2})$/;

/**
 * 从正式发布标题中读取三段版本号，兼容带应用名称或 v 前缀的标题。
 * @param title 发布标题
 * @returns 不含前缀的正式版本号
 * @throws 标题不是有效的正式版本时抛出错误
 */
export default function parseReleaseVersion(title: unknown): string {
  const version = typeof title === "string" ? releaseTitle.exec(title.trim())?.[1] : undefined;

  if (!version) {
    throw new Error("无法读取正式发布版本。");
  }

  return version;
}
