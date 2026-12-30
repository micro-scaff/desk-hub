import type {
  JSX,
  ReactNode
} from "react";

import t from "@/i18";
import DocumentFiles from "@/shared/office/components/DocumentFiles/DocumentFiles";
import {
  FileArea
} from "@/shared/components";

import type {
  TPdfJob
} from "../../types";
import PagePreview from "../PagePreview/PagePreview";
import FileRow from "../FileRow/FileRow";
import styles from "./FileQueue.module.css";

interface IQueueProps {
  active: boolean;
  job: TPdfJob;
  children?: ReactNode;
}

/**
 * 共享 PDF 的文档切换器，合并和图片转 PDF 使用可重排列表。
 * @param props 操作、可见性和自定义预览。
 * @returns 文件导入及预览区域。
 */
export default function FileQueue(props: IQueueProps): JSX.Element {
  const {
    active, job, children
  } = props;

  if (job.input === "pdf") {
    return (
      <DocumentFiles
        job={job.documents}
        active={active}
        ready>
        {children}
      </DocumentFiles>
    );
  }

  const {
    items, add, busy, update
  } = job;

  const images = job.input === "images";

  const documents = images ? undefined : job.documents;

  const current = images ? undefined : items.find(item => {
    return item.id === documents?.current?.id;
  }) ?? items[0];

  const hint = t(images ? "common:supportsPNGJPGAndWebP" : "common:addAtLeastTwoPDFsReorderingIsSupported");

  return (
    <FileArea
      documentType={images ? undefined : "PDF"}
      disabled={busy || !active}
      onFiles={add}
      paste={images ? job.paste : undefined}
      multiple
      hint={hint}
      clear={items.length > 1 ? () => {
        update([]);
      } : undefined}>
      {items.length > 0 && (
        <>
          <ol
            className={styles.list}
            data-merging={!images}>
            {items.map((item, index) => {
              return (
                <FileRow
                  key={item.id}
                  select={documents?.select}
                  active={item === current}
                  index={index}
                  items={items}
                  busy={busy}
                  update={update} />
              );
            })}
          </ol>

          {current && !images && (
            <PagePreview
              key={current.id}
              active={active}
              item={current}
              rotation={job} />
          )}
        </>
      )}
    </FileArea>
  );
}
