import {
  X
} from "lucide-react";

import t from "@/i18";

import type useMarkdown from "../../hooks/useMarkdown";
import styles from "./ImageNotice.module.css";

interface INoticeProps extends Pick<ReturnType<typeof useMarkdown>, "images" | "preview" | "textareaRef"> {
  compact?: boolean;
}

/**
 * 显示图片导入错误，关闭提示后将焦点还给当前编辑或预览区域。
 * @param props 导入状态、布局和焦点恢复目标。
 * @param props.images 图片导入错误及清除方法。
 * @param props.preview 是否正在预览正文。
 * @param props.textareaRef 正文输入框引用。
 * @param props.compact 是否采用紧凑布局。
 * @returns 带关闭按钮的图片错误提示。
 */
export default function ImageNotice({
  images, preview, textareaRef, compact
}: INoticeProps): React.JSX.Element {
  const {
    error
  } = images;

  return (
    <small
      className={styles.message}
      data-compact={compact}
      role="alert">
      <span title={error}>
        {error}
      </span>

      <button
        type="button"
        aria-label={t("common:dismissImageError")}
        onClick={() => {
          images.dismiss();
          const target = preview ? textareaRef.current?.parentElement?.querySelector("article") : textareaRef.current;

          target?.focus();
        }}>
        <X
          size={14}
          aria-hidden />
      </button>
    </small>
  );
}
