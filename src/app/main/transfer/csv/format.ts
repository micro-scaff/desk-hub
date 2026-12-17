const format = {
  bom: "\u{FEFF}",
  version: "1",
  header: [
    "DeskHub版本",
    "类型",
    "编号",
    "内容",
    "日期",
    "时间",
    "截止时间",
    "已完成",
    "颜色",
    "置顶",
    "修改时间",
    "其他数据"
  ],

  // 表格程序可能跳过开头的空白。原有单引号也加一层，导入时可无损还原。
  escape: /^[\s'=+@\-＝＋－＠\u{200B}]/u
};

export default format;
