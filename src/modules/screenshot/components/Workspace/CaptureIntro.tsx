import {
  Pencil
} from "lucide-react";

import t from "@/i18";

import type useScreenshotSource from "../../hooks/useScreenshotSource";
import CaptureOptions from "../CaptureOptions/CaptureOptions";
import styles from "./CaptureIntro.module.css";

interface IProps {
  load: ReturnType<typeof useScreenshotSource>["load"];
  capturing: boolean;
  hotkey: string;
  onSettings: () => void;
}

export default function CaptureIntro({
  load, capturing, hotkey, onSettings
}: IProps): React.JSX.Element {
  return (
    <div className={styles.intro}>
      <h2>
        {t("screenshot:selectScreenRegion")}
      </h2>

      <p>
        {t("screenshot:annotateCopyOrSaveDirectlyAfterCapture")}
      </p>

      <div className={styles.actions}>
        <CaptureOptions
          load={load}
          capturing={capturing} />

        <button
          type="button"
          className={styles.hotkey}
          disabled={capturing}
          title={t("screenshot:changeScreenshotShortcut")}
          aria-label={t("screenshot:changeScreenshotShortcutCurrently", {
            value1: String(hotkey)
          })}
          onClick={onSettings}>
          <kbd>
            {hotkey}
          </kbd>

          <Pencil
            size={14}
            aria-hidden />
        </button>
      </div>
    </div>
  );
}
