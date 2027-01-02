/** 检查应用源码的文件长度，包含独立制图使用的 TypeScript ES 模块。 */
import {
  globSync,
  readFileSync
} from "node:fs";

const limit = 200;

for (const file of globSync("src/**/*.{ts,tsx,mts,js,jsx,mjs,css,html}")) {
  const source = readFileSync(file, "utf8");

  const lines = source ? source.split(/\r?\n/).length - Number(source.endsWith("\n")) : 0;

  if (lines > limit) {
    console.error(`${file} 共 ${lines} 行，超过 ${limit} 行，请按职责拆分。`);
    process.exitCode = 1;
  }
}
