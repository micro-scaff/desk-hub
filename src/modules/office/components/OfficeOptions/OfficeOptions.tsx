import type {
  JSX
} from "react";

import {
  ImagePanel
} from "@/shared/components";

import type {
  IOfficeJob,
  TOfficeMode
} from "../../types";
import styles from "./OfficeOptions.module.css";

interface IOptionsProps {
  mode: TOfficeMode;
  detail: string;
  job: IOfficeJob;
}

export default function OfficeOptions({
  mode, detail, job
}: IOptionsProps): JSX.Element {
  const {
    options, busy, items, current, range, edit
  } = job;

  const images = mode !== "word-pdf";

  return (
    <ImagePanel title="处理选项">
      <p
        className={styles.engine}
        role="status">
        {detail}
      </p>

      <fieldset
        className={styles.fields}
        disabled={busy}>
        <label>
          <span>
            {items.length > 1 ? "当前文档页码" : "页码范围"}
          </span>

          <input
            type="text"
            disabled={!current}
            value={current?.range ?? ""}
            placeholder="全部页，例如 1-3, 5"
            onChange={event => {
              range(event.target.value);
            }} />
        </label>

        {images && (
          <>
            <label>
              <span>图片格式</span>

              <select
                value={options.format}
                onChange={event => {
                  edit({
                    format: event.target.value === "jpg" ? "jpg" : "png"
                  });
                }}>
                <option value="png">PNG</option>
                <option value="jpg">JPG</option>
              </select>
            </label>

            <label>
              <span>清晰度</span>

              <select
                value={options.edge}
                onChange={event => {
                  edit({
                    edge: Number(event.target.value)
                  });
                }}>
                <option value="1600">标准 · 长边 1600 px</option>
                <option value="2400">高清 · 长边 2400 px</option>
                <option value="3840">超清 · 长边 3840 px</option>
              </select>
            </label>

            <label>
              <span>图片布局</span>

              <select
                value={options.long ? "long" : "single"}
                onChange={event => {
                  edit({
                    long: event.target.value === "long"
                  });
                }}>
                <option value="single">每页一张图片</option>
                <option value="long">每份文档合并为一张长图</option>
              </select>
            </label>

            {options.long && (
              <p>按所选顺序等宽拼接，长图过大时自动缩小。</p>
            )}
          </>
        )}

        {(images || items.length > 1) && (
          <label>
            <span>多个结果保存到</span>

            <select
              value={options.folder ? "folder" : "zip"}
              onChange={event => {
                edit({
                  folder: event.target.value === "folder"
                });
              }}>
              <option value="zip">ZIP 压缩包</option>
              <option value="folder">指定文件夹</option>
            </select>
          </label>
        )}

        <p>
          {mode === "ppt-images" ? "按原比例导出静态幻灯片，不包含动画和音视频。" : "缺少原文档字体可能影响分页，请先核对预览。"}
        </p>
      </fieldset>
    </ImagePanel>
  );
}
