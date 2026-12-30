import type {
  JSX
} from "react";

import i18next from "i18next";

import t from "@/i18";

import type IPinPanel from "../../types/IPinPanel";
import type TPinManage from "../../types/TPinManage";
import PinConfirm from "./PinConfirm";
import styles from "./PinManager.module.css";

interface IProps {
  items: IPinPanel["archives"];
  manage: (action: TPinManage) => void;
}

/**
 * 展示本机保存的贴图存档，提供恢复与删除操作。
 * @param props 存档摘要和管理操作。
 * @param props.items 可恢复的存档条目。
 * @param props.manage 将存档操作提交到主进程。
 * @returns 可展开的本地存档列表。
 */
export default function PinArchives({
  items, manage
}: IProps): JSX.Element {
  return (
    <details>
      <summary>
        {t("screenshot:localArchive")}
        {items.length}
      </summary>

      <p>
        {t("screenshot:onlySaveGroupStoresImagesCardTextAnd")}
      </p>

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
                {new Date(saved).toLocaleString(i18next.language ?? "zh-CN")}
              </small>
            )}

            <button
              onClick={() => {
                manage({
                  kind: "restore",
                  id
                });
              }}>
              {t("screenshot:restoreAsNewGroup")}
            </button>

            <PinConfirm
              label={t("screenshot:deleteArchive")}
              message={t("screenshot:deleteArchiveCurrentPinsAreUnaffected", {
                value1: String(name)
              })}
              confirm={t("screenshot:confirmDeletion")}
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
