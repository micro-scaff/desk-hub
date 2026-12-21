import {
  useState
} from "react";
import type {
  JSX
} from "react";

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
            disabled={!count}
            maxLength={40}
            placeholder={count ? "输入组名" : "请先选择贴图"}
            value={name}
            onChange={event => {
              setName(event.target.value);
            }} />

          <button
            type="submit"
            disabled={!count || !name.trim()}>
            选中项建组
          </button>
        </form>
      </div>

      {Boolean(count) && (
        <div className={styles.row}>
          <PinMove manage={manage} />

          <Select
            label="批量调整不透明度"
            value=""
            options={[
              {
                value: "",
                label: "不透明度",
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

          <PinConfirm
            key={ids.join(",")}
            label="关闭选中"
            message={`关闭选中的 ${count} 张贴图？未保存的内容将丢失。`}
            confirm="确认关闭"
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
