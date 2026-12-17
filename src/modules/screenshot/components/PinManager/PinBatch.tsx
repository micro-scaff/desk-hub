import {
  useState
} from "react";
import type {
  JSX
} from "react";

import type IPinPanel from "../../types/IPinPanel";
import type TPinManage from "../../types/TPinManage";
import PinMove from "./PinMove";
import styles from "./PinManager.module.css";

interface IProps {
  data: IPinPanel;
  manage: (action: TPinManage) => void;
}

export default function PinBatch({
  data, manage
}: IProps): JSX.Element {
  const [
    name,
    setName
  ] = useState("");

  const count = data.pins.filter(item => {
    return item.selected;
  }).length;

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
          {full && count ? "取消全选" : "全选"}
        </button>

        <span>
          {`${count} / ${data.pins.length} 张`}
        </span>

        <button
          aria-pressed={data.solo}
          disabled={!count}
          onClick={() => {
            manage({
              kind: "solo"
            });
          }}>
          {data.solo ? "退出 Solo" : "Solo"}
        </button>

        <select
          aria-label="移到组"
          disabled={!count}
          value="choose"
          onChange={event => {
            manage({
              kind: "assign",
              group: event.target.value.slice(1)
            });
          }}>
          <option
            value="choose"
            disabled>
            移到组…
          </option>

          {[
            ...data.groups,
            ""
          ].map(group => {
            return (
              <option
                key={group}
                value={`-${group}`}>
                {group || "未分组"}
              </option>
            );
          })}
        </select>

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
            aria-label="新组名"
            maxLength={40}
            placeholder="输入组名"
            value={name}
            onChange={event => {
              setName(event.target.value);
            }} />

          <button
            type="submit"
            disabled={!name.trim()}>
            {count ? "选中项建组" : "新建组"}
          </button>
        </form>
      </div>

      {Boolean(count) && (
        <div className={styles.row}>
          <PinMove manage={manage} />

          <select
            aria-label="批量调整不透明度"
            value=""
            onChange={event => {
              manage({
                kind: "opacity",
                value: Number(event.target.value)
              });
            }}>
            <option
              value=""
              disabled>
              不透明度
            </option>

            {[
              20,
              40,
              60,
              80,
              100
            ].map(value => {
              return (
                <option
                  key={value}
                  value={value / 100}>
                  {value}
%
                </option>
              );
            })}
          </select>

          <button
            onClick={() => {
              manage({
                kind: "visible",
                visible: true
              });
            }}>
            显示
          </button>

          <button
            onClick={() => {
              manage({
                kind: "visible",
                visible: false
              });
            }}>
            隐藏
          </button>

          <button
            className={styles.danger}
            onClick={() => {
              manage({
                kind: "close"
              });
            }}>
            关闭选中
          </button>
        </div>
      )}
    </>
  );
}
