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

/**
 * 在编辑期间提供重新截图、打开文件、粘贴与清空画布等入口。
 * @param props 编辑器状态与图片导入操作。
 * @param props.state 当前底图和加载、粘贴、清空操作。
 * @param props.active 截图工具是否处于前台。
 * @param props.openImage 打开本地图片选择器。
 * @param props.hotkey 当前全局截图快捷键的显示文字。
 * @param props.onSettings 打开快捷键设置。
 * @returns 图片来源和快捷键操作栏。
 */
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
