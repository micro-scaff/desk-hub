import t from "@/i18";
import {
  TextWorkspace
} from "@/shared/components";

import options from "./constants/options";
import maskFields from "./services/maskFields";

export default function TextMask(): React.JSX.Element {
  return (
    <TextWorkspace
      title={t("tools:text-mask")}
      {...options}
      processText={maskFields} />
  );
}
