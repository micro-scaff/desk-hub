import {
  Scan
} from "lucide-react";

import t from "@/i18";
import {
  Select,
  Slider
} from "@/shared/components";

import type IScanProps from "./IScanPropsScanOptions";
import type {
  IScanOptions
} from "../../types";
import modes from "./modes";
import styles from "./ScanOptions.module.css";

const sliders = {
  shadow: "scan:shadows",
  white: "scan:white",
  clarity: "scan:clarity"
};

/**
 * 调整当前页的扫描增强、裁边和纠偏参数。
 * @param props 扫描队列及触发预览的回调。
 * @returns 扫描参数面板。
 */
export default function ScanOptions(props: IScanProps): React.ReactElement {
  const {
    scans, preview
  } = props;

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
        <span>
          {t("scan:outputMode")}
        </span>

        <Select
          label={t("scan:outputMode")}
          value={options.mode}
          options={modes.map(({
            value, label
          }) => {
            return {
              value,
              label: t(label)
            };
          })}
          onChange={value => {
            change({
              mode: value as IScanOptions["mode"]
            });
          }} />
      </label>

      {options.mode !== "original" && (Object.keys(sliders) as (keyof typeof sliders)[]).map(key => {
        return (
          <label key={key}>
            {`${t(sliders[key])} · ${options[key]}%`}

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
          {t((same) ? "scan:allPagesUseThisEffect" : "scan:applyThisEffectToAllPages")}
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

        <span>
          {t("scan:automaticallyDetectAndCropPages")}
        </span>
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

        <span>
          {t("scan:perspectiveCorrection")}
        </span>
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

        <span>
          {t("scan:automaticallyCorrectTextSkew")}
        </span>
      </label>

      <label>
        {t("scan:manualAdjustment", {
          value1: String(options.angle)
        })}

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
          {t("scan:recognizeAgain")}
        </button>

        <button
          className="btn"
          onClick={() => {
            reset();
            preview();
          }}>
          {t("scan:restoreDefaults")}
        </button>
      </div>
    </>
  );
}
