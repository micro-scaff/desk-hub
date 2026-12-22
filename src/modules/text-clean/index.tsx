import t from "@/i18";
import {
  TextWorkspace
} from "@/shared/components";

import options from "./constants/options";
import cleanText from "./services/cleanText";

export default function TextClean(): React.JSX.Element {
  return (
    <TextWorkspace
      title={t("tools:text-clean")}
      {...options}
      processText={cleanText} />
  );
}
