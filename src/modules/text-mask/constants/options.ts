const options = {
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
};

export default options;
