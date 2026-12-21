const options = {

  // 删除全部空格与合并连续空格互斥。
  exclusive: [
    "noSpaces",
    "spaces"
  ],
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
};

export default options;
