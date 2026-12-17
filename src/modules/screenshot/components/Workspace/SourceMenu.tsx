import {
  Clipboard,
  Images,
  Keyboard,
  ImagePlus
} from "lucide-react";

import type useScreenshotSource from "../../hooks/useScreenshotSource";
import ActionMenu from "../Editor/ActionMenu";
import CaptureOptions from "../CaptureOptions/CaptureOptions";
import ClearBoard from "../ClearBoard/ClearBoard";
import Workspace from "./Workspace";

interface IProps {
  state: ReturnType<typeof useScreenshotSource>;
  active: boolean;
  openImage: () => void;
  hotkey: string;
  onSettings: () => void;
}

export default function SourceMenu({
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

      <ActionMenu
        label="图像"
        alignLeft
        disabled={capturing}
        caption={(
          <>
            <Images size={16} />
            图像
          </>
        )}>
        <button onClick={openImage}>
          <ImagePlus />
          打开图片
        </button>

        <button
          title={window.deskHub.mac ? "粘贴图片 (⌘ V)" : "粘贴图片 (Ctrl + V)"}
          onClick={paste}>
          <Clipboard />
          粘贴图片
        </button>

        <Workspace
          load={load}
          disabled={capturing}
          compact />

        <hr />

        <button onClick={onSettings}>
          <Keyboard />
          截图快捷键

          <kbd>
            {hotkey}
          </kbd>
        </button>

        {active && (
          <ClearBoard
            disabled={capturing}
            clear={clearBoard} />
        )}
      </ActionMenu>
    </>
  );
}
