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
