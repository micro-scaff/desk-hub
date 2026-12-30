import t from "@/i18";
import {
  OfficeWorkspace
} from "@/shared/office/components";
import {
  imageOutput
} from "@/shared/office/services";

/**
 * 预览 PDF 并将各文档选中的页面导出为单页图片或长图。
 * @param props 工具页面属性。
 * @param props.active 当前工具是否处于前台。
 * @returns PDF 转图片工作区。
 */
export default function PdfImages({
  active
}: { active: boolean }): React.JSX.Element {
  return (
    <OfficeWorkspace
      active={active}
      title={t("tools:pdf-images")}
      source="PDF"
      output={imageOutput}
      hint={t("pdf-images:pageSelectionHint")} />
  );
}
