import type {
  JSX
} from "react";

import {
  SlidersHorizontal
} from "lucide-react";

import type {
  usePdfJob
} from "../../hooks";
import type {
  TPdfMode
} from "../../types";
import TextResult from "../TextResult/TextResult";
import styles from "./OptionsPanel.module.css";

const hints: Record<TPdfMode, string> = {
  "images-pdf": "每张图片独占一页。用列表箭头调整顺序，页面方向自动匹配图片。",
  "pdf-merge": "用上下箭头调整合并顺序。合并后会保留源文件。",
  "pdf-split": "可逐页打包，也可以按指定顺序抽取页面，合成一份新 PDF。",
  "pdf-watermark": "在左侧预览下方设置文字或图片水印，可调整位置和透明度。水印只加到指定页。",
  "pdf-text": "没有文字层的页面将使用本地 OCR 识别。",
  "pdf-word": "按阅读顺序生成可编辑的 DOCX 段落。复杂版面、图表和批注不会原样保留。",
  "pdf-excel": "每页生成一张工作表。按文字间距推断列，扫描页按识别出的空白分列，请核对复杂表格。"
};

interface IOptionsProps {
  mode: TPdfMode;
  job: ReturnType<typeof usePdfJob>;
}

export default function OptionsPanel({
  mode, job
}: IOptionsProps): JSX.Element {
  const {
    items, options, busy, edit
  } = job;

  let total = 0;

  for (const item of items) {
    total += item.pages;
  }

  const convert = [
    "pdf-text",
    "pdf-word",
    "pdf-excel"
  ].includes(mode);

  return (
    <aside className={styles.panel}>
      <h2>
        <SlidersHorizontal
          size={16}
          aria-hidden />

        {mode === "pdf-merge" ? "合并顺序" : "处理选项"}
      </h2>

      <p>
        {hints[mode]}
      </p>

      {mode === "images-pdf" || mode === "pdf-merge" ? (
        <strong role="status">
          {`已添加 ${items.length} 个文件，共 ${total} 页`}
        </strong>
      ) : (
        <label className={styles.field}>
          <span>页码范围</span>

          <input
            aria-label="页码范围"
            type="text"
            disabled={busy}
            value={options.range}
            placeholder="全部页，例如 1-3, 5"
            onChange={event => {
              return edit({
                range: event.target.value
              });
            }} />
        </label>
      )}

      {mode === "images-pdf" && (
        <label className={styles.field}>
          <span>页面尺寸</span>

          <select
            disabled={busy}
            value={options.a4 ? "a4" : "image"}
            onChange={event => {
              return edit({
                a4: event.target.value === "a4"
              });
            }}>
            <option value="a4">A4 居中留白</option>
            <option value="image">跟随原图比例</option>
          </select>
        </label>
      )}

      {mode === "pdf-split" && (
        <label className={styles.field}>
          <span>保存方式</span>

          <select
            disabled={busy}
            value={options.individual ? "zip" : "pdf"}
            onChange={event => {
              return edit({
                individual: event.target.value === "zip"
              });
            }}>
            <option value="zip">逐页拆分为 ZIP</option>
            <option value="pdf">选中页合并为 PDF</option>
          </select>
        </label>
      )}

      {convert && (
        <label className={styles.check}>
          <input
            type="checkbox"
            disabled={busy}
            checked={options.scan}
            onChange={event => {
              return edit({
                scan: event.target.checked
              });
            }} />

          <span>强制使用本地 OCR</span>
        </label>
      )}

      {mode === "pdf-text" && (
        <TextResult
          key={items[0]?.id}
          {...job} />
      )}
    </aside>
  );
}
