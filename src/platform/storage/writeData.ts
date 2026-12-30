import pathFor from "./pathFor";
import type TDataKey from "./TDataKey";
import writeJson from "./writeJson";

/**
 * 主进程串行写入小型存档。每次只操作自己排他创建的临时文件。
 * @param key 工具或应用存档标识。
 * @param value 可序列化为 JSON 的存档。
 * @returns {void} 无返回值。
 */
export default function writeData(key: TDataKey, value: unknown): void {
  writeJson.sync(pathFor(key), value, 2);
}
