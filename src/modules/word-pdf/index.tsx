import t from "@/i18";
import {
  OfficeWorkspace
} from "@/shared/office/components";

import selectPdf from "./services/selectPdf";

export default function WordPdf({
  active
}: { active: boolean }): React.JSX.Element {
  return (
    <OfficeWorkspace
      active={active}
      title={t("tools:word-pdf")}
      source="Word"
      output={selectPdf}
      hint={t("word-pdf:missingOriginalDocumentFontsMayAffectPaginationReview")} />
  );
}
