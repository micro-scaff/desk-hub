import type {
  ReactElement
} from "react";

import {
  ArrowDown,
  ArrowUp,
  X
} from "lucide-react";

import t from "@/i18";

import type useCollection from "../../hooks/useCollection";
import ImageThumbnail from "../ImageRotation/ImageThumbnail";
import ImageRotation from "../ImageRotation/ImageRotation";
import styles from "./ImageList.module.css";

interface IListProps {
  queue: ReturnType<typeof useCollection>;
  label?: (index: number) => string;
  rotatable?: boolean;
  preview?: boolean;
}

/**
 * 按处理顺序列出图片并提供选择、排序和移除入口。
 * @param props 图片列表配置。
 * @param props.queue 图片队列及相关操作。
 * @param props.label 按索引生成条目序号的函数。
 * @param props.rotatable 是否允许逐张旋转。
 * @param props.preview 是否显示当前预览项的选中状态。
 * @returns 可调整顺序的图片列表。
 */
export default function ImageList({
  queue, label, rotatable, preview = false
}: IListProps): ReactElement {
  const {
    items, select, selected, reorder, remove
  } = queue;

  return (
    <div className={styles.list}>
      {items.map(({
        id, name, turns, blob
      }, i) => {
        const prefix = label?.(i) ?? String(i + 1);

        return (
          <div
            className={styles.row}
            key={id}
            data-rotation={rotatable}
            data-active={preview && selected === i}>
            {rotatable && (
              <ImageThumbnail
                blob={blob}
                turns={turns} />
            )}

            <button
              type="button"
              className={styles.name}
              disabled={!preview}
              onClick={() => {
                select(i);
              }}
              title={name}>
              {`${prefix}${turns ? ` · ${turns * 90}°` : ""} · ${name}`}
            </button>

            {rotatable && (
              <ImageRotation
                label={`${prefix} · ${name}`}
                onRotate={step => {
                  queue.rotate(step, id);
                }} />
            )}

            <button
              type="button"
              title={t("common:moveUp")}
              disabled={i === 0}
              aria-label={t("common:moveUp2", {
                value1: String(name)
              })}
              onClick={() => {
                reorder(i, -1);
              }}>
              <ArrowUp />
            </button>

            <button
              type="button"
              title={t("common:moveDown")}
              disabled={i === items.length - 1}
              aria-label={t("common:moveDown2", {
                value1: String(name)
              })}
              onClick={() => {
                reorder(i, 1);
              }}>
              <ArrowDown />
            </button>

            <button
              type="button"
              title={t("common:remove")}
              aria-label={t("common:remove2", {
                value1: String(name)
              })}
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
