import {
  useRef,
  useState
} from "react";

import {
  describeError
} from "../utils/image";

// 不让已保存提示长期持有上一次导出的原始文件和大画布。
interface IStatus {
  action?: WeakRef<() => Promise<boolean>>;
  saved: boolean;
  error: string;
}

interface IExport {
  saving: boolean;
  saved: boolean;
  error: string;
  save: () => Promise<void>;
}

/**
 * 仅在本次预览及导出选项未变时提示保存成功。取消系统对话框不会留下成功状态。
 * @param write 执行保存并返回是否写入成功的函数。
 * @returns 保存状态、错误信息和发起保存的函数。
 */
export default function useImageExport(write: () => Promise<boolean>): IExport {
  const [
    saving,
    setSaving
  ] = useState(false);

  const lockedRef = useRef(false);

  const [
    status,
    setStatus
  ] = useState<IStatus>({
    saved: false,
    error: ""
  });

  async function save(): Promise<void> {
    if (lockedRef.current) {
      return;
    }

    lockedRef.current = true;
    setSaving(true);
    setStatus({
      saved: false,
      error: ""
    });

    try {
      const saved = await write();

      setStatus({
        action: new WeakRef(write),
        saved,
        error: ""
      });
    } catch (error) {
      setStatus({
        action: new WeakRef(write),
        saved: false,
        error: describeError(error)
      });
    } finally {
      lockedRef.current = false;
      setSaving(false);
    }
  }

  return {
    saving,
    save,
    saved: status.action?.deref() === write && status.saved,
    error: status.action?.deref() === write ? status.error : ""
  };
}
