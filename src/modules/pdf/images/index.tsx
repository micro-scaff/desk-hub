import t from "@/i18";
import {
  OfficeWorkspace
} from "@/shared/office/components";

import type {
  IPdfPage
} from "../types";

/**
 * 预览 PDF 并将各文档选中的页面导出为单页图片或长图。
 * @param props 工具页面属性。
 * @param props.active 当前工具是否处于前台。
 * @param props.documents 各项操作共享的文件队列。
 * @returns PDF 转图片工作区。
 */
export default function PdfImages({
  active, documents
}: IPdfPage): React.JSX.Element {
  return (
    <OfficeWorkspace
      active={active}
      title={t("pdf:imagesTitle")}
      source="PDF"
      job={documents}
      images
      hint={t("pdf:pageSelectionHint")} />
  );
}
