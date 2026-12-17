import {
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Pin
} from "lucide-react";

import type IPinPanel from "../../types/IPinPanel";
import type TPinManage from "../../types/TPinManage";
import PinMove from "./PinMove";
import styles from "./PinManager.module.css";

interface IProps {
  group: string;
  items: IPinPanel["pins"];
  solo: boolean;
  manage: (action: TPinManage) => void;
}

export default function PinGroup({
  group, items, manage, solo
}: IProps): JSX.Element {
  const [
    name,
    setName
  ] = useState(group);

  const hidden = items.every(item => {
    return item.hidden;
  });

  return (
    <section className={styles.group}>
      <div className={styles.row}>
        {group ? (
          <>
            <input
              aria-label={`组名 ${group}`}
              maxLength={40}
              value={name}
              onChange={event => {
                setName(event.target.value);
              }} />

            <button
              disabled={!name.trim() || name === group}
              onClick={() => {
                manage({
                  kind: "rename",
                  group,
                  name
                });
              }}>
              改名
            </button>

            <button
              title="上移分组"
              onClick={() => {
                manage({
                  kind: "sort",
                  group,
                  step: -1
                });
              }}>
              <ArrowUp size={15} />
            </button>

            <button
              title="下移分组"
              onClick={() => {
                manage({
                  kind: "sort",
                  group,
                  step: 1
                });
              }}>
              <ArrowDown size={15} />
            </button>
          </>
        ) : (
          <strong>未分组</strong>
        )}

        <span>
          {items.length}
          {" "}
张
        </span>

        <PinMove
          group={group}
          manage={manage} />

        <button
          disabled={items.length === 0}
          onClick={() => {
            manage({
              kind: "visible",
              group,
              visible: hidden
            });
          }}>
          {hidden ? "显示" : "隐藏"}
        </button>

        {group && (
          <>
            <button
              disabled={items.length === 0}
              title="仅在本机保存成图、卡片正文与窗口位置"
              onClick={() => {
                manage({
                  kind: "archive",
                  group
                });
              }}>
              保存组
            </button>

            <button
              onClick={() => {
                manage({
                  kind: "dissolve",
                  group
                });
              }}>
              解散
            </button>
          </>
        )}
      </div>

      {items.map(({
        id, label, selected, pinned, hidden: invisible, opacity, width, height
      }) => {
        return (
          <div
            key={id}
            className={styles.item}
            data-selected={selected}>
            <label>
              <input
                type="checkbox"
                checked={selected}
                onChange={() => {
                  manage({
                    kind: "toggle",
                    id
                  });
                }} />

              <span>
                {label}
              </span>
            </label>

            {pinned && <Pin size={14} />}
            {(solo ? !selected : invisible) ? <EyeOff size={14} /> : <Eye size={14} />}

            <small>
              {`${width} × ${height} · ${Math.round(opacity * 100)}%`}
            </small>

            <button
              onClick={() => {
                manage({
                  kind: "focus",
                  id
                });
              }}>
              定位
            </button>
          </div>
        );
      })}
    </section>
  );
}
