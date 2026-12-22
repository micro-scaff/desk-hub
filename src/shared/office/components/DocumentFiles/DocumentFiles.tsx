import type {
  JSX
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
  IOfficeJob
} from "../../types";
import Preview from "../Preview/Preview";
import styles from "./DocumentFiles.module.css";

interface IFilesProps {
  job: IOfficeJob;
  ppt: boolean;
  ready: boolean;
  active: boolean;
}

export default function DocumentFiles({
  job, ppt, ready, active
}: IFilesProps): JSX.Element {
  const {
    add, items, current, remove, select, busy
  } = job;

  const types = ppt ? "PPT、PPTX" : "DOC、DOCX";

  return (
    <FileArea
      multiple
      documentType={ppt ? "PPT" : "Word"}
      disabled={!active || busy || !ready}
      onFiles={add}
      hint={t("common:supportsUpTo100MBPerFile", {
        value1: types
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

          <Preview
            key={current.id}
            item={current}
            active={active} />
        </>
      )}
    </FileArea>
  );
}
