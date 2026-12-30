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
 * 预览 PPT 幻灯片并导出 PDF 或图片。
 * @param props 工具状态。
 * @param props.active 当前工具是否处于前台。
 * @returns PPT 转换工作区。
 */
export default function Ppt({
  active
}: {
  active: boolean;
}): React.JSX.Element {
  const [
    mode,
    setMode
  ] = useDocumentMode("ppt");

  return (
    <OfficeConverter
      active={active}
      source="PPT"
      title={t("tools:ppt")}
      hint={t("ppt:hint")}
      label={t("ppt:outputFormat")}
      modes={documentActions.ppt}
      formats={{
        pdf: {
          label: t("ppt:toPdf"),
          output: pdfOutput
        },
        images: {
          label: t("ppt:toImages"),
          output: imageOutput
        }
      }}
      value={mode}
      onChange={setMode} />
  );
}
