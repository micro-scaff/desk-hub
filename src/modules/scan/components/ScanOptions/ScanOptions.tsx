import type {
  ReactElement
} from "react";

import {
  Scan,
  RotateCw
} from "lucide-react";

import {
  Select,
  Slider
} from "@/shared/components";

import type {
  IScanOptions
} from "../../types";
import type useScanQueue from "../../hooks/useScanQueue";
import modes from "./modes";
import styles from "./ScanOptions.module.css";

interface IScanProps {
  scans: ReturnType<typeof useScanQueue>;
  preview: () => void;
}

const sliders = {
  shadow: "去阴影",
  white: "背景提白",
  clarity: "清晰度"
};

export default function ScanOptions({
  scans, preview
}: IScanProps): ReactElement {
  const {
    page, update, copy, queue, reset, same
  } = scans;

  const {
    options, crop
  } = page;

  function change(patch: Partial<IScanOptions>): void {
    update({
      ...page,
      options: {
        ...options,
        ...patch
      }
    });
    preview();
  }

  return (
    <>
      <label>
        <span>输出模式</span>

        <Select
          label="输出模式"
          value={options.mode}
          options={modes}
          onChange={value => {
            change({
              mode: value as IScanOptions["mode"]
            });
          }} />
      </label>

      {options.mode !== "original" && (Object.keys(sliders) as (keyof typeof sliders)[]).map(key => {
        return (
          <label key={key}>
            {`${sliders[key]} · ${options[key]}%`}

            <Slider
              min={0}
              max={100}
              value={options[key]}
              onChange={event => {
                change({
                  [key]: event.target.valueAsNumber
                });
              }} />
          </label>
        );
      })}

      {queue.items.length > 1 && (
        <button
          className="btn"
          disabled={same}
          onClick={copy}>
          {same ? "全部页已使用此效果" : "将此效果应用到全部页"}
        </button>
      )}

      <label>
        <input
          type="checkbox"
          checked={crop}
          onChange={() => {
            update({
              ...page,
              crop: !crop
            });
            preview();
          }} />

        <span>自动识别并裁剪纸张</span>
      </label>

      <label>
        <input
          type="checkbox"
          disabled={!crop}
          checked={options.perspective}
          onChange={() => {
            change({
              perspective: !options.perspective
            });
          }} />

        <span>透视矫正</span>
      </label>

      <label>
        <input
          type="checkbox"
          checked={options.auto}
          onChange={() => {
            change({
              auto: !options.auto
            });
          }} />

        <span>自动纠正文字倾斜</span>
      </label>

      <label>
        {`手动微调 · ${options.angle}°`}

        <Slider
          min={-15}
          max={15}
          step={0.25}
          value={options.angle}
          onChange={event => {
            change({
              angle: event.target.valueAsNumber
            });
          }} />
      </label>

      <div className={styles.actions}>
        <button
          className="btn"
          disabled={queue.items.length === 0 || (page.crop && !page.checked)}
          onClick={() => {
            update({
              crop: true,
              checked: false,
              options: {
                ...options,
                corners: null
              }
            });
          }}>
          <Scan />
          重新识别
        </button>

        <button
          className="btn"
          title="顺时针旋转 90°"
          onClick={() => {
            change({
              turns: (options.turns + 1) % 4
            });
          }}>
          <RotateCw />
          旋转 90°
        </button>
      </div>

      <button
        className="btn"
        onClick={() => {
          reset();
          preview();
        }}>
        恢复默认
      </button>
    </>
  );
}
