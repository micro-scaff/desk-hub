import {
  Unzip
} from "fflate";

import {
  closeSync,
  createReadStream,
  openSync,
  writeFileSync
} from "node:fs";

/**
 * 从 WAPT 的 ZIP 数据流中只复制根目录下指定的原始 MSI，忽略部署脚本和其他文件。
 * @param archive 下载的 WAPT 包路径。
 * @param name 预期的 MSI 文件名。
 * @param target 待校验的临时文件路径。
 * @returns 完成提取后结束，条目缺失、重复或格式不符时抛出错误。
 */
export default async function extractWapt(archive: string, name: string, target: string): Promise<void> {
  const output = openSync(target, "wx");

  let found = false;

  // 固定版本的 WAPT 直接存储 MSI，不启用其他压缩算法。
  const zip = new Unzip(file => {
    if (file.name !== name) {
      return;
    }

    if (found || file.compression !== 0) {
      throw new Error(`WAPT 安装文件条目异常：${name}`);
    }

    found = true;

    file.ondata = (error, data) => {
      if (error) {
        throw error;
      }

      writeFileSync(output, data);
    };

    file.start();
  });

  try {
    const input: AsyncIterable<Buffer> = createReadStream(archive);

    for await (const chunk of input) {
      zip.push(chunk);
    }

    zip.push(new Uint8Array(), true);

    if (!found) {
      throw new Error(`WAPT 缺少安装文件：${name}`);
    }
  } finally {
    closeSync(output);
  }
}
