const options = {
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
};

export default options;
