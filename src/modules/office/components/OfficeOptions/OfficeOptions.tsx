import type {
  JSX
} from "react";

import {
  ImagePanel,
  Segments,
  Select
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

const sizes = [
  {
    value: 1600,
    label: "标准 · 长边 1600 px"
  },
  {
    value: 2400,
    label: "高清 · 长边 2400 px"
  },
  {
    value: 3840,
    label: "超清 · 长边 3840 px"
  }
];

const formats = [
  {
    value: "png",
    label: "PNG"
  },
  {
    value: "jpg",
    label: "JPG"
  }
] as const;

const layouts = [
  {
    value: "single",
    label: "每页一张"
  },
  {
    value: "long",
    label: "合并成长图"
  }
];

const destinations = [
  {
    value: "zip",
    label: "ZIP 压缩包"
  },
  {
    value: "folder",
    label: "指定文件夹"
  }
];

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
            <Segments
              label="图片格式"
              options={formats}
              value={options.format}
              onChange={format => {
                edit({
                  format
                });
              }} />

            <label>
              <span>清晰度</span>

              <Select
                label="清晰度"
                value={options.edge}
                options={sizes}
                disabled={busy}
                onChange={value => {
                  edit({
                    edge: Number(value)
                  });
                }} />
            </label>

            <Segments
              label="图片布局"
              value={options.long ? "long" : "single"}
              options={layouts}
              onChange={value => {
                edit({
                  long: value === "long"
                });
              }} />

            {options.long && (
              <p>每份文档按页码顺序等宽拼接，长图过大时自动缩小。</p>
            )}
          </>
        )}

        {(images || items.length > 1) && (
          <Segments
            label="多个结果保存到"
            value={options.folder ? "folder" : "zip"}
            options={destinations}
            onChange={value => {
              edit({
                folder: value === "folder"
              });
            }} />
        )}

        <p>
          {mode === "ppt-images" ? "按原比例导出静态幻灯片，不包含动画和音视频。" : "缺少原文档字体可能影响分页，请先核对预览。"}
        </p>
      </fieldset>
    </ImagePanel>
  );
}
