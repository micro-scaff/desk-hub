import t from "@/i18";
import {
  OfficeConverter
} from "@/shared/office/components";

/**
 * 预览 PPT 幻灯片并导出 PDF 或图片。
 * @param props 工具状态。
 * @param props.active 当前工具是否处于前台。
 * @returns PPT 转换工作区。
 */
export default function Ppt({
  active
}: { active: boolean }): React.JSX.Element {
  return (
    <OfficeConverter
      active={active}
      tool="ppt"
      source="PPT"
      hint={t("ppt:hint")}
      modes={[
        "images",
        "pdf"
      ]} />
  );
}
