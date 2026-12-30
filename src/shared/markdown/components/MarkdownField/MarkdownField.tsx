import i18next from "i18next";
import {
  ImagePlus,
  UploadCloud
} from "lucide-react";

import t from "@/i18";

import type useMarkdown from "../../hooks/useMarkdown";
import MarkdownPreview from "../MarkdownPreview/MarkdownPreview";
import FormatButtons from "./FormatButtons";
import ImageNotice from "./ImageNotice";
import styles from "./MarkdownField.module.css";

interface IFieldProps extends ReturnType<typeof useMarkdown> {
  label: string;
  placeholder: string;
  compact?: boolean;
  action?: React.ReactNode;
}

/**
 * 编辑和预览 Markdown 正文，支持插入图片和设置选区格式。
 * @param props 正文内容、编辑状态及工具栏设置。
 * @param props.text 当前 Markdown 原文。
 * @param props.setText 更新正文内容。
 * @param props.preview 是否显示预览。
 * @param props.setPreview 切换编辑与预览模式。
 * @param props.textareaRef 正文输入框引用。
 * @param props.pickerRef 图片选择框引用。
 * @param props.images 图片导入状态及粘贴、拖放和文件选择操作。
 * @param props.format 为当前选区应用 Markdown 格式。
 * @param props.disabled 是否禁止编辑及切换模式。
 * @param props.label 字段名称及无障碍标签。
 * @param props.placeholder 正文为空时的输入提示。
 * @param props.compact 是否省略标题和部分按钮文字。
 * @param props.action 工具栏末尾的可选操作。
 * @returns 含图片导入状态和预览的正文编辑区。
 */
export default function MarkdownField({
  text, setText, preview, setPreview, textareaRef, pickerRef, images, format, disabled, label, placeholder, compact, action
}: IFieldProps): React.JSX.Element {
  const {
    busy, dragging, error, onPaste, onDragOver, onDragLeave, onDrop, onFiles
  } = images;

  return (
    <div
      className={styles.field}
      data-compact={compact}>
      {!compact && (
        <div className={styles.label}>
          <span>
            {label}
          </span>

          <small>Markdown</small>

          <span>
            {t("common:characters", {
              value1: String(text.length.toLocaleString(i18next.language ?? "zh-CN"))
            })}
          </span>
        </div>
      )}

      <div
        className={styles.content}
        data-dragging={dragging}
        aria-busy={busy}
        onPaste={onPaste}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}>
        <div className={styles.bar}>
          <div
            className={styles.tabs}
            role="group"
            aria-label={t("common:displayMode2", {
              value1: String(label)
            })}>
            <button
              type="button"
              aria-pressed={!preview}
              disabled={disabled}
              onClick={() => {
                setPreview(false);
                requestAnimationFrame(() => {
                  textareaRef.current?.focus();
                });
              }}>
              {t("common:edit")}
            </button>

            <button
              type="button"
              aria-pressed={preview}
              disabled={disabled}
              onClick={() => {
                setPreview(true);
              }}>
              {t("common:preview")}
            </button>
          </div>

          {!preview && (
            <FormatButtons
              disabled={disabled}
              format={format} />
          )}

          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            hidden
            multiple
            ref={pickerRef}
            aria-label={t("common:selectImage", {
              value1: String(label)
            })}
            onChange={event => {
              onFiles(event.currentTarget.files);
              event.currentTarget.value = "";
            }} />

          <button
            type="button"
            className={styles.upload}
            aria-label={t((busy) ? "common:uploadingImage" : "common:uploadImage")}
            title={t("common:uploadPNGJPGOrWebPOrPasteOr")}
            disabled={disabled}
            onClick={() => {
              pickerRef.current?.click();
            }}>
            <ImagePlus
              size={16}
              aria-hidden />

            {!compact && (
              <span>
                {t((busy) ? "common:uploading" : "common:uploadImage")}
              </span>
            )}
          </button>

          {action}
        </div>

        <textarea
          ref={textareaRef}
          autoFocus={Boolean(compact && !preview)}
          hidden={preview}
          readOnly={disabled}
          value={text}
          aria-label={label}
          spellCheck={false}
          placeholder={placeholder}
          onChange={event => {
            setText(event.target.value);
          }}
          onKeyDown={event => {
            if (!((event.ctrlKey || event.metaKey) && event.code === "KeyB" && !event.nativeEvent.isComposing)) {
              return;
            }

            event.preventDefault();
            format("**", "**", "加粗文字");
          }} />

        {preview && (
          <MarkdownPreview
            text={text}
            label={label} />
        )}

        {dragging && (
          <div
            className={styles.drag}
            role="status">
            <UploadCloud
              size={25}
              aria-hidden />

            {t("common:dropToInsertImage")}
          </div>
        )}
      </div>

      {error && (
        <ImageNotice
          images={images}
          preview={preview}
          textareaRef={textareaRef}
          compact={compact} />
      )}
    </div>
  );
}
