/** 独立制图命令，按物种隔离进程，避免不同模型的原画同时占用内存。 */
import {
  execFileSync
} from "node:child_process";

import "./register.mts";

// 注册本地 TypeScript 解析后再读取图鉴。
const {
  default: prepare
} = await import("./prepare");

/**
 * 使用与调度进程相同的解析规则执行物种制图入口。
 * @param entry 当前物种的制图文件路径。
 * @returns {void} 无返回值。
 */
function run(entry: string): void {
  execFileSync(process.execPath, [
    "--import",
    new URL("register.mts", import.meta.url).href,
    entry
  ], {
    stdio: "inherit"
  });
}

prepare(process.argv.slice(2), run);
