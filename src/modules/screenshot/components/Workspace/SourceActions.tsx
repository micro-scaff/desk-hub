import {
  Clipboard,
  Keyboard,
  ImagePlus
} from "lucide-react";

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
        title="打开图片"
        aria-label="打开图片"
        disabled={capturing}
        onClick={openImage}>
        <ImagePlus />
        <span>打开</span>
      </button>

      <button
        title={window.deskHub.mac ? "粘贴图片 (⌘ V)" : "粘贴图片 (Ctrl + V)"}
        aria-label="粘贴图片"
        disabled={capturing}
        onClick={paste}>
        <Clipboard />
        <span>粘贴</span>
      </button>

      <Workspace
        load={load}
        disabled={capturing}
        compact />

      <button
        title={`截图快捷键 (${hotkey})`}
        aria-label={`修改截图快捷键，当前为 ${hotkey}`}
        disabled={capturing}
        onClick={onSettings}>
        <Keyboard />
        <span>快捷键</span>
      </button>

      {active && (
        <ClearBoard
          disabled={capturing}
          clear={clearBoard} />
      )}
    </>
  );
}
