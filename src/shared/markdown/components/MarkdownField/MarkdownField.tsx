import i18next from "i18next";
import {
  ImagePlus,
  UploadCloud,
  X
} from "lucide-react";

import t from "@/i18";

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
        <small
          className={notice.message}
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
      )}
    </div>
  );
}
