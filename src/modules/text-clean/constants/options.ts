/**
 * 默认清理规则及互斥选项。
 */
const options = {

  // 删除全部空格与合并连续空格互斥。
  exclusive: [
    "noSpaces",
    "spaces"
  ],
  defaults: [
    "trim",
    "blanks",
    "hidden"
  ]
};

export default options;
