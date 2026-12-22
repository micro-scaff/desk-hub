import {
  useEffect,
  useRef
} from "react";
import type {
  JSX
} from "react";

import {
  ArrowDown,
  ArrowUp,
  FileText,
  X
} from "lucide-react";

import t from "@/i18";

import type {
  IQueueItem
} from "../../types";
import styles from "./FileRow.module.css";

interface IRowProps {
  items: IQueueItem[];
  index: number;
  images: boolean;
  busy: boolean;
  update: (items: IQueueItem[]) => void;
}

export default function FileRow({
  items, index, images, busy, update
}: IRowProps): JSX.Element {
  const {
    file, pages
  } = items[index];

  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (!images || !ref.current) {
      return;
    }

    const url = URL.createObjectURL(file);

    ref.current.src = url;

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [
    file,
    images
  ]);

  function move(offset: number): void {
    const copy = [
      ...items
    ];

    const [
      picked
    ] = copy.splice(index, 1);

    copy.splice(index + offset, 0, picked);
    update(copy);
  }

  return (
    <li className={styles.row}>
      <span>
        {index + 1}
      </span>

      {images ? (
        <img
          ref={ref}
          alt="" />
      ) : <FileText size={28} />}

      <div>
        <strong title={file.name}>
          {file.name}
        </strong>

        <small>
          {`${images ? "" : t("common:pages3", {
            value1: String(pages)
          })}${Math.ceil(file.size / 1024)} KB`}
        </small>
      </div>

      {items.length > 1 && (
        <>
          <button
            title={t("common:moveUp")}
            aria-label={t("common:moveUp3", {
              value1: String(file.name)
            })}
            disabled={busy || index === 0}
            onClick={() => {
              return move(-1);
            }}>
            <ArrowUp />
          </button>

          <button
            title={t("common:moveDown")}
            aria-label={t("common:moveDown3", {
              value1: String(file.name)
            })}
            disabled={busy || index === items.length - 1}
            onClick={() => {
              return move(1);
            }}>
            <ArrowDown />
          </button>
        </>
      )}

      <button
        title={t("common:remove")}
        aria-label={t("common:remove3", {
          value1: String(file.name)
        })}
        disabled={busy}
        onClick={() => {
          return update(items.toSpliced(index, 1));
        }}>
        <X />
      </button>
    </li>
  );
}
