import {
  toolNames
} from "@/shared/contracts/tools";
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
      title={toolNames["word-images"]}
      source="Word"
      output={imageOutput}
      hint="缺少原文档字体可能影响分页，请先核对预览。" />
  );
}
