import type {
  TTextMode
} from "../types";

interface ITool {
  hint: string;
  options: Record<string, string>;
  defaults: string[];
}

/** 配置页签的默认规则，删除空格、合并行等有损处理需手动勾选。 */
const textTools: Record<TTextMode, ITool> = {
  "text-clean": {
    hint: "适合从网页、PDF 和表格复制的文字。可组合规则，原文始终保留。",
    options: {
      trim: "去行首尾空白",
      blanks: "删除空行",
      spaces: "合并连续空格",
      noSpaces: "删除全部空格",
      hidden: "清除不可见字符",
      halfWidth: "全角英数转半角",
      unique: "按行去重",
      join: "合并为一行"
    },
    defaults: [
      "trim",
      "blanks",
      "hidden"
    ]
  },
  "text-extract": {
    hint: "按原文顺序提取所选信息，每条一行，可直接复制到表格。",
    options: {
      phone: "手机号",
      mail: "邮箱",
      url: "网址",
      id: "身份证号",
      postcode: "六位邮编",
      unique: "自动去重"
    },
    defaults: [
      "phone",
      "mail",
      "url",
      "unique"
    ]
  },
  "text-mask": {
    hint: "匹配常见格式。姓名支持独立名单和带「姓名」「联系人」等标签的中文姓名。分享前请复核。",
    options: {
      phone: "手机号",
      mail: "邮箱",
      id: "身份证号",
      card: "银行卡号",
      name: "中文姓名",
      all: "全部隐藏"
    },
    defaults: [
      "phone",
      "mail",
      "id",
      "card",
      "name"
    ]
  },
  "id-check": {
    hint: "每行一个 18 位居民身份证号。仅本地校验格式、出生日期和校验码，不联网核验身份。",
    options: {
      details: "显示出生日期与性别",
      onlyErrors: "仅列出异常",
      reveal: "显示完整号码"
    },
    defaults: [
      "details"
    ]
  }
};

export default textTools;
