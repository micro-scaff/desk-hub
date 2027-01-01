/**
 * 将打开工具、排序、星标和启停分成独立的操作区。
 */
import type {
  HTMLAttributes
} from "react";

import {
  ArrowDown,
  ArrowUp,
  GripVertical
} from "lucide-react";

import t from "@/i18";
import type {
  TToolId
} from "@/shared/contracts/tools";

import FavoriteButton from "../../favorites/FavoriteButton";
import type {
  useFavoriteActions
} from "../../favorites";
import type IToolSettingsProps from "./IToolSettingsProps";
import styles from "./ToolOption.module.css";

interface IProps extends IToolSettingsProps {
  id: TToolId;
  index: number;
  count: number;
  drag?: HTMLAttributes<HTMLElement>;
  edit: ReturnType<typeof useFavoriteActions>["edit"];
}

/**
 * 展示单个工具。停用时仍可编辑收藏，但不能打开工具或参与侧栏排序。
 * @param props 工具编号、当前状态、排序位置和操作回调。
 * @returns 包含工具名称和管理控件的一行。
 */
export default function ToolOption(props: IProps): React.JSX.Element {
  const {
    tools, enabled, onChange, busy, id, index, count, drag, edit
  } = props;

  const name = t(`tools:${id}`);

  const Icon = tools.icons[id];

  return (
    <div
      {...drag}
      className={styles.option}
      data-option={id}>
      {drag && (
        <GripVertical
          className={styles.grip}
          size={16}
          aria-hidden />
      )}

      <button
        className={styles.open}
        type="button"
        disabled={enabled[id] === false}
        onClick={() => {
          tools.open(id);
        }}>
        <Icon
          size={18}
          aria-hidden />

        {name}
      </button>

      {drag && (
        <>
          <button
            type="button"
            title={t("common:moveUp")}
            aria-label={t("common:moveUp2", {
              value1: name
            })}
            disabled={index === 0}
            onClick={() => {
              edit(id, -1);
            }}>
            <ArrowUp
              size={16}
              aria-hidden />
          </button>

          <button
            type="button"
            title={t("common:moveDown")}
            aria-label={t("common:moveDown2", {
              value1: name
            })}
            disabled={index === count - 1}
            onClick={() => {
              edit(id, 1);
            }}>
            <ArrowDown
              size={16}
              aria-hidden />
          </button>
        </>
      )}

      <FavoriteButton
        id={id}
        className={styles.star}
        favorite={tools.favoriteState.favorites.includes(id)}
        onClick={() => {
          edit(id);
        }} />

      <input
        type="checkbox"
        role="switch"
        aria-label={name}
        aria-disabled={busy}
        checked={enabled[id]}
        onChange={event => {
          if (!busy) {
            void onChange({
              enabled: {
                ...enabled,
                [id]: event.currentTarget.checked
              }
            });
          }
        }} />
    </div>
  );
}
