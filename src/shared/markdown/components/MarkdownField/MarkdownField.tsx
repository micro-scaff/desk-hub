import {
  ImagePlus,
  UploadCloud,
  X
} from "lucide-react";

import type useMarkdown from "../../hooks/useMarkdown";
import MarkdownPreview from "../MarkdownPreview/MarkdownPreview";
import FormatButtons from "./FormatButtons";
import styles from "./MarkdownField.module.css";
import notice from "./ImageNotice.module.css";

interface IFieldProps extends ReturnType<typeof useMarkdown> {
  label: string;
  placeholder: string;
  compact?: boolean;
  action?: React.ReactNode;
}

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
            {`${text.length.toLocaleString("zh-CN")} 字`}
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
            aria-label={`${label}显示方式`}>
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
              编辑
            </button>

            <button
              type="button"
              aria-pressed={preview}
              disabled={disabled}
              onClick={() => {
                setPreview(true);
              }}>
              预览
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
            aria-label={`选择${label}图片`}
            onChange={event => {
              onFiles(event.currentTarget.files);
              event.currentTarget.value = "";
            }} />

          <button
            type="button"
            className={styles.upload}
            aria-label={busy ? "正在上传图片" : "上传图片"}
            title="上传 PNG、JPG 或 WebP，也可直接粘贴或拖入"
            disabled={disabled}
            onClick={() => {
              pickerRef.current?.click();
            }}>
            <ImagePlus
              size={16}
              aria-hidden />

            {!compact && (
              <span>
                {busy ? "上传中…" : "上传图片"}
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
            松开以插入图片
          </div>
        )}
      </div>

      {error && (
        <small
          className={notice.message}
          data-compact={compact}
          role="alert">
          <span title={error}>
            {error}
          </span>

          <button
            type="button"
            aria-label="关闭图片错误提示"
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
      )}
    </div>
  );
}
