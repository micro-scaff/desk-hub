import {
  useState
} from "react";

import {
  Settings
} from "lucide-react";

import t from "@/i18";

import SidebarError from "./SidebarError";
import styles from "./Sidebar.module.css";

interface IProps {
  current: boolean;
  update: boolean;
  open: () => void;
}

export default function SidebarFooter({
  current,
  open,
  update
}: IProps): React.JSX.Element {

  const [
    failed,
    setFailed
  ] = useState(false);

  return (
    <footer>
      <button
        type="button"
        aria-current={current ? "page" : undefined}
        aria-label={t("common:settings")}
        data-tip={t((update) ? "common:settingsUpdateAvailable" : "common:settings")}
        aria-description={update ? t("common:anUpdateIsAvailableOnTheAboutPage") : undefined}
        onClick={open}>
        <Settings
          size={21}
          strokeWidth={1.8}
          aria-hidden />

        <span className={styles.name}>
          {t("common:settings")}
        </span>

        {update && (
          <i
            className={styles.update}
            aria-hidden />
        )}
      </button>

      {failed && (
        <SidebarError
          error={t("common:couldNotSaveSidebarSettingsPleaseTryAgain")}
          dismiss={() => {
            setFailed(false);
          }} />
      )}
    </footer>
  );
}
