import t from "@/i18";
import {
  documentActions
} from "@/shared/contracts/tools";
import useDocumentMode from "@/shared/hooks/useDocumentMode";
import {
  OfficeConverter
} from "@/shared/office/components";
import {
  imageOutput,
  pdfOutput
} from "@/shared/office/services";

/**
 * 预览 Word 文档并导出 PDF 或图片。
 * @param props 工具状态。
 * @param props.active 当前工具是否处于前台。
 * @returns Word 转换工作区。
 */
export default function Word({
  active
}: {
  active: boolean;
}): React.JSX.Element {
  const [
    mode,
    setMode
  ] = useDocumentMode("word");

  return (
    <OfficeConverter
      active={active}
      source="Word"
      title={t("tools:word")}
      hint={t("word:hint")}
      label={t("word:outputFormat")}
      modes={documentActions.word}
      formats={{
        pdf: {
          label: t("word:toPdf"),
          output: pdfOutput
        },
        images: {
          label: t("word:toImages"),
          output: imageOutput
        }
      }}
      value={mode}
      onChange={setMode} />
  );
}
