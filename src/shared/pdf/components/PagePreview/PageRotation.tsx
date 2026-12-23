import {
  useState
} from "react";

import t from "@/i18";
import {
  Select
} from "@/shared/components";
import ImageRotation from "@/shared/components/ImageRotation/ImageRotation";

import type usePdfJob from "../../hooks/usePdfJob";
import type {
  IQueueItem
} from "../../types";
import pageNumbers from "../../utils/pageNumbers";
import styles from "./PagePreview.module.css";

interface IProps {
  item: IQueueItem;
  page: number;
  showPage: (page: number) => void;
  job: ReturnType<typeof usePdfJob>;
}

/**
 * 将旋转范围与导出范围分开，按当前文件的源页码修改方向。
 * @param props 预览文件、当前页、翻页和队列操作
 * @returns 范围选择、页码输入和旋转操作
 */
export default function PageRotation(props: IProps): React.JSX.Element {
  const {
    item, page, job, showPage
  } = props;

  const [
    scope,
    setScope
  ] = useState("current");

  const [
    range,
    setRange
  ] = useState("");

  const custom = scope === "range";

  let pages: number[] = [];

  try {
    if (!custom || range.trim()) {
      pages = scope === "current" ? [
        page
      ] : pageNumbers(custom ? range : "", item.pages);
    }
  } catch {

    // 编辑中的不完整页码不应用到任何页面。
  }

  const invalid = custom && range.length > 0 && pages.length === 0;

  const changed = pages.some(number => {
    return item.pageTurns?.[number];
  });

  return (
    <div
      className={styles.rotation}
      role="group"
      aria-label={t("common:rotationScope")}>
      {item.pages > 1 && (
        <Select
          label={t("common:rotationScope")}
          value={scope}
          disabled={job.busy}
          onChange={setScope}
          options={[
            {
              value: "current",
              label: t("common:currentPdfPage")
            },
            {
              value: "range",
              label: t("common:somePdfPages")
            },
            {
              value: "all",
              label: t("common:wholePdf")
            }
          ]} />
      )}

      {custom && (
        <input
          type="text"
          aria-label={t("common:rotationPages")}
          aria-invalid={invalid}
          placeholder={t("common:rotationExample")}
          disabled={job.busy}
          value={range}
          onChange={event => {
            setRange(event.target.value);
          }} />
      )}

      <ImageRotation
        turns={Number(changed)}
        disabled={job.busy || pages.length === 0}
        onRotate={step => {
          job.rotate(item.id, pages, step);

          if (!pages.includes(page)) {
            showPage(pages[0]);
          }
        }} />

      {invalid && (
        <small role="alert">
          {t("common:rotationInvalid", {
            pages: item.pages
          })}
        </small>
      )}
    </div>
  );
}
