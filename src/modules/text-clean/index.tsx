import t from "@/i18";
import {
  TextWorkspace
} from "@/shared/components";

import options from "./constants/options";
import cleanText from "./services/cleanText";

/**
 * 按选定的规则清理文本。
 * @returns 文本清理页面。
 */
export default function TextClean(): React.JSX.Element {
  return (
    <TextWorkspace
      title={t("tools:text-clean")}
      {...options}
      hint={t("text-clean:hint")}
      options={{
        trim: t("text-clean:trim"),
        blanks: t("text-clean:blanks"),
        spaces: t("text-clean:spaces"),
        noSpaces: t("text-clean:noSpaces"),
        hidden: t("text-clean:hidden"),
        halfWidth: t("text-clean:halfWidth"),
        unique: t("text-clean:unique"),
        join: t("text-clean:join")
      }}
      processText={cleanText} />
  );
}
