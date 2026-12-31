import * as React from "react";

import {
  Database,
  FileInput,
  FileOutput
} from "lucide-react";

import t from "@/i18";
import type * as Transfer from "@/shared/contracts/transfer";
import {
  describeError
} from "@/shared/utils/image";

import type ITransferNotice from "./ITransferNotice";
import settings from "../../Settings.module.css";
import TransferNotice from "./TransferNotice";
import ImageResources from "./ImageResources";
import ImportPreview from "../ImportPreview/ImportPreview";
import Reset from "../Reset/Reset";
import styles from "./DataTransfer.module.css";

/**
 * 管理数据迁移与重置，离开设置时释放未提交的预览。
 * @param props 迁移操作的可用状态。
 * @param props.busy 其他设置是否正在保存。
 * @returns 数据管理操作区或导入预览。
 */
export default function DataTransfer({
  busy
}: { busy: boolean }): React.JSX.Element {
  const importRef = React.useRef<HTMLButtonElement>(null);

  const tokenRef = React.useRef<string | null>(null);

  const [
    preview,
    setPreview
  ] = React.useState<Transfer.IImportPreview | null>(null);

  const [
    pending,
    setPending
  ] = React.useState<"export" | "preview" | "apply">();

  const [
    notice,
    setNotice
  ] = React.useState<ITransferNotice>();

  const disabled = busy || Boolean(pending);

  // 从托盘跳转离开设置页时，释放尚未提交的预览。提交后令牌由主进程消费。
  function release(): void {
    if (!tokenRef.current) {
      return;
    }

    window.deskHub.transfer.cancel(tokenRef.current);
    tokenRef.current = null;
  }

  React.useEffect(() => {
    return release;
  }, []);

  function fail(error: unknown): void {
    setNotice({
      error: true,
      text: describeError(error)
    });
  }

  async function choose(action: "export" | "preview"): Promise<void> {
    if (disabled || preview) {
      return;
    }

    setNotice(undefined);
    setPending(action);

    try {
      if (action === "export") {
        if (await window.deskHub.transfer.exportExcel()) {
          setNotice({
            text: t("common:excelFileExported")
          });
        }

        return;
      }

      const file = await window.deskHub.transfer.preview();

      tokenRef.current = file?.token ?? null;

      if (importRef.current) {
        setPreview(file);
      } else {
        release();
      }
    } catch (error) {
      fail(error);
    } finally {
      setPending(undefined);
    }
  }

  async function apply(keys: Transfer.TTransferKey[]): Promise<void> {
    if (disabled || !preview || !tokenRef.current || keys.length === 0) {
      return;
    }

    tokenRef.current = null;
    setPending("apply");

    try {
      await window.deskHub.transfer.apply(preview.token, keys);
      setNotice({
        text: t("common:importedDataCategoriesAndBackedUpLocalData", {
          value1: String(keys.length)
        })
      });
    } catch (error) {
      fail(error);
    } finally {
      finish();
      setPending(undefined);
    }
  }

  function finish(): void {
    release();
    setPreview(null);
    requestAnimationFrame(() => {
      importRef.current?.focus();
    });
  }

  return preview ? (
    <ImportPreview
      file={preview}
      applying={pending === "apply"}
      apply={apply}
      cancel={finish} />
  ) : (
    <section className={styles.panel}>
      <h2>
        <Database
          size={18}
          aria-hidden />

        {t("common:dataMigration")}
      </h2>

      <div className={settings.group}>
        <div className={settings.row}>
          <span>
            <span>
              {t("common:tasksEventsStickyNotesSettingsAndDesktopPets")}
            </span>

            <small>
              {t("common:onlySavedDataIsMigratedExcelIsUnencrypted")}
            </small>
          </span>

          <div className={styles.actions}>
            <button
              className="btn"
              aria-disabled={disabled}
              onClick={() => {
                return choose("export");
              }}>
              <FileOutput aria-hidden />
              {t((pending === "export") ? "common:exporting" : "common:exportExcel")}
            </button>

            <button
              ref={importRef}
              className="btn"
              aria-disabled={disabled}
              onClick={() => {
                return choose("preview");
              }}>
              <FileInput aria-hidden />
              {t((pending === "preview") ? "common:reading" : "common:importExcel")}
            </button>
          </div>
        </div>

        {notice && <TransferNotice {...notice} />}
        <ImageResources disabled={disabled} />
      </div>

      <Reset disabled={disabled} />
    </section>
  );
}
