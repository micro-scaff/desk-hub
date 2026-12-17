import type {
  JSX
} from "react";

import type IPinPanel from "../../types/IPinPanel";
import type TPinManage from "../../types/TPinManage";
import styles from "./PinManager.module.css";

interface IProps {
  items: IPinPanel["archives"];
  manage: (action: TPinManage) => void;
}

export default function PinArchives({
  items, manage
}: IProps): JSX.Element {
  return (
    <details>
      <summary>
本机存档 ·
        {items.length}
      </summary>

      <p>仅点击「保存组」时，才在本机保存成图、卡片正文与窗口布局。退出时未保存的贴图会关闭。</p>

      {items.map(({
        id, name, saved
      }) => {
        return (
          <div
            className={styles.row}
            key={id}>
            <strong>
              {name}
            </strong>

            {saved > 0 && (
              <small>
                {new Date(saved).toLocaleString("zh-CN")}
              </small>
            )}

            <button
              onClick={() => {
                manage({
                  kind: "restore",
                  id
                });
              }}>
              恢复为新组
            </button>

            <button
              className={styles.danger}
              onClick={() => {
                manage({
                  kind: "forget",
                  id
                });
              }}>
              删除存档
            </button>
          </div>
        );
      })}
    </details>
  );
}
