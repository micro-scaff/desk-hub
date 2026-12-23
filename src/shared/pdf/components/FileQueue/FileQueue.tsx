import {
  useState
} from "react";
import type {
  JSX,
  ReactNode
} from "react";

import t from "@/i18";
import {
  FileArea
} from "@/shared/components";
import {
  useImagePaste
} from "@/shared/hooks/useImagePaste";

import type {
  usePdfJob
} from "../../hooks";
import PagePreview from "../PagePreview/PagePreview";
import FileRow from "../FileRow/FileRow";
import styles from "./FileQueue.module.css";

interface IQueueProps {
  active: boolean;
  job: ReturnType<typeof usePdfJob>;
  children?: ReactNode;
}

export default function FileQueue({
  active, job, children
}: IQueueProps): JSX.Element {
  const {
    items, add, busy, update, setError
  } = job;

  const [
    selected,
    setSelected
  ] = useState("");

  const merging = job.input === "pdfs";

  const current = items.find(item => {
    return item.id === selected;
  }) ?? items[0];

  if (merging && current && current.id !== selected) {
    setSelected(current.id);
  }

  const images = job.input === "images";

  const multiple = job.input !== "pdf";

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

  const hint = images ? t("common:supportsPNGJPGAndWebP") : (t((multiple) ? "common:addAtLeastTwoPDFsReorderingIsSupported" : "common:processOnePDFAtATimeFilesAre"));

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
            data-merging={merging}
            data-multiple={multiple}>
            {items.map((item, index) => {
              return (
                <FileRow
                  key={item.id}
                  select={merging ? setSelected : undefined}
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
              item={current}
              rotation={job} />
          )}

          {children}
        </>
      )}
    </FileArea>
  );
}
