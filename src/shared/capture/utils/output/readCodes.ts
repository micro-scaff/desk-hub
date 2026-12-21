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
