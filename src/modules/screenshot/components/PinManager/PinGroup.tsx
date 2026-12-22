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

import t from "@/i18";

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
              aria-label={t("screenshot:groupName", {
                value1: String(group)
              })}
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
              {t("screenshot:rename")}
            </button>

            <button
              title={t("screenshot:moveGroupUp")}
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
              title={t("screenshot:moveGroupDown")}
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
          <strong>
            {t("screenshot:ungrouped")}
          </strong>
        )}

        <span>
          {items.length}
          {" "}
          {t("screenshot:images2")}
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
          {t((hidden) ? "screenshot:show" : "screenshot:hide")}
        </button>

        {group && (
          <>
            <button
              disabled={items.length === 0}
              title={t("screenshot:saveImagesCardContentAndWindowPositionsLocally")}
              onClick={() => {
                manage({
                  kind: "archive",
                  group
                });
              }}>
              {t("screenshot:saveGroup")}
            </button>

            <button
              onClick={() => {
                manage({
                  kind: "dissolve",
                  group
                });
              }}>
              {t("screenshot:ungroup")}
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
              {t("screenshot:locate")}
            </button>
          </div>
        );
      })}
    </section>
  );
}
