import t from "@/i18";
import {
  OfficeWorkspace
} from "@/shared/office/components";
import {
  imageOutput
} from "@/shared/office/services";

export default function WordImages({
  active
}: { active: boolean }): React.JSX.Element {
  return (
    <OfficeWorkspace
      active={active}
      title={t("tools:word-images")}
      source="Word"
      output={imageOutput}
      hint={t("word-images:missingOriginalDocumentFontsMayAffectPaginationReview")} />
  );
}
