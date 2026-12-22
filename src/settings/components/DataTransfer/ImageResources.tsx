import {
  useState
} from "react";

import {
  FolderOpen
} from "lucide-react";

import t from "@/i18";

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
        <span>
          {t("common:markdownImages")}
        </span>

        <small>
          {t("common:csvStoresImagePathsOnlyCopyTheResources")}
        </small>

        {error && (
          <small role="alert">
            {t("common:cannotOpenTheImageFolderCheckFolderPermissions")}
          </small>
        )}
      </span>

      <button
        type="button"
        className="btn"
        aria-disabled={pending || disabled}
        onClick={open}>
        <FolderOpen aria-hidden />
        {t((pending) ? "common:opening" : "common:openImageFolder")}
      </button>
    </div>
  );
}
