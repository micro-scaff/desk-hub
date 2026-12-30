import t from "@/i18";
import {
  TextWorkspace
} from "@/shared/components";

import options from "./constants/options";
import extractFields from "./services/extractFields";

/**
 * 按选定的字段类型从文本中提取数据。
 * @returns 文本提取页面。
 */
export default function TextExtract(): React.JSX.Element {
  return (
    <TextWorkspace
      title={t("tools:text-extract")}
      {...options}
      hint={t("text-extract:hint")}
      options={{
        phone: t("text-extract:phone"),
        mail: t("text-extract:mail"),
        url: t("text-extract:url"),
        id: t("text-extract:id"),
        postcode: t("text-extract:postcode"),
        unique: t("text-extract:unique")
      }}
      processText={extractFields} />
  );
}
