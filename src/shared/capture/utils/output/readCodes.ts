import {
  prepareZXingModule,
  readBarcodes
} from "zxing-wasm/reader";
import wasm from "zxing-wasm/reader/zxing_reader.wasm?url&inline";

import type ICodeResult from "./ICodeResult";
import decodeUrl from "./decodeUrl";

// 本机打包的 WASM，禁用默认 CDN 地址。按需加载，普通截图不启动解码器。
const wasmBinary = wasm.startsWith("data:") ? decodeUrl(wasm) : undefined;

prepareZXingModule({
  overrides: {
    wasmBinary: wasmBinary?.buffer,
    locateFile: () => {
      return wasm;
    }
  }
});

/**
 * 用本地条码解码器读取截图，过滤无效结果及空文本。
 * @param bytes 待识别的图片文件字节。
 * @returns 包含格式与文本的有效识别结果列表。
 */
export default async function readCodes(bytes: Uint8Array): Promise<ICodeResult[]> {
  const matches = await readBarcodes(bytes, {
    tryHarder: true,
    maxNumberOfSymbols: 32
  });

  return matches.
      filter(match => {
        return match.isValid && match.text;
      }).
      map(({
        format, text
      }) => {
        return {
          format,
          text
        };
      });
}
