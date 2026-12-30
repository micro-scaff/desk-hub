import assert from "node:assert/strict";
import test from "node:test";

import idOptions from "@/modules/id-check/constants/options";
import checkId from "@/modules/id-check/services/checkId";
import checkIds from "@/modules/id-check/services/checkIds";
import cleanOptions from "@/modules/text-clean/constants/options";
import cleanText from "@/modules/text-clean/services/cleanText";
import extractOptions from "@/modules/text-extract/constants/options";
import extractFields from "@/modules/text-extract/services/extractFields";
import maskOptions from "@/modules/text-mask/constants/options";
import maskFields from "@/modules/text-mask/services/maskFields";
import loadText from "@/shared/utils/text/loadText";

test("文字工具的默认设置只应用本工具的规则", () => {
  const input = "  第一行   第二行  \r\n\r\n  第三行";

  assert.equal(cleanText(input, new Set(cleanOptions.defaults)).output, "第一行   第二行\n第三行");
  const options = new Set(idOptions.defaults);

  const id = "11010519491231002X";

  assert.ok(!checkIds(id, options).output.includes(id));
  options.add("onlyErrors");
  assert.equal(checkIds(id, options).emptyHint, "没有需要列出的异常号码");
  assert.equal(checkIds("  ", options).emptyHint, undefined);
});

test("文字清理同时处理 Windows 换行、空白、不可见字符和全角英数", () => {
  const selected = new Set([
    "spaces",
    "trim",
    "blanks",
    "unique",
    "hidden",
    "halfWidth"
  ]);

  const input = "  Ａｂ０   词，\r\n\r\nAb0\t词，\r中文\u{200B} ";

  assert.equal(cleanText(input, selected).output, "Ab0 词，\n中文");
  selected.add("join");
  assert.equal(cleanText(input, selected).output, "Ab0 词，中文");
});

test("按出现顺序提取手机号、邮箱、网址，不截取长串数字中的局部手机号", () => {
  const options = new Set(extractOptions.defaults);

  const input = "a@example.org，13812345678、https://example.org/orders/13812345678。重复 13812345678 和 111381234567811";

  assert.equal(extractFields(input, options).output, "a@example.org\n13812345678\nhttps://example.org/orders/13812345678");
});

test("脱敏支持名单、带标签姓名、号码和邮箱，并保留原来的换行", () => {
  const options = new Set(maskOptions.defaults);

  const input = "姓名：张三 联系人 李小明\n王五\t13812345678\n11010519491231002X\na@example.org\n6217123412341234";

  const result = maskFields(input, options);

  assert.equal(result.output, "姓名：张* 联系人 李**\n王*\t138****5678\n110***********002X\n*@example.org\n6217********1234");
  assert.equal(maskFields("张三、李四，王小五", options).output, "张*、李*，王**");
  assert.equal(maskFields("序号\t姓名\t手机\n1\t王五\t13812345678", options).output, "序号\t姓名\t手机\n1\t王*\t138****5678");
  options.add("all");
  assert.equal(maskFields("13812345678", options).output, "***********");
});

test("相邻的分组手机号和银行卡各自脱敏，全部隐藏时不漏出号码片段", () => {
  const options = new Set(maskOptions.defaults);

  const phone = "138 1234 5678";

  const card = "6222 1234 5678 9012";

  const input = `${phone} ${card} ${phone}\n${card} ${card}`;

  assert.equal(maskFields(input, options).output, "138******5678 6222***********9012 138******5678\n6222***********9012 6222***********9012");
  options.add("all");
  assert.doesNotMatch(maskFields(input, options).output, /\d/u);
  options.delete("phone");
  assert.equal(maskFields(`${phone} ${card}`, options).output, `${phone} ${"*".repeat(card.length)}`);
});

test("批量校验保留原始行号，异常行默认隐藏号码，不展示推断信息", () => {
  const input = "\n11010519491231002x\n110101200002290019\n错误";

  const options = new Set([
    "details"
  ]);

  const result = checkIds(input, options);

  assert.equal(result.summary, "通过 1 条 · 异常 2 条");
  assert.match(result.output, /^2\t110\*+002X\t通过\t1949-12-31\t女/u);
  assert.ok(!result.output.includes("11010519491231002X"));
  options.add("onlyErrors");
  assert.match(checkIds(input, options).output, /^3\t110\*+0019\t校验码错误\n4\t\*+\t号码格式错误$/u);
});

test("校验日期可识别闰日，拒绝日期溢出、未来日期和校验码错误", () => {
  const today = "2026-01-01";

  assert.deepEqual(checkId("110101200002290018", today), {
    birth: "2000-02-29",
    gender: "男"
  });
  assert.equal(checkId("110101190002290018", today).error, "出生日期错误");
  assert.equal(checkId("110101202601020018", today).error, "出生日期错误");
  assert.equal(checkId("110101200002290019", today).error, "校验码错误");
});

test("文本导入支持 UTF-8、UTF-16 和 Windows 中文旧编码", async () => {
  const input = "办公";

  const utf16 = Buffer.from("\u{FEFF}办公", "utf16le");

  const gbk = Buffer.from("b0ecb9ab", "hex");

  assert.equal(await loadText(new Blob([
    input
  ])), input);
  assert.equal(await loadText(new Blob([
    utf16
  ])), input);
  assert.equal(await loadText(new Blob([
    gbk
  ])), input);
});
