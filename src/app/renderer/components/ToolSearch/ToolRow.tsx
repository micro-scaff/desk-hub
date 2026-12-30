import type {
  HTMLAttributes
} from "react";

import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  Star
} from "lucide-react";

import t from "@/i18";
import type {
  TToolId
} from "@/shared/contracts/tools";

import type ISearchProps from "./ISearchPropsToolSearch";
import icons from "../../../registry/icons";
import styles from "./Matches.module.css";

interface IProps {
  id: TToolId;
  active: boolean;
  favorite: boolean;
  position: number;
  count: number;
  sortable: boolean;
  drag?: HTMLAttributes<HTMLElement>;
  select: ISearchProps["select"];
  edit: (step: -1 | 0 | 1) => void;
}

/**
 * 显示工具名称及收藏操作。
 * @param props 当前工具、收藏状态和导航回调。
 * @returns 可打开和收藏的工具行。
 */
export default function ToolRow(props: IProps): React.JSX.Element {
  const {
    id, active, favorite, position, count, sortable, drag, select, edit
  } = props;

  const name = t(`tools:${id}`);

  const Icon = icons[id];

  const label = t(favorite ? "common:unfavoriteTool" : "common:favoriteTool", {
    value1: name
  });

  return (
    <div
      {...drag}
      className={styles.row}
      data-row
      data-current={active}>
      {sortable && (
        <GripVertical
          className={styles.grip}
          aria-hidden />
      )}

      <button
        data-open
        className={styles.open}
        aria-current={active ? "page" : undefined}
        onClick={() => {
          return select(id);
        }}>
        <Icon
          size={17}
          aria-hidden />

        {name}
      </button>

      {sortable && (
        <>
          <button
            title={t("common:moveUp")}
            aria-label={t("common:moveUp2", {
              value1: String(name)
            })}
            disabled={position === 0}
            onClick={() => {
              return edit(-1);
            }}>
            <ArrowUp
              size={16}
              aria-hidden />
          </button>

          <button
            title={t("common:moveDown")}
            aria-label={t("common:moveDown2", {
              value1: String(name)
            })}
            disabled={position === count - 1}
            onClick={() => {
              return edit(1);
            }}>
            <ArrowDown
              size={16}
              aria-hidden />
          </button>
        </>
      )}

      <button
        data-star
        className={styles.star}
        title={label}
        aria-label={label}
        aria-pressed={favorite}
        onClick={() => {
          return edit(0);
        }}>
        <Star
          size={16}
          fill={favorite ? "currentColor" : "none"}
          aria-hidden />
      </button>
    </div>
  );
}
