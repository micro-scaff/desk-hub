import {
  writeFile
} from "node:fs/promises";
import {
  join
} from "node:path";

import type {
  IDraft
} from "../../types";
import type createPainter from "./createPainter";

interface IEvent {
  time: number;
  index: number;
  active: boolean;
}

/**
 * 只在字幕变化时生成图片，按原片时间合成为可变帧率的透明叠层。
 * @param dir 本次导出工作目录。
 * @param draft 片源字幕和样式。
 * @param width 帧宽度。
 * @param height 帧高度。
 * @param paintCaptions 应用画布绘制函数。
 * @returns 叠层输入清单路径。
 */
export default async function subtitleTrack(dir: string, draft: IDraft, width: number, height: number, paintCaptions: ReturnType<typeof createPainter>): Promise<string> {
  if (width * height > 40_000_000 || !width || !height || draft.cues.length > 10_000) {
    throw new Error("画面尺寸或字幕数量超出限制。");
  }

  const events: IEvent[] = [];

  for (const [
    index,
    {
      start, end, text
    }
  ] of draft.cues.entries()) {
    if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end <= start || text.length > 2000) {
      throw new Error("请检查字幕时间及长度。");
    }

    events.push({
      time: start,
      index,
      active: true
    }, {
      time: end,
      index,
      active: false
    });
  }

  const manifest = join(dir, "captions.ffconcat");

  const entries = [
    "ffconcat version 1.0"
  ];

  const active = new Set<number>();

  let last = 0;

  let number = 0;

  const blank = "blank.png";

  await paintCaptions(join(dir, blank), "", draft.style, width, height);

  const sorted = events.toSorted((a, b) => {
    return a.time - b.time;
  });

  for (const event of sorted) {
    if (event.time > last) {
      const text = [
        ...active
      ].toSorted((a, b) => {
        return a - b;
      }).map(i => {
        return draft.cues[i].text;
      }).join("\n");

      const img = text ? `frame${number++}.png` : blank;

      if (text) {
        // eslint-disable-next-line no-await-in-loop -- 串行生成高分辨率图层，限制内存峰值。
        await paintCaptions(join(dir, img), text, draft.style, width, height);
      }

      entries.push(`file ${img}`, `duration ${(event.time - last).toFixed(6)}`);
      last = event.time;
    }

    if (event.active) {
      active.add(event.index);
    } else {
      active.delete(event.index);
    }
  }

  entries.push(`file ${blank}`);
  await writeFile(manifest, `${entries.join("\n")}\n`);

  return manifest;
}
