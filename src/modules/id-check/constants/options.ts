import t from "@/i18";

const options = {
  placeholder: t("id-check:placeholder"),
  hint: t("id-check:hint"),
  options: {
    details: t("id-check:details"),
    onlyErrors: t("id-check:onlyErrors"),
    reveal: t("id-check:reveal")
  },
  defaults: [
    "details"
  ]
};

export default options;
