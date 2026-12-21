import {
  useState
} from "react";

import {
  FolderOpen
} from "lucide-react";

import styles from "../../Settings.module.css";

export default function ImageResources({
  disabled
}: { disabled: boolean }): React.JSX.Element {
  const [
    pending,
    setPending
  ] = useState(false);

  const [
    error,
    setError
  ] = useState(false);

  async function open(): Promise<void> {
    if (pending || disabled) {
      return;
    }

    setPending(true);
    setError(false);

    try {
      await window.deskHub.markdown.openImages();
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={styles.row}>
      <span>
        <span>Markdown 图片</span>
        <small>CSV 只保存图片路径。换机时，请一并复制 resources/images 文件夹。</small>
        {error && <small role="alert">无法打开图片目录，请检查目录权限。</small>}
      </span>

      <button
        type="button"
        className="btn"
        aria-disabled={pending || disabled}
        onClick={open}>
        <FolderOpen aria-hidden />
        {pending ? "正在打开…" : "打开图片目录"}
      </button>
    </div>
  );
}
