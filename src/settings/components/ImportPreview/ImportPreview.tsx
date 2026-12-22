import * as React from "react";

import {
  FileSpreadsheet,
  ShieldCheck
} from "lucide-react";

import t from "@/i18";
import type {
  TTransferKey
} from "@/shared/contracts/transfer";

import transferLabel from "./transferLabel";
import type IPreviewProps from "./IPreviewProps";
import styles from "./ImportPreview.module.css";

export default function ImportPreview({
  file, applying, apply, cancel
}: IPreviewProps): React.JSX.Element {
  const changes = file.items.filter(item => {
    return item.total > 0 && item.added + item.updated > 0;
  }).map(item => {
    return item.key;
  });

  const [
    selected,
    setSelected
  ] = React.useState(changes);

  function toggle(key: TTransferKey): void {
    setSelected(selected.includes(key) ? selected.filter(id => {
      return key !== id;
    }) : [
      ...selected,
      key
    ]);
  }

  return (
    <section
      aria-labelledby="import-title"
      onKeyDown={event => {
        if (event.key !== "Escape" || event.nativeEvent.isComposing || applying) {
          return;
        }

        event.preventDefault();
        cancel();
      }}>
      <h2 id="import-title">
        <FileSpreadsheet
          size={18}
          aria-hidden />

        {t("common:importPreview")}
      </h2>

      <div className={styles.preview}>
        <p className={styles.file}>
          {file.name}
        </p>

        <table aria-label={t("common:selectDataToImport")}>
          <thead>
            <tr>
              <th scope="col">
                {t("common:dataCategory")}
              </th>

              <th scope="col">
                {t("common:total")}
              </th>

              <th scope="col">
                {t("common:added")}
              </th>

              <th scope="col">
                {t("common:updated")}
              </th>

              <th scope="col">
                {t("common:unchanged")}
              </th>
            </tr>
          </thead>

          <tbody>
            {file.items.map(({
              key, total, added, updated
            }) => {
              const enabled = changes.includes(key);

              return (
                <tr
                  key={key}
                  data-enabled={enabled && !applying}>
                  <th scope="row">
                    <label>
                      <input
                        type="checkbox"
                        disabled={!enabled || applying}
                        checked={selected.includes(key)}
                        onChange={() => {
                          toggle(key);
                        }} />

                      {transferLabel(key)}
                    </label>
                  </th>

                  <td>
                    {total}
                  </td>

                  <td>
                    {added}
                  </td>

                  <td>
                    {updated}
                  </td>

                  <td>
                    {total - added - updated}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className={styles.notes}>
          {changes.length === 0 ? (
            <p>
              {t("common:noDataToAddOrUpdate")}
            </p>
          ) : (
            <>
              <p>
                {t("common:tasksEventsAndNotesAreMergedByID")}
              </p>

              <p>
                {t("common:selectedSettingsAndPetDataReplaceTheirLocal")}
              </p>
            </>
          )}

          {file.shortcutKept && selected.includes("settings") && (
            <p>
              {t("common:shortcutsUnsupportedOnThisPlatformRetainTheirLocal")}
            </p>
          )}

          {changes.length > 0 && (
            <p className={styles.backup}>
              <ShieldCheck
                size={16}
                aria-hidden />

              {t("common:localDataIsBackedUpBeforeImportOnly")}
            </p>
          )}
        </div>

        <footer>
          {changes.length > 0 && (
            <span role="status">
              {applying ? t("common:importing") : t("common:dataCategoriesSelected", {
                value1: String(selected.length)
              })}
            </span>
          )}

          <button
            className="btn"
            autoFocus
            disabled={applying}
            onClick={cancel}>
            {t((changes.length === 0) ? "common:close" : "common:cancel")}
          </button>

          {changes.length > 0 && (
            <button
              className="btn primary"
              disabled={applying || selected.length === 0}
              onClick={() => {
                return apply(selected);
              }}>
              {t("common:confirmImport")}
            </button>
          )}
        </footer>
      </div>
    </section>
  );
}
