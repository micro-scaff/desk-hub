import t from "@/i18";
import {
  TextWorkspace
} from "@/shared/components";

import options from "./constants/options";
import checkIds from "./services/checkIds";

/**
 * 批量校验身份证号码。
 * @returns 身份证校验页面。
 */
export default function IdCheck(): React.JSX.Element {
  return (
    <TextWorkspace
      title={t("tools:id-check")}
      {...options}
      placeholder={t("id-check:placeholder")}
      hint={t("id-check:hint")}
      options={{
        details: t("id-check:details"),
        onlyErrors: t("id-check:onlyErrors"),
        reveal: t("id-check:reveal")
      }}
      processText={checkIds} />
  );
}
