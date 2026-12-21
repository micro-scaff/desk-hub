import {
  toolNames
} from "@/shared/contracts/tools";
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
      title={toolNames["word-pdf"]}
      source="Word"
      output={selectPdf}
      hint="缺少原文档字体可能影响分页，请先核对预览。" />
  );
}
