import {
  Clipboard,
  Keyboard,
  ImagePlus
} from "lucide-react";

import t from "@/i18";
import ClearBoard from "@/shared/capture/components/ClearBoard/ClearBoard";

import type useScreenshotSource from "../../hooks/useScreenshotSource";
import CaptureOptions from "../CaptureOptions/CaptureOptions";
import Workspace from "./Workspace";

interface IProps {
  state: ReturnType<typeof useScreenshotSource>;
  active: boolean;
  openImage: () => void;
  hotkey: string;
  onSettings: () => void;
}

export default function SourceActions({
  state, active, openImage, hotkey, onSettings
}: IProps): React.JSX.Element {
  const {
    load, captureState, paste, clearBoard
  } = state;

  const capturing = captureState === "busy";

  return (
    <>
      <CaptureOptions
        load={load}
        capturing={capturing}
        editing />

      <button
        title={t("screenshot:openImage")}
        aria-label={t("screenshot:openImage")}
        disabled={capturing}
        onClick={openImage}>
        <ImagePlus />

        <span>
          {t("screenshot:open")}
        </span>
      </button>

      <button
        title={window.deskHub.mac ? t("screenshot:pasteImageV") : "粘贴图片 (Ctrl + V)"}
        aria-label={t("screenshot:pasteImage")}
        disabled={capturing}
        onClick={paste}>
        <Clipboard />

        <span>
          {t("screenshot:paste")}
        </span>
      </button>

      <Workspace
        load={load}
        disabled={capturing}
        compact />

      <button
        title={t("screenshot:screenshotShortcut", {
          value1: String(hotkey)
        })}
        aria-label={t("screenshot:changeScreenshotShortcutCurrently", {
          value1: String(hotkey)
        })}
        disabled={capturing}
        onClick={onSettings}>
        <Keyboard />

        <span>
          {t("screenshot:shortcuts")}
        </span>
      </button>

      {active && (
        <ClearBoard
          disabled={capturing}
          clear={clearBoard} />
      )}
    </>
  );
}
