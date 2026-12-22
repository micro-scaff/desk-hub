import t from "@/i18";

const options = {
  hint: t("text-mask:hint"),
  options: {
    phone: t("text-mask:phone"),
    mail: t("text-mask:mail"),
    id: t("text-mask:id"),
    card: t("text-mask:card"),
    name: t("text-mask:name"),
    all: t("text-mask:all")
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
