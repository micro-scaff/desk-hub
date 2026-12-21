import type {
  JSX
} from "react";

import {
  Files,
  X
} from "lucide-react";

import {
  FileArea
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
      hint={`支持 ${types}，单份不超过 100 MB`}
      clear={items.length > 1 ? () => {
        remove(true);
      } : undefined}>
      {current && (
        <>
          <div className={styles.row}>
            <Files size={18} />

            <select
              title={current.name}
              aria-label="预览文档"
              disabled={busy}
              value={current.id}
              onChange={event => {
                select(event.target.selectedIndex);
              }}>
              {items.map((item, index) => {
                return (
                  <option
                    key={item.id}
                    value={item.id}>
                    {`${index + 1} / ${items.length} · ${item.name}（${item.pages} 页）`}
                  </option>
                );
              })}
            </select>

            <button
              className="btn"
              title="移除当前文档"
              aria-label={`移除 ${current.name}`}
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
