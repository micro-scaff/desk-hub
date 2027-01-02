/**
 * 按用户选择遮盖常见联系方式、证件号、银行卡号和名单中的姓名。
 */
import t from "@/i18";
import type ITextResult from "@/shared/utils/text/ITextResult";
import fieldPatterns from "@/shared/utils/text/fieldPatterns";

const card = /(?<!\d)(?:\d{13,19}|\d{4}(?:[ -]\d{4}){2}[ -]\d{1,4}(?:[ -]\d{1,3})?)(?!\d)/gu;

// 姓名也可能是 CSV 中带成对双引号的独立单元格，保留外围引号与分隔符。
const names = /((?:姓名|联系人|收件人|申请人|签名)[：:\t ]*|(?:^|(?<=[，、,;；\t])) *)("?)([\p{Script=Han}·]{2,8})\2(?=$|[\s,，。；;、])/gmu;

const labels = new Set([
  "序号",
  "编号",
  "工号",
  "姓名",
  "联系人",
  "收件人",
  "申请人",
  "签名",
  "身份证号",
  "手机号",
  "电话号码",
  "卡号",
  "银行卡号",
  "银行卡",
  "邮箱",
  "电话",
  "手机",
  "身份证",
  "身份证号码",
  "性别",
  "出生日期",
  "银行卡号码",
  "电子邮箱",
  "联系方式",
  "地址",
  "部门"
]);

/**
 * 按字段类型遮盖敏感信息，区分相邻的分组手机号和银行卡号。
 * @param input 待脱敏的原始文本。
 * @param options 启用的字段类型及是否完全隐藏匹配内容。
 * @returns 保留原排版的脱敏文本及替换次数。
 */
export default function maskFields(input: string, options: ReadonlySet<string>): ITextResult {
  let output = input;

  let count = 0;

  function hide(value: string, left: number, right = 0): string {
    count++;

    if (options.has("all")) {
      return "*".repeat(value.length);
    }

    return value.slice(0, left) + "*".repeat(value.length - left - right) + value.slice(value.length - right);
  }

  if (options.has("mail")) {
    output = output.replaceAll(fieldPatterns.mail, value => {
      const at = value.indexOf("@");

      return options.has("all") ? hide(value, 0) : hide(value, at > 1 ? 1 : 0, value.length - at);
    });
  }

  if (options.has("id")) {
    output = output.replaceAll(fieldPatterns.id, value => {
      return hide(value, 3, 4);
    });
  }

  function maskCards(text: string): string {
    return options.has("card") ? text.replaceAll(card, value => {
      return hide(value, 4, 4);
    }) : text;
  }

  if (options.has("card") || options.has("phone")) {

    // 分组手机号的两段四位数字可能被拼到相邻银行卡中，先按完整手机号划分匹配范围。
    let start = 0;

    let result = "";

    for (const match of output.matchAll(fieldPatterns.phone)) {
      result += maskCards(output.slice(start, match.index));
      result += options.has("phone") ? hide(match[0], 3, 4) : match[0];
      start = match.index + match[0].length;
    }

    output = result + maskCards(output.slice(start));
  }

  if (options.has("name")) {
    output = output.replaceAll(names, (match: string, prefix: string, quote: string, value: string) => {
      if (labels.has(value)) {
        return match;
      }

      // 仅保留姓氏，支持少数民族姓名中的间隔点。
      return prefix + quote + hide(value, [
        ...value
      ][0].length) + quote;
    });
  }

  return {
    output,
    summary: t("text-mask:summary", {
      count
    })
  };
}
