const options = {
  placeholder: "粘贴身份证号码，每行一个",
  hint: "每行一个 18 位居民身份证号。仅本地校验格式、出生日期和校验码，不联网核验身份。",
  options: {
    details: "显示出生日期与性别",
    onlyErrors: "仅列出异常",
    reveal: "显示完整号码"
  },
  defaults: [
    "details"
  ]
};

export default options;
