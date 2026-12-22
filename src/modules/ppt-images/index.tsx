import t from "@/i18";
import {
  OfficeWorkspace
} from "@/shared/office/components";
import {
  imageOutput
} from "@/shared/office/services";

export default function PptImages({
  active
}: { active: boolean }): React.JSX.Element {
  return (
    <OfficeWorkspace
      active={active}
      title={t("tools:ppt-images")}
      source="PPT"
      output={imageOutput}
      hint={t("ppt-images:exportStaticSlidesAtTheirOriginalProportionsWithout")} />
  );
}
