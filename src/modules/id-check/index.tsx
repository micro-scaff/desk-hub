import t from "@/i18";
import {
  TextWorkspace
} from "@/shared/components";

import options from "./constants/options";
import checkIds from "./services/checkIds";

export default function IdCheck(): React.JSX.Element {
  return (
    <TextWorkspace
      title={t("tools:id-check")}
      {...options}
      processText={checkIds} />
  );
}
