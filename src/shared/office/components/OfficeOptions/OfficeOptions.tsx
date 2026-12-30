import type {
  JSX
} from "react";

import t from "@/i18";
import {
  ImagePanel,
  Segments,
  Select
} from "@/shared/components";

import type {
  IOfficeJob
} from "../../types";
import styles from "./OfficeOptions.module.css";

interface IOptionsProps {
  images: boolean;
  hint: string;
  detail?: string;
  job: IOfficeJob;
}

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

/**
 * 显示文档转换和页面导出的选项。
 * @param props 当前文档任务和处理提示。
 * @returns 文档选项面板。
 */
export default function OfficeOptions(props: IOptionsProps): JSX.Element {
  const {
    images, hint, detail, job
  } = props;

  const sizes = [
    {
      value: 1600,
      label: t("common:standardLongEdge1600Px")
    },
    {
      value: 2400,
      label: t("common:highLongEdge2400Px")
    },
    {
      value: 3840,
      label: t("common:ultraLongEdge3840Px")
    }
  ];

  const layouts = [
    {
      value: "single",
      label: t("common:oneImagePerPage")
    },
    {
      value: "long",
      label: t("common:mergeIntoLongImage")
    }
  ];

  const destinations = [
    {
      value: "zip",
      label: t("common:zipArchive")
    },
    {
      value: "folder",
      label: t("common:selectedFolder")
    }
  ];

  const {
    options, busy, items, current, range, edit
  } = job;

  return (
    <ImagePanel title={t("common:processingOptions")}>
      {detail && (
        <p
          className={styles.engine}
          role="status">
          {detail}
        </p>
      )}

      <fieldset
        className={styles.fields}
        disabled={busy}>
        <label>
          <span>
            {t((items.length > 1) ? "common:currentDocumentPage" : "common:pageRange")}
          </span>

          <input
            type="text"
            disabled={!current}
            value={current?.range ?? ""}
            placeholder={t("common:allPagesEG135")}
            onChange={event => {
              range(event.target.value);
            }} />
        </label>

        {images && (
          <>
            <Segments
              label={t("common:imageFormat")}
              options={formats}
              value={options.format}
              onChange={format => {
                edit({
                  format
                });
              }} />

            <label>
              <span>
                {t("common:quality")}
              </span>

              <Select
                label={t("common:quality")}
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
              label={t("common:imageLayout")}
              value={options.long ? "long" : "single"}
              options={layouts}
              onChange={value => {
                edit({
                  long: value === "long"
                });
              }} />

            {options.long && (
              <p>
                {t("common:eachDocumentIsStitchedInPageOrderAt")}
              </p>
            )}
          </>
        )}

        {(images || items.length > 1) && (
          <Segments
            label={t("common:saveMultipleResultsTo")}
            value={options.folder ? "folder" : "zip"}
            options={destinations}
            onChange={value => {
              edit({
                folder: value === "folder"
              });
            }} />
        )}

        <p>
          {hint}
        </p>
      </fieldset>
    </ImagePanel>
  );
}
