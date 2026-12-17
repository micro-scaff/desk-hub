import {
  useLayoutEffect,
  useRef,
  useState
} from "react";
import {
  createPortal
} from "react-dom";

import {
  FileSpreadsheet,
  ShieldCheck
} from "lucide-react";

import type {
  IImportPreview,
  TTransferKey
} from "@/shared/contracts/transfer";

import styles from "./ImportPreview.module.css";

const labels: Record<TTransferKey, string> = {
  tasks: "待办事项",
  calendar: "日历日程",
  notes: "桌面便签",
  settings: "应用设置",
  pets: "桌面宠物"
};

interface IPreviewProps {
  file: IImportPreview;
  applying: boolean;
  apply: (keys: TTransferKey[]) => Promise<void>;
  cancel: () => void;
}

export default function ImportPreview({
  file, applying, apply, cancel
}: IPreviewProps): React.JSX.Element {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const changes = file.items.filter(item => {
    return item.total > 0 && item.added + item.updated > 0;
  }).map(item => {
    return item.key;
  });

  const [
    selected,
    setSelected
  ] = useState(changes);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;

    dialog?.showModal();

    return () => {
      dialog?.close();
    };
  }, []);

  function toggle(key: TTransferKey): void {
    setSelected(selected.includes(key) ? selected.filter(id => {
      return key !== id;
    }) : [
      ...selected,
      key
    ]);
  }

  return createPortal(
      <dialog
        className={styles.dialog}
        ref={dialogRef}
        aria-labelledby="import-title"
        onCancel={event => {
          event.preventDefault();

          if (!applying) {
            cancel();
          }
        }}>
        <h2 id="import-title">导入预览</h2>

        <p className={styles.file}>
          <FileSpreadsheet
            size={16}
            aria-hidden />

          {file.name}
        </p>

        <table aria-label="选择要导入的数据">
          <thead>
            <tr>
              <th scope="col">数据类别</th>
              <th scope="col">总数</th>
              <th scope="col">新增</th>
              <th scope="col">更新</th>
              <th scope="col">相同</th>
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

                      {labels[key]}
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
          {changes.length === 0 ? <p>没有需要新增或更新的数据。</p> : (
            <>
              <p>待办、日程和便签按编号合并。同编号以文件为准，本机独有的条目会保留。</p>
              <p>选中的设置和宠物数据将替换本机对应数据。导入后会刷新所选工具。</p>
            </>
          )}

          {file.shortcutKept && selected.includes("settings") && <p>文件中的截图快捷键与当前平台不兼容，将保留本机快捷键。</p>}

          {changes.length > 0 && (
            <p className={styles.backup}>
              <ShieldCheck
                size={16}
                aria-hidden />
              导入前自动备份本机数据，仅保留最近一次备份。
            </p>
          )}
        </div>

        <footer>
          {changes.length > 0 && (
            <span role="status">
              {applying ? "正在导入…" : `已选 ${selected.length} 类数据`}
            </span>
          )}

          <button
            className="btn"
            disabled={applying}
            onClick={cancel}>
            {changes.length === 0 ? "关闭" : "取消"}
          </button>

          {changes.length > 0 && (
            <button
              className="btn primary"
              disabled={applying || selected.length === 0}
              onClick={() => {
                return apply(selected);
              }}>
              确认导入
            </button>
          )}
        </footer>
      </dialog>,
      document.body
  );
}
