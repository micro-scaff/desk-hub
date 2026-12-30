import ExcelJS from "exceljs";
import {
  strFromU8,
  unzipSync
} from "fflate";

import assert from "node:assert/strict";
import test from "node:test";

import writeExcel from "@/modules/pdf/office/services/writeExcel";
import tableLayout from "@/modules/pdf/office/utils/tableLayout";
import writeWord from "@/modules/pdf/office/services/writeWord";
import {
  normalizeText,
  textRows
} from "@/modules/pdf/utils";

const pages = [
  {
    number: 2,
    rows: [
      [
        "部门",
        "编号"
      ],
      [
        "行政部",
        "0012"
      ],
      [
        "财务部",
        "=1+2"
      ]
    ]
  },
  {
    number: 3,
    rows: []
  },
  {
    number: 5,
    rows: [
      [
        "采购 & 费用"
      ]
    ]
  }
];

function run(text, x, y) {
  return {
    text,
    x,
    y,
    width: 10,
    height: 12
  };
}

test("相邻字合并为单元格，缺失中间列时保留空白", () => {
  const rows = tableLayout.columns(textRows([
    run("编号", 200, 10),
    run("部", 10, 10),
    run("门", 20, 10),
    run("地区", 120, 11),
    run("行政", 10, 33),
    run("0009", 200, 32)
  ]));

  assert.deepEqual(tableLayout.split("行政    0012\t100"), [
    "行政",
    "0012",
    "100"
  ]);
  assert.deepEqual(rows, [
    [
      "部门",
      "地区",
      "编号"
    ],
    [
      "行政",
      "",
      "0009"
    ]
  ]);
});

test("生成的 Word 保留可编辑中文和原始分页", async () => {
  const data = await writeWord(pages);

  const xml = strFromU8(unzipSync(data)["word/document.xml"]);

  assert.match(xml, /<w:t[^>]*>行政部<\/w:t>/);
  assert.match(xml, /采购 &amp; 费用/);
  assert.match(xml, /pageBreakBefore/);
});

test("Excel 每页独立建表，保留空白页、前导零及公式样文字", async () => {
  const data = await writeExcel(pages);

  const book = new ExcelJS.Workbook();

  await book.xlsx.load(data);
  assert.equal(book.worksheets.length, 3);
  assert.equal(book.getWorksheet("第2页").getCell("B2").value, "0012");
  assert.equal(book.getWorksheet("第2页").getCell("B3").value, "=1+2");
  assert.equal(book.getWorksheet("第5页").getCell("A1").value, "采购 & 费用");
});

test("打印生成的汉字部首还原为可搜索正文，保留全角编号和单位", () => {
  assert.equal(normalizeText("①⾏政部⻔，⾦额８８元／㎡"), "①行政部门，金额８８元／㎡");
});
