import {
  useState
} from "react";
import type {
  JSX
} from "react";

import t from "@/i18";
import {
  Select
} from "@/shared/components";

import type IPinPanel from "../../types/IPinPanel";
import type TPinManage from "../../types/TPinManage";
import PinConfirm from "./PinConfirm";
import PinMove from "./PinMove";
import styles from "./PinManager.module.css";

interface IProps {
  data: IPinPanel;
  manage: (action: TPinManage) => void;
}

/**
 * 针对已选贴图提供批量管理，关闭时核对选中的窗口编号。
 * @param props 贴图清单及管理入口。
 * @param props.data 包含选中状态和分组的管理面板快照。
 * @param props.manage 执行批量操作或更改选择。
 * @returns 贴图批量操作区。
 */
export default function PinBatch({
  data, manage
}: IProps): JSX.Element {
  const [
    name,
    setName
  ] = useState("");

  const ids = data.pins.filter(item => {
    return item.selected;
  }).map(item => {
    return item.id;
  });

  const count = ids.length;

  const full = count === data.pins.length;

  return (
    <>
      <div className={styles.row}>
        <button
          disabled={data.pins.length === 0}
          onClick={() => {
            manage({
              kind: full ? "none" : "all"
            });
          }}>
          {t((full && count) ? "screenshot:deselectAll" : "screenshot:selectAll")}
        </button>

        <span>
          {t("screenshot:images", {
            value1: String(count),
            value2: String(data.pins.length)
          })}
        </span>

        <button
          aria-pressed={data.solo}
          disabled={!count}
          onClick={() => {
            manage({
              kind: "solo"
            });
          }}>
          {data.solo ? t("screenshot:exitSolo") : "Solo"}
        </button>

        <form
          onSubmit={event => {
            event.preventDefault();
            manage({
              kind: "create",
              group: name
            });
            setName("");
          }}>
          <input
            aria-label={t("screenshot:newGroupName")}
            disabled={!count}
            maxLength={40}
            placeholder={t((count) ? "screenshot:enterGroupName" : "screenshot:selectPinsFirst")}
            value={name}
            onChange={event => {
              setName(event.target.value);
            }} />

          <button
            type="submit"
            disabled={!count || !name.trim()}>
            {t("screenshot:groupSelectedItems")}
          </button>
        </form>
      </div>

      {Boolean(count) && (
        <div className={styles.row}>
          <PinMove manage={manage} />

          <Select
            label={t("screenshot:adjustOpacityInBulk")}
            value=""
            options={[
              {
                value: "",
                label: t("screenshot:opacity"),
                disabled: true
              },
              ...Array.from({
                length: 5
              }, (_unused, i) => {
                return {
                  value: (i + 1) / 5,
                  label: `${(i + 1) * 20}%`
                };
              })
            ]}
            onChange={value => {
              manage({
                kind: "opacity",
                value: Number(value)
              });
            }} />

          <button
            onClick={() => {
              manage({
                kind: "visible",
                visible: true
              });
            }}>
            {t("screenshot:show")}
          </button>

          <button
            onClick={() => {
              manage({
                kind: "visible",
                visible: false
              });
            }}>
            {t("screenshot:hide")}
          </button>

          <PinConfirm
            key={ids.join(",")}
            label={t("screenshot:closeSelected")}
            message={t("screenshot:closeSelectedPinsUnsavedContentWillBeLost", {
              value1: String(count)
            })}
            confirm={t("screenshot:confirmClose")}
            apply={() => {
              manage({
                kind: "close",
                confirmed: true,
                ids
              });
            }} />
        </div>
      )}
    </>
  );
}
