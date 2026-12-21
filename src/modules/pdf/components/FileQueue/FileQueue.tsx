import type {
  JSX,
  ReactNode
} from "react";

import {
  FileArea
} from "@/shared/components";
import {
  useImagePaste
} from "@/shared/hooks/useImagePaste";

import type {
  usePdfJob
} from "../../hooks";
import type {
  TPdfMode
} from "../../types";
import FileRow from "../FileRow/FileRow";
import styles from "./FileQueue.module.css";

interface IQueueProps {
  mode: TPdfMode;
  active: boolean;
  job: ReturnType<typeof usePdfJob>;
  children?: ReactNode;
}

export default function FileQueue({
  active, mode, job, children
}: IQueueProps): JSX.Element {
  const {
    items, add, busy, update, setError
  } = job;

  const images = mode === "images-pdf";

  const multiple = images || mode === "pdf-merge";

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

  const hint = images ? "支持 PNG、JPG 和 WebP" : (multiple ? "至少添加两份 PDF，可调整顺序" : "一次处理一份 PDF，文件仅在本机读取");

  return (
    <FileArea
      documentType={images ? undefined : "PDF"}
      disabled={busy || !active}
      onFiles={add}
      paste={images ? paste : undefined}
      multiple={multiple}
      hint={hint}
      clear={items.length > 1 ? () => {
        update([]);
      } : undefined}>
      {items.length > 0 && (
        <>
          <ol
            className={styles.list}
            data-multiple={multiple}>
            {items.map((item, index) => {
              return (
                <FileRow
                  key={item.id}
                  index={index}
                  images={images}
                  items={items}
                  busy={busy}
                  update={update} />
              );
            })}
          </ol>

          {children}
        </>
      )}
    </FileArea>
  );
}
