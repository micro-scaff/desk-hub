import t from "@/i18";

const options = {
  hint: t("text-extract:hint"),
  options: {
    phone: t("text-extract:phone"),
    mail: t("text-extract:mail"),
    url: t("text-extract:url"),
    id: t("text-extract:id"),
    postcode: t("text-extract:postcode"),
    unique: t("text-extract:unique")
  },
  defaults: [
    "phone",
    "mail",
    "url",
    "unique"
  ]
};

export default options;
