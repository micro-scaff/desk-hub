import t from "@/i18";
import {
  TextWorkspace
} from "@/shared/components";

import options from "./constants/options";
import maskFields from "./services/maskFields";

/**
 * 按选定的字段类型对文本脱敏。
 * @returns 文本脱敏页面。
 */
export default function TextMask(): React.JSX.Element {
  return (
    <TextWorkspace
      title={t("tools:text-mask")}
      {...options}
      hint={t("text-mask:hint")}
      options={{
        phone: t("text-mask:phone"),
        mail: t("text-mask:mail"),
        id: t("text-mask:id"),
        card: t("text-mask:card"),
        name: t("text-mask:name"),
        all: t("text-mask:all")
      }}
      processText={maskFields} />
  );
}
