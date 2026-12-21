import {
  useCallback,
  useState
} from "react";
import type {
  ReactElement
} from "react";

import {
  Download
} from "lucide-react";

import {
  CanvasPreview,
  ImagePreview,
  ImagePanel,
  ImageOptions,
  ImageWorkspace,
  ImportArea
} from "@/shared/components";
import useImageResult from "@/shared/hooks/useImageResult";
import useImageExport from "@/shared/hooks/useImageExport";
import {
  canvasBytes
} from "@/shared/utils/image";
import type {
  IImageInput
} from "@/shared/utils/image";

import type {
  IFilters
} from "./types";
import filterDocument from "./utils/filterDocument";
import SignatureOptions from "./components/SignatureOptions/SignatureOptions";
import styles from "./signature.module.css";

const defaults: IFilters = {
  threshold: 185,
  ink: "",
  trim: true
};

export default function Signature({
  active
}: { active: boolean }): ReactElement {
  const title = "签名提取";

  const [
    options,
    setOptions
  ] = useState(defaults);

  const [
    source,
    setSource
  ] = useState<IImageInput>();

  const [
    error,
    setError
  ] = useState("");

  const [
    original,
    setOriginal
  ] = useState(false);

  const render = useCallback(
      async (signal: AbortSignal) => {
        if (!source) {
          throw new Error("请先添加图片。");
        }

        return filterDocument(source.blob, options, signal);
      },
      [
        source,
        options
      ]
  );

  const result = useImageResult(source ? render : undefined);

  const {
    canvas, busy
  } = result;

  const write = useCallback(async () => {
    if (!canvas) {
      return false;
    }

    return window.deskHub.saveFile(await canvasBytes(canvas), `${title}.png`);
  }, [
    canvas,
    title
  ]);

  const output = useImageExport(write);

  function change(next: IFilters): void {
    setOptions(next);
    setOriginal(false);
  }

  return (
    <ImageWorkspace
      title={title}
      sidebar
      error={error || result.error || output.error}
      status={output.saved && <span role="status">已保存</span>}
      action={(
        <button
          className="btn primary"
          disabled={!canvas || output.saving}
          onClick={output.save}>
          <Download />
          {output.saving ? "正在导出…" : "导出 PNG"}
        </button>
      )}>
      <ImportArea
        active={active && !output.saving}
        onError={setError}
        hint="选择白纸上单独签名的近照"
        onInput={input => {
          setSource(input);
          setOriginal(false);
          setError("");
        }}>
        {source &&
          (original ? (
            <ImagePreview
              source={source.blob}
              alt="原图"
              zoom={false} />
          ) : (canvas ? (
            <CanvasPreview
              canvas={canvas}
              label="处理结果"
              transparent />
          ) : (
            <div className={styles.busy}>
              {busy ? "正在本地处理…" : "无法生成预览"}
            </div>
          )))}
      </ImportArea>

      <ImagePanel title="提取笔迹">
        <ImageOptions disabled={output.saving}>
          <SignatureOptions
            options={options}
            update={change} />

          {source && (
            <button
              className="btn"
              onClick={() => {
                setOriginal(!original);
              }}>
              {original ? "查看处理结果" : "对比原图"}
            </button>
          )}

          <button
            className="btn"
            onClick={() => {
              setOptions(defaults);
              setOriginal(false);
            }}>
            恢复默认
          </button>
        </ImageOptions>
      </ImagePanel>
    </ImageWorkspace>
  );
}
