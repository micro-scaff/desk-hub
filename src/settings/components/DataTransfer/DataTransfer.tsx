import {
  useEffect,
  useRef,
  useState
} from "react";

import {
  CircleAlert,
  CircleCheck,
  Database,
  FileInput,
  FileOutput
} from "lucide-react";

import type {
  IImportPreview,
  TTransferKey
} from "@/shared/contracts/transfer";
import {
  describeError
} from "@/shared/utils/image";

import settings from "../../Settings.module.css";
import ImportPreview from "../ImportPreview/ImportPreview";
import styles from "./DataTransfer.module.css";

export default function DataTransfer({
  busy
}: { busy: boolean }): React.JSX.Element {
  const importRef = useRef<HTMLButtonElement>(null);

  const tokenRef = useRef<string | null>(null);

  const [
    preview,
    setPreview
  ] = useState<IImportPreview | null>(null);

  const [
    pending,
    setPending
  ] = useState<"export" | "preview" | "apply">();

  const [
    notice,
    setNotice
  ] = useState<{
    text: string;
    error?: boolean;
  }>();

  const disabled = busy || Boolean(pending);

  const Icon = notice?.error ? CircleAlert : CircleCheck;

  // 从托盘跳转离开设置页时，释放尚未提交的预览。提交后令牌由主进程消费。
  function release(): void {
    if (!tokenRef.current) {
      return;
    }

    window.deskHub.transfer.cancel(tokenRef.current);
    tokenRef.current = null;
  }

  useEffect(() => {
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
        if (await window.deskHub.transfer.exportCsv()) {
          setNotice({
            text: "CSV 文件已导出。"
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

  async function apply(keys: TTransferKey[]): Promise<void> {
    if (disabled || !preview || !tokenRef.current || keys.length === 0) {
      return;
    }

    tokenRef.current = null;
    setPending("apply");

    try {
      await window.deskHub.transfer.apply(preview.token, keys);
      setNotice({
        text: `已导入 ${keys.length} 类数据，并备份了导入前的本机数据。`
      });
    } catch (error) {
      fail(error);
    } finally {
      setPreview(null);
      setPending(undefined);
    }
  }

  return (
    <section>
      <h2>
        <Database
          size={18}
          aria-hidden />
        数据迁移
      </h2>

      <div className={settings.group}>
        <div className={settings.row}>
          <span>
            <span>待办、日程、便签、设置和桌面宠物</span>
            <small>仅迁移已保存的数据。CSV 为明文，最大 32 MB，请妥善保管。</small>
          </span>

          <div className={styles.actions}>
            <button
              className="btn"
              aria-disabled={disabled}
              onClick={() => {
                return choose("export");
              }}>
              <FileOutput aria-hidden />
              {pending === "export" ? "正在导出…" : "导出 CSV"}
            </button>

            <button
              ref={importRef}
              className="btn"
              aria-disabled={disabled}
              aria-haspopup="dialog"
              onClick={() => {
                return choose("preview");
              }}>
              <FileInput aria-hidden />
              {pending === "preview" ? "正在读取…" : "导入 CSV"}
            </button>
          </div>
        </div>

        {notice && (
          <p
            role={notice.error ? "alert" : "status"}
            className={styles.notice}>
            <Icon
              size={16}
              aria-hidden />

            {notice.text}
          </p>
        )}
      </div>

      {preview && (
        <ImportPreview
          file={preview}
          applying={pending === "apply"}
          apply={apply}
          cancel={() => {
            release();
            setPreview(null);
          }} />
      )}
    </section>
  );
}
