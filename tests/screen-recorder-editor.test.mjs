import assert from "node:assert/strict";
import test from "node:test";

import findPlaybackRange from "@/modules/screen-recorder/utils/editor/findPlaybackRange";
import formatTime from "@/modules/screen-recorder/utils/editor/formatTime";
import parseCues from "@/modules/screen-recorder/utils/subtitles/parseCues";
import writeCues from "@/modules/screen-recorder/utils/subtitles/writeCues";
import shiftCues from "@/modules/screen-recorder/utils/subtitles/shiftCues";
import splitCue from "@/modules/screen-recorder/utils/subtitles/splitCue";
import trimRanges from "@/modules/screen-recorder/utils/editor/trimRanges";

const ranges = [
  {
    start: 1,
    end: 4
  },
  {
    start: 6,
    end: 10
  }
];

test("播放定位跳过已剪区间，片段结束点归入下一段", () => {
  assert.equal(findPlaybackRange(ranges, 0), ranges[0]);
  assert.equal(findPlaybackRange(ranges, 2), ranges[0]);
  assert.equal(findPlaybackRange(ranges, 4), ranges[1]);
  assert.equal(findPlaybackRange(ranges, 5), ranges[1]);
  assert.equal(findPlaybackRange(ranges, 10), undefined);
  assert.equal(findPlaybackRange([], 0), undefined);
});

test("时间码进位、长录制、负数截断", () => {
  assert.equal(formatTime(59.9997), "00:01:00.000");
  assert.equal(formatTime(360_010.01), "100:00:10.010");
  assert.equal(formatTime(-1, 0), "00:00:00");
});

test("SRT 识别 BOM、中文多行和错序，丢弃越界、反向及无效时间码", () => {
  const result = parseCues("\u{FEFF}1\r\n00:00:08,422 --> 00:00:10,120\r\n你好\r\n世界\r\n\r\n2\r\n00:00:00,001 --> 00:00:03,000\r\n开场\n\n00:00:15,000 --> 00:00:23,100\n超时\n\n00:00:03,000 --> 00:00:02,000\n反向\n\n? --> 00:05.000\n错", 9);

  assert.deepEqual(result, [
    {
      start: 0.001,
      end: 3,
      text: "开场"
    },
    {
      start: 8.422,
      end: 9,
      text: "你好\n世界"
    }
  ]);
});

test("WebVTT 支持可选小时、位置提示、样式和 XML 实体", () => {
  const result = parseCues("WEBVTT\n\nNOTE 提示\n\n标识符\n01:00.250 --> 01:02.000 align:start\n<b>甲</b> &amp; &lt;乙&gt;\n\n", 80);

  assert.deepEqual(result, [
    {
      start: 60.25,
      end: 62,
      text: "甲 & <乙>"
    }
  ]);
});

test("手动裁剪和静音检测可叠加，处理乱序、重叠、跨段、全部删除和空段", () => {
  assert.deepEqual(trimRanges(ranges, [
    {
      start: 7,
      end: 8
    },
    {
      start: 2,
      end: 7.5
    },
    {
      start: 8.1,
      end: 8.1
    }
  ]), [
    {
      start: 1,
      end: 2
    },
    {
      start: 8,
      end: 10
    }
  ]);
  assert.deepEqual(trimRanges(ranges, [
    {
      start: 0,
      end: 30
    }
  ]), []);
  assert.deepEqual(trimRanges(ranges, []), ranges);
});

test("字幕跨剪切点时合并原句，被剪掉的文字不写入字幕或文本", () => {
  const draft = {
    ranges,
    cues: [
      {
        start: 0,
        end: 2,
        text: "开头"
      },
      {
        start: 3,
        end: 8,
        text: "合并"
      },
      {
        start: 4,
        end: 5,
        text: "删掉"
      },
      {
        start: 9,
        end: 12,
        text: "结尾"
      }
    ]
  };

  const expected = [
    {
      start: 0,
      end: 1,
      text: "开头"
    },
    {
      start: 2,
      end: 5,
      text: "合并"
    },
    {
      start: 6,
      end: 7,
      text: "结尾"
    }
  ];

  assert.deepEqual(parseCues(writeCues(draft, "srt"), 7), expected);
  assert.deepEqual(parseCues(writeCues(draft, "vtt"), 7), expected);
  assert.equal(writeCues(draft, "txt"), "开头\n合并\n结尾\n");
  assert.equal(writeCues({
    ...draft,
    ranges: []
  }, "vtt"), "");
  assert.equal(draft.cues[1].end, 8);
});

test("字幕拆分优先用播放头，片外回退居中，保留完整 Unicode 字符", () => {
  const cue = {
    start: 1,
    end: 9,
    text: "𠮷野家好"
  };

  assert.deepEqual(splitCue(cue, 3), [
    {
      start: 1,
      end: 3,
      text: "𠮷"
    },
    {
      start: 3,
      end: 9,
      text: "野家好"
    }
  ]);
  assert.equal(splitCue(cue, 0)[1].start, 5);
});

test("字幕批量偏移允许起止边界裁切，完整移出时保留原稿", () => {
  const cues = [
    {
      start: 0,
      end: 2,
      text: "开头"
    },
    {
      start: 3,
      end: 4,
      text: "结尾"
    }
  ];

  assert.deepEqual(shiftCues(cues, -0.5, 4), [
    {
      start: 0,
      end: 1.5,
      text: "开头"
    },
    {
      start: 2.5,
      end: 3.5,
      text: "结尾"
    }
  ]);
  assert.deepEqual(shiftCues(cues, 0.5, 4), [
    {
      start: 0.5,
      end: 2.5,
      text: "开头"
    },
    {
      start: 3.5,
      end: 4,
      text: "结尾"
    }
  ]);
  assert.equal(shiftCues(cues, 1, 4), undefined);
  assert.equal(shiftCues(cues, -2, 4), undefined);
  assert.equal(cues[0].start, 0);
});
