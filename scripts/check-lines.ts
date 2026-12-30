import {
  globSync,
  readFileSync
} from "node:fs";

const limit = 200;

for (const file of globSync("src/**/*.{ts,tsx,js,jsx,mjs,css,html}")) {
  const source = readFileSync(file, "utf8");

  const lines = source ? source.split(/\r?\n/).length - Number(source.endsWith("\n")) : 0;

  if (lines > limit) {
    console.error(`${file} 共 ${lines} 行，超过 ${limit} 行，请按职责拆分。`);
    process.exitCode = 1;
  }
}
