import t from "@/i18";

const options = {

  // 删除全部空格与合并连续空格互斥。
  exclusive: [
    "noSpaces",
    "spaces"
  ],
  hint: t("text-clean:hint"),
  options: {
    trim: t("text-clean:trim"),
    blanks: t("text-clean:blanks"),
    spaces: t("text-clean:spaces"),
    noSpaces: t("text-clean:noSpaces"),
    hidden: t("text-clean:hidden"),
    halfWidth: t("text-clean:halfWidth"),
    unique: t("text-clean:unique"),
    join: t("text-clean:join")
  },
  defaults: [
    "trim",
    "blanks",
    "hidden"
  ]
};

export default options;
