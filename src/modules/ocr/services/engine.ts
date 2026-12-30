import sharp from "sharp";

import {
  readFile
} from "node:fs/promises";
import {
  join
} from "node:path";

import {
  inferImage
} from "@/shared/inference";

import {
  cropText,
  lineGroups,
  textRegions
} from "./regions";
import type {
  IRawImage
} from "./regions";

// 按 CTC 贪心解码，合并连续重复字符，遇到空白标记后允许同一字符再次出现。
function decode(probabilities: Float32Array, alphabet: string[]): string {
  let previous = 0;

  let score = 0;

  const symbols: string[] = [];

  for (let start = 0; start < probabilities.length; start += alphabet.length) {
    let best = 0;

    for (let next = 1; next < alphabet.length; next++) {
      if (probabilities[start + next] > probabilities[start + best]) {
        best = next;
      }
    }

    if (best !== 0 && best !== previous) {
      symbols.push(alphabet[best]);
      score += probabilities[start + best];
    }

    previous = best;
  }

  return score >= 0.5 * symbols.length ? symbols.join("").trim() : "";
}

async function prepareImage(bytes: Uint8Array): Promise<IRawImage> {
  const source = sharp(bytes);

  const {
    width, height
  } = await source.metadata();

  const longEdge = Math.max(width, height);

  // 小图最多放大两倍，大图长边限制为 1600 像素，再将宽高对齐到 32 的倍数。
  const scale = Math.min(2, Math.max(1, 960 / longEdge), 1600 / longEdge);

  const size = (dimension: number): number => {
    return Math.max(1, Math.round(dimension * scale / 32)) * 32;
  };

  return source.
      resize(size(width), size(height), {
        fit: "fill"
      }).
      flatten({
        background: "white"
      }).
      toColourspace("srgb").
      raw().
      toBuffer({
        resolveWithObject: true
      });
}

/**
 * 在推理子进程中检测文字区域并逐框识别，整页识别失败时再尝试反向阅读。
 * @param bytes 待识别图片的编码数据。
 * @param modelDir 存放检测模型、识别模型和字典的目录。
 * @returns 按原图分行拼接的文字，未识别到文字时为空字符串。
 */
export async function processImage(bytes: Uint8Array, modelDir: string): Promise<string> {
  const image = await prepareImage(bytes);

  const scores = await inferImage(join(modelDir, "ch_PP-OCRv4_det_infer.onnx"), image, {
    order: "bgr",
    mean: [
      0.485,
      0.456,
      0.406
    ],
    std: [
      0.229,
      0.224,
      0.225
    ]
  });

  const regions = textRegions(scores, image.info.width, image.info.height);

  if (regions.length === 0) {
    return "";
  }

  const keys = await readFile(join(modelDir, "ppocr_keys_v1.txt"), "utf8");

  // 模型把第 0 类留给 CTC 空白标记，最后一类才是实际的空格字符。
  const alphabet = [
    "",
    ...keys.trimEnd().split(/\r?\n/),
    " "
  ];

  const recognizer = join(modelDir, "ch_PP-OCRv4_rec_infer.onnx");

  const rows = lineGroups(regions);

  async function recognize(reversed: boolean): Promise<string> {
    const lines: string[] = [];

    const orderedRows = reversed ? rows.toReversed() : rows;

    for (const row of orderedRows) {
      const words: string[] = [];

      const boxes = reversed ? row.toReversed() : row;

      for (const box of boxes) {

        // eslint-disable-next-line no-await-in-loop -- 逐框裁剪，避免同时保留整页文字行及其推理张量。
        const line = await cropText(image, box, reversed);

        // eslint-disable-next-line no-await-in-loop -- 按阅读顺序串行调用共享识别模型。
        const text = decode(await inferImage(recognizer, line, {
          order: "bgr"
        }), alphabet);

        if (text) {
          words.push(text);
        }
      }

      if (words.length > 0) {
        lines.push(words.join(" "));
      }
    }

    return lines.join("\n");
  }

  // 已经检测到文字框但整页都没有可用结果时，再尝试相反方向。
  // 倒置的图片还需同时反转行序和行内顺序，正常图片无需重复推理。
  const text = await recognize(false);

  return text || recognize(true);
}
