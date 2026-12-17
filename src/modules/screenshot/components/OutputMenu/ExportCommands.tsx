import {
  FolderDown,
  Frame,
  Layers,
  ScanBarcode,
  Send
} from "lucide-react";

import type {
  TOutput
} from "../../types";

interface IProps {
  run: (action: TOutput) => void;
  confirmDraft: () => void;
  editStyle?: () => void;
  read?: () => void;
}

export default function ExportCommands({
  run, confirmDraft, editStyle, read
}: IProps): React.JSX.Element {
  return (
    <>
      <button
        className="btn"
        title={window.deskHub.mac ? "快速保存 (⌘ ⇧ S)" : "快速保存 (Ctrl + Shift + S)"}
        onClick={() => {
          return run("quick");
        }}>
        <FolderDown />
        快速保存
      </button>

      {read && (
        <button
          className="btn"
          onClick={read}>
          <ScanBarcode />
          识别二维码 / 条形码
        </button>
      )}

      {editStyle && (
        <button
          className="btn"
          onClick={editStyle}>
          <Frame />
          导出样式
        </button>
      )}

      <button
        className="btn"
        onClick={confirmDraft}>
        <Layers />
        保留可编辑副本
      </button>

      <button
        className="btn"
        onClick={() => {
          return run("send");
        }}>
        <Send />
        发送到应用
      </button>
    </>
  );
}
