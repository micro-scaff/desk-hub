import type {
  ReactElement
} from "react";

import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  RotateCw
} from "lucide-react";

import t from "@/i18";

import type IPreviewProps from "./IPreviewProps";
import styles from "./ScanPreview.module.css";

const views: IPreviewProps["view"][] = [
  "原图",
  "裁剪",
  "扫描效果"
];

const viewLabels = {
  原图: "scan:originalImage",
  裁剪: "scan:crop",
  扫描效果: "scan:scanResult"
};

/**
 * 切换扫描视图并调整当前页方向。
 * @param props 扫描队列、视图和交互状态
 * @returns 预览工具栏
 */
export default function ScanToolbar(props: IPreviewProps): ReactElement {
  const {
    scans, view, switchView, disabled
  } = props;

  const {
    queue, page, update
  } = scans;

  const {
    items, selected, select
  } = queue;

  function rotate(direction: number): void {
    update({
      ...page,
      options: {
        ...page.options,
        turns: (page.options.turns + direction + 4) % 4
      }
    });
  }

  return (
    <div className={styles.toolbar}>
      <div
        className={styles.views}
        role="group"
        aria-label={t("scan:viewScannedPage")}>
        {views.map(label => {
          return (
            <button
              key={label}
              type="button"
              aria-pressed={label === view}
              onClick={() => {
                switchView(label);
              }}>
              {t(viewLabels[label])}
            </button>
          );
        })}
      </div>

      <div className={styles.rotation}>
        <button
          type="button"
          disabled={disabled}
          title={t("scan:rotate90Counterclockwise")}
          onClick={() => {
            rotate(-1);
          }}>
          <RotateCcw
            size={16}
            aria-hidden />

          {t("scan:rotateLeft")}
        </button>

        <button
          type="button"
          disabled={disabled}
          title={t("scan:rotate90Clockwise")}
          onClick={() => {
            rotate(1);
          }}>
          <RotateCw
            size={16}
            aria-hidden />

          {t("scan:rotateRight")}
        </button>
      </div>

      {items.length > 1 && (
        <div className={styles.pages}>
          <button
            aria-label={t("scan:previousPage")}
            disabled={disabled || selected === 0}
            onClick={() => {
              select(selected - 1);
            }}>
            <ChevronLeft size={16} />
          </button>

          {`${selected + 1} / ${items.length}`}

          <button
            aria-label={t("scan:nextPage")}
            disabled={disabled || selected === items.length - 1}
            onClick={() => {
              select(selected + 1);
            }}>
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </div>

  );
}
