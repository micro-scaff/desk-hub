import type {
  ReactElement
} from "react";

import {
  ArrowDown,
  ArrowUp,
  RotateCw,
  X
} from "lucide-react";

import type {
  useCollection
} from "../../hooks";
import styles from "./ImageList.module.css";

interface IListProps {
  queue: ReturnType<typeof useCollection>;
  cards: boolean;
  preview: boolean;
}

export default function ImageList({
  queue, cards, preview
}: IListProps): ReactElement {
  const {
    items, select, selected, rotate, reorder, remove
  } = queue;

  return (
    <div className={styles.list}>
      {items.map(({
        id, name
      }, i) => {
        const prefix = cards ? (i === 0 ? "正面" : "背面") : String(i + 1);

        return (
          <div
            className={styles.row}
            key={id}
            data-active={preview && selected === i}>
            <button
              type="button"
              className={styles.name}
              disabled={!preview}
              onClick={() => {
                select(i);
              }}
              title={name}>
              {`${prefix} · ${name}`}
            </button>

            {cards && (
              <button
                type="button"
                title="顺时针旋转"
                aria-label={`旋转${prefix}`}
                onClick={() => {
                  rotate(i);
                }}>
                <RotateCw />
              </button>
            )}

            <button
              type="button"
              title="上移"
              disabled={i === 0}
              aria-label={`上移${name}`}
              onClick={() => {
                reorder(i, -1);
              }}>
              <ArrowUp />
            </button>

            <button
              type="button"
              title="下移"
              disabled={i === items.length - 1}
              aria-label={`下移${name}`}
              onClick={() => {
                reorder(i, 1);
              }}>
              <ArrowDown />
            </button>

            <button
              type="button"
              title="移除"
              aria-label={`移除${name}`}
              onClick={() => {
                remove(i);
              }}>
              <X />
            </button>
          </div>
        );
      })}
    </div>
  );
}
