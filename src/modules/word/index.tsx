import t from "@/i18";
import {
  OfficeConverter
} from "@/shared/office/components";

/**
 * 预览 Word 文档并导出 PDF 或图片。
 * @param props 工具状态。
 * @param props.active 当前工具是否处于前台。
 * @returns Word 转换工作区。
 */
export default function Word({
  active
}: { active: boolean }): React.JSX.Element {
  return (
    <OfficeConverter
      active={active}
      tool="word"
      source="Word"
      hint={t("word:hint")}
      modes={[
        "pdf",
        "images"
      ]} />
  );
}
