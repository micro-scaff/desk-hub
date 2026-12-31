import {
  lstatSync
} from "node:fs";
import {
  dirname,
  isAbsolute
} from "node:path";

/**
 * 在提交请求和执行清理前拒绝相对路径、磁盘根目录和重定向的应用目录。
 * @param root 主进程提供的应用数据目录。
 * @returns {void} 目录不可用时抛出错误。
 */
export default function validateRoot(root: string): void {
  if (!isAbsolute(root) || dirname(root) === root || !lstatSync(root).isDirectory()) {
    throw new Error("应用数据目录不可用。");
  }
}
