import {
  useRef,
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  X
} from "lucide-react";

import t from "@/i18";
import {
  FileDrop
} from "@/shared/components";
import shortcutLabel from "@/shared/utils/shortcutLabel";
import {
  Editor
} from "@/shared/capture/components";
import styles from "@/shared/capture/page.module.css";

import SourceActions from "./components/Workspace/SourceActions";
import {
  useScreenshotSource
} from "./hooks";
import Workspace from "./components/Workspace/Workspace";
import CaptureIntro from "./components/Workspace/CaptureIntro";
import local from "./screenshot.module.css";

interface IScreenshotProps {
  active: boolean;
  shortcut: string;
  onSettings: () => void;
  onExtractText?: (image: Blob) => void;
}

/**
 * 组合截图入口、工作区与标注编辑器，并可将成图转交文字识别。
 * @param props 工具激活状态与跨工具操作。
 * @param props.active 截图工具是否为当前页面。
 * @param props.shortcut 设置中登记的全局截图快捷键。
 * @param props.onSettings 打开截图相关设置。
 * @param props.onExtractText 将成图交给文字识别工具，未提供时隐藏对应操作。
 * @returns 截图工具页面。
 */
export default function Screenshot({
  active, shortcut, onSettings, onExtractText
}: IScreenshotProps): JSX.Element {
  const inputRef = useRef<HTMLInputElement>(null);

  const [
    dragging,
    setDragging
  ] = useState(false);

  const state = useScreenshotSource(active);

  const {
    source, initialMarks, captureState, errorMessage, dismissError, load, paste
  } = state;

  const capturing = captureState === "busy";

  function openImage(): void {
    inputRef.current?.click();
  }

  const hotkey = shortcut.split("+").map(key => {
    if (window.deskHub.mac && (key === "Control" || key === "Shift")) {
      return key === "Control" ? "⌃" : "⇧";
    }

    return shortcutLabel(key, window.deskHub.mac);
  }).join(window.deskHub.mac ? " " : " + ");

  return (
    <section
      className={styles.page}
      inert={captureState === "locked"}
      data-editing={Boolean(source)}
      onDragOver={event => {
        if (!event.dataTransfer.types.includes("Files")) {
          return;
        }

        event.preventDefault();
        setDragging(captureState === "idle" && !document.querySelector("dialog[open]"));
      }}
      onDragLeave={event => {
        if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
          setDragging(false);
        }
      }}
      onDrop={event => {
        setDragging(false);
        const file = event.dataTransfer.files.item(0);

        if (!file) {
          return;
        }

        event.preventDefault();
        void load(file);
      }}>
      <input
        ref={inputRef}
        type="file"
        hidden
        accept="image/png,image/jpeg,image/webp"
        onChange={event => {
          const file = event.target.files?.item(0);

          if (file) {
            void load(file);
          }

          event.target.value = "";
        }} />

      {errorMessage && (
        <div
          role="alert"
          className={styles.error}>
          {errorMessage}

          <button
            aria-label={t("screenshot:dismissError")}
            onClick={dismissError}>
            <X size={16} />
          </button>
        </div>
      )}

      {source ? (
        <Editor
          key={source}
          initialMarks={initialMarks}
          active={active}
          source={source}
          controls={(
            <SourceActions
              state={state}
              active={active}
              openImage={openImage}
              onSettings={onSettings}
              hotkey={hotkey} />
          )}
          onExtractText={onExtractText} />
      ) : (
        <Workspace
          load={load}
          disabled={capturing}>
          <CaptureIntro
            load={load}
            hotkey={hotkey}
            onSettings={onSettings}
            capturing={capturing} />

          <FileDrop
            title={t("screenshot:dropAnImageToStartAnnotating")}
            hint={t("screenshot:supportsPNGJPGAndWebPImages")}
            disabled={capturing}
            browse={openImage}
            paste={paste} />
        </Workspace>
      )}

      {dragging && (
        <div className={local.dropHint}>
          {t("screenshot:dropToEditImage")}
        </div>
      )}
    </section>
  );
}
