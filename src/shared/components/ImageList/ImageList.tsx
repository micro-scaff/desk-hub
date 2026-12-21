import type {
  ReactElement,
  ReactNode
} from "react";

import {
  ArrowDown,
  ArrowUp,
  X
} from "lucide-react";

import type useCollection from "../../hooks/useCollection";
import styles from "./ImageList.module.css";

interface IListProps {
  queue: ReturnType<typeof useCollection>;
  label?: (index: number) => string;
  action?: (id: string, label: string) => ReactNode;
  preview?: boolean;
}

export default function ImageList({
  queue, label, action, preview = false
}: IListProps): ReactElement {
  const {
    items, select, selected, reorder, remove
  } = queue;

  return (
    <div className={styles.list}>
      {items.map(({
        id, name
      }, i) => {
        const prefix = label?.(i) ?? String(i + 1);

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

            {action?.(id, prefix)}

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
