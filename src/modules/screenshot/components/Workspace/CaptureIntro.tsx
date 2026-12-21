import {
  Pencil
} from "lucide-react";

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
      <h2>框选屏幕区域</h2>
      <p>截图后可直接标注、复制或保存</p>

      <div className={styles.actions}>
        <CaptureOptions
          load={load}
          capturing={capturing} />

        <button
          type="button"
          className={styles.hotkey}
          disabled={capturing}
          title="修改截图快捷键"
          aria-label={`修改截图快捷键，当前为 ${hotkey}`}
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
