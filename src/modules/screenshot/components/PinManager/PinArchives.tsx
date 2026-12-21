import type {
  JSX
} from "react";

import type IPinPanel from "../../types/IPinPanel";
import type TPinManage from "../../types/TPinManage";
import PinConfirm from "./PinConfirm";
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

            <PinConfirm
              label="删除存档"
              message={`删除存档「${name}」？当前贴图不受影响。`}
              confirm="确认删除"
              apply={() => {
                manage({
                  kind: "forget",
                  confirmed: true,
                  id
                });
              }} />
          </div>
        );
      })}
    </details>
  );
}
