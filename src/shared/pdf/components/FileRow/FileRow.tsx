import type {
  JSX
} from "react";

import {
  ArrowDown,
  ArrowUp,
  FileText,
  X
} from "lucide-react";

import ImageThumbnail from "@/shared/components/ImageRotation/ImageThumbnail";
import ImageRotation from "@/shared/components/ImageRotation/ImageRotation";
import rotateItems from "@/shared/utils/image/rotateItems";
import t from "@/i18";

import type {
  IQueueItem
} from "../../types";
import styles from "./FileRow.module.css";

interface IRowProps {
  items: IQueueItem[];
  index: number;
  images: boolean;
  select?: (id: string) => void;
  active: boolean;
  busy: boolean;
  update: (items: IQueueItem[]) => void;
}

export default function FileRow({
  items, index, images, busy, update, select, active
}: IRowProps): JSX.Element {
  const {
    file, pages, turns = 0, id
  } = items[index];

  const rotated = Object.keys(items[index].pageTurns ?? {}).length;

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
    <li
      className={styles.row}
      data-selected={active}>
      <span>
        {index + 1}
      </span>

      {images ? (
        <ImageThumbnail
          blob={file}
          turns={turns} />
      ) : <FileText size={28} />}

      <div>
        {select ? (
          <button
            type="button"
            className={styles.pick}
            aria-pressed={active}
            disabled={busy}
            title={file.name}
            onClick={() => {
              select(id);
            }}>
            <strong>
              {file.name}
            </strong>
          </button>
        ) : (
          <strong title={file.name}>
            {file.name}
          </strong>
        )}

        <small>
          {`${images ? "" : t("common:pages3", {
            value1: String(pages)
          })}${Math.ceil(file.size / 1024)} KB`}

          {select && rotated > 0 && ` · ${t("common:rotatedPages", {
            count: rotated
          })}`}
        </small>
      </div>

      {images && (
        <ImageRotation
          label={file.name}
          disabled={busy}
          onRotate={step => {
            update(rotateItems(items, step, id));
          }} />
      )}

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
