import type {
  JSX,
  ReactNode
} from "react";

import {
  Files,
  X
} from "lucide-react";

import t from "@/i18";
import {
  FileArea,
  Select
} from "@/shared/components";

import type {
  IOfficeJob,
  TOfficeSource
} from "../../types";
import Preview from "../Preview/Preview";
import styles from "./DocumentFiles.module.css";

interface IFilesProps {
  job: IOfficeJob;
  source: TOfficeSource;
  ready: boolean;
  active: boolean;
  children?: ReactNode;
}

const formats = {
  Word: "DOC、DOCX",
  PPT: "PPT、PPTX",
  PDF: "PDF"
};

/**
 * 按源格式选择文件，切换当前预览的文档。
 * @param props 文档任务、源格式和页面可用状态。
 * @param props.job 文件队列和操作。
 * @param props.source 输入类型。
 * @param props.ready 是否可以开始导入。
 * @param props.active 当前页面是否处于前台。
 * @param props.children 当前操作的定制预览，缺省为通用文档预览。
 * @returns 多文件导入和预览区域。
 */
export default function DocumentFiles({
  job, source, ready, active, children
}: IFilesProps): JSX.Element {
  const {
    add, items, current, remove, select, busy
  } = job;

  return (
    <FileArea
      multiple
      documentType={source}
      disabled={!active || busy || !ready}
      onFiles={add}
      hint={t("common:supportsUpTo100MBPerFile", {
        value1: formats[source]
      })}
      clear={items.length > 1 ? () => {
        remove(true);
      } : undefined}>
      {current && (
        <>
          <div className={styles.row}>
            <Files
              size={18}
              aria-hidden />

            {items.length === 1 ? (
              <span title={current.name}>
                {t("common:pages", {
                  value1: String(current.name),
                  value2: String(current.pages)
                })}
              </span>
            ) : (
              <Select
                label={t("common:previewDocument")}
                disabled={busy}
                value={current.id}
                onChange={value => {
                  const index = items.findIndex(item => {
                    return item.id === value;
                  });

                  if (index !== -1) {
                    select(index);
                  }
                }}
                options={items.map((item, index) => {
                  return {
                    value: item.id,
                    label: t("common:pages2", {
                      value1: String(index + 1),
                      value2: String(items.length),
                      value3: String(item.name),
                      value4: String(item.pages)
                    })
                  };
                })} />
            )}

            <button
              className="btn"
              title={t("common:removeCurrentDocument")}
              aria-label={t("common:remove3", {
                value1: String(current.name)
              })}
              disabled={busy}
              onClick={() => {
                remove();
              }}>
              <X />
            </button>
          </div>

          {children ?? (
            <Preview
              key={current.id}
              item={current}
              active={active} />
          )}
        </>
      )}
    </FileArea>
  );
}
