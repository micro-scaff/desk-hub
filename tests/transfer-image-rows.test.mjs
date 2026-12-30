/**
 * 验证图片与业务记录逐行对应，多图续行不重复生成数据。
 */
import sharp from "sharp";
import {
  unzipSync
} from "fflate";

import assert from "node:assert/strict";
import test from "node:test";

import {
  encodeExcel,
  decodeExcel
} from "@/app/main/transfer/excel";
import {
  defaultSettings
} from "@/settings/schema";

import editWorkbook from "./helpers/editWorkbook.mjs";

const a = "images/20261228120000.png";

const b = "images/20261228120001.png";

const png = new Uint8Array(await sharp({
  create: {
    width: 400,
    height: 300,
    channels: 4,
    background: "red"
  }
}).png().toBuffer());

const images = [
  a,
  b
].map(path => {
  return {
    path,
    data: png,
    keys: [
      "tasks",
      "notes"
    ]
  };
});

function snapshot() {
  const task = (id, description) => {
    return {
      id,
      title: `标题${id}`,
      due: "",
      done: false,
      description
    };
  };

  return {
    settings: defaultSettings(true),
    calendar: [],
    notes: [],
    pets: null,
    tasks: [
      task("0", "没有图片"),
      task("1", `![A](${a})\n![B](${b})`),
      task("2", `![共享](${a})`),
      task("3", "末条无图")
    ]
  };
}

test("图片列有表头且缩略图位于所属数据行，多图续行重复编号和标题", async () => {
  const data = snapshot();

  const encoded = await encodeExcel(data, images);

  await editWorkbook(encoded, book => {
    const sheet = book.getWorksheet("待办");

    assert.equal(sheet.getCell("H2").value, "图片资源");
    assert.equal(sheet.getCell("I2").value, "图片");
    assert.equal(sheet.getCell("H3").value, null);
    assert.equal(sheet.getCell("H4").value, a);
    assert.equal(sheet.getCell("H5").value, b);
    assert.equal(sheet.getCell("B5").value, "图片 2/2");
    assert.equal(sheet.getCell("C5").value, "1");
    assert.equal(sheet.getCell("D5").value, "标题1");
    assert.equal(sheet.getCell("E5").value, null);
    assert.equal(sheet.getCell("H6").value, a);
    assert.equal(sheet.getCell("C7").value, "3");
    assert.deepEqual(sheet.getImages().map(image => {
      return [
        image.range.tl.nativeRow,
        image.range.tl.nativeCol
      ];
    }), [
      [
        3,
        8
      ],
      [
        4,
        8
      ],
      [
        5,
        8
      ]
    ]);

    for (const row of [
      4,
      5,
      6
    ]) {
      assert.equal(sheet.getRow(row).height, 108);
    }

    assert.equal(sheet.getColumn(9).width, 32);
  });
  assert.equal(Object.keys(unzipSync(encoded)).filter(name => {
    return (/^xl\/media\/.*\.png$/u).test(name);
  }).length, 2);
  const decoded = await decodeExcel(encoded);

  delete decoded.images;
  assert.deepEqual(decoded, data);
});

test("长正文分段后追加图片续行，便签续行不复制正文，所有记录无损还原", async () => {
  const data = snapshot();

  data.tasks[1].description += `\r\n${"长文😀".repeat(12_000)}`;
  data.tasks[1].title = "很长的标题".repeat(100);
  data.notes = [
    {
      id: "n",
      text: `![A](${a})\n![B](${b})`,
      tone: 0,
      pinned: false,
      modified: 0
    }
  ];
  const encoded = await encodeExcel(data, images);

  await editWorkbook(encoded, book => {
    const sheet = book.getWorksheet("待办");

    const rows = [];

    sheet.eachRow(row => {
      if (row.getCell(2).value === "图片 2/2") {
        rows.push(row);
      }
    });
    assert.equal(rows.length, 1);
    assert.ok(rows[0].number > 5);
    assert.ok(rows[0].getCell(4).value.endsWith("…"));
    const note = book.getWorksheet("便签");

    assert.equal(note.getCell("C4").value, "n");
    assert.equal(note.getCell("D4").value, null);
  });
  const decoded = await decodeExcel(encoded);

  delete decoded.images;
  assert.deepEqual(decoded, data);
});

test("图片必须属于所在记录，续行不能篡改编号、标题或正文", async () => {
  const encoded = await encodeExcel(snapshot(), images);

  const wrongOwner = await editWorkbook(encoded, book => {
    book.getWorksheet("待办").getCell("H6").value = b;
  });

  await assert.rejects(decodeExcel(wrongOwner), /所属记录/);
  await Promise.all([
    "C5",
    "D5",
    "E5",
    "B5"
  ].map(async address => {
    const changed = await editWorkbook(encoded, book => {
      book.getWorksheet("待办").getCell(address).value = "错误内容";
    });

    await assert.rejects(decodeExcel(changed), /图片续行|分段序号/);
  }));
});

test("只接受最新格式，旧版本标识和旧资源列表表头明确拒绝", async () => {
  const encoded = await encodeExcel(snapshot(), images);

  const old = await editWorkbook(encoded, book => {
    book.getWorksheet("待办").getCell("B1").value = "1";
  });

  await assert.rejects(decodeExcel(old), /版本无效/);
  const header = await editWorkbook(encoded, book => {
    book.getWorksheet("待办").getCell("H2").value = "Markdown 图片";
  });

  await assert.rejects(decodeExcel(header), /表头无效/);
});
