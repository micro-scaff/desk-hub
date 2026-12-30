import type {
  JSX,
  ReactNode
} from "react";

import t from "@/i18";
import DocumentFiles from "@/shared/office/components/DocumentFiles/DocumentFiles";
import {
  FileArea
} from "@/shared/components";
import {
  useImagePaste
} from "@/shared/hooks/useImagePaste";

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

  const {
    items, add, busy, update, setError
  } = job;

  const documents = job.input === "images" ? undefined : job.documents;

  const merging = job.input === "pdfs";

  const current = items.find(item => {
    return item.id === documents?.current?.id;
  }) ?? items[0];

  function select(id: string): void {
    documents?.select(items.findIndex(item => {
      return item.id === id;
    }));
  }

  const images = job.input === "images";

  const {
    paste
  } = useImagePaste(active && images && !busy, ({
    blob, name
  }) => {
    void add([
      new File([
        blob
      ], name, {
        type: blob.type
      })
    ]);
  }, setError);

  if (job.input === "pdf") {
    return (
      <DocumentFiles
        job={job.documents}
        active={active}
        source="PDF"
        ready>
        {children}
      </DocumentFiles>
    );
  }

  const hint = t(images ? "common:supportsPNGJPGAndWebP" : "common:addAtLeastTwoPDFsReorderingIsSupported");

  return (
    <FileArea
      documentType={images ? undefined : "PDF"}
      disabled={busy || !active}
      onFiles={add}
      paste={images ? paste : undefined}
      multiple
      hint={hint}
      clear={items.length > 1 ? () => {
        update([]);
      } : undefined}>
      {items.length > 0 && (
        <>
          <ol
            className={styles.list}
            data-merging={merging}>
            {items.map((item, index) => {
              return (
                <FileRow
                  key={item.id}
                  select={merging ? select : undefined}
                  active={merging && item === current}
                  index={index}
                  images={images}
                  items={items}
                  busy={busy}
                  update={update} />
              );
            })}
          </ol>

          {merging && (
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
