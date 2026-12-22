import t from "@/i18";
import {
  TextWorkspace
} from "@/shared/components";

import options from "./constants/options";
import extractFields from "./services/extractFields";

export default function TextExtract(): React.JSX.Element {
  return (
    <TextWorkspace
      title={t("tools:text-extract")}
      {...options}
      processText={extractFields} />
  );
}
