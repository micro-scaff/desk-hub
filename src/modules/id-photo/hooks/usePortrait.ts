import {
  useCallback,
  useMemo,
  useState
} from "react";

import useImageResult from "@/shared/hooks/useImageResult";
import useImageExport from "@/shared/hooks/useImageExport";
import type {
  IImageInput
} from "@/shared/utils/image";
import nextTurns from "@/shared/utils/image/nextTurns";
import {
  canvasBytes,
  canvasPage,
  describeError,
  decodeImage
} from "@/shared/utils/image";

import {
  framePortrait,
  separatePortrait
} from "../utils";
import type {
  IPortraitSettings
} from "../types";

const defaults: Omit<IPortraitSettings, "color"> = {
  size: "one",
  width: 295,
  height: 413,
  scale: 100,
  x: 0,
  y: 0,
  cutout: true,
  format: "jpg"
};

interface IPortrait {
  settings: IPortraitSettings;
  update: (next: Partial<IPortraitSettings>) => void;
  turns: number;
  rotate: (step: number) => void;
  hasInput: boolean;
  canvas?: HTMLCanvasElement;
  busy: boolean;
  error: string;
  importPhoto: (next: IImageInput) => void;
  setError: (message: string) => void;
  output: ReturnType<typeof useImageExport>;
}

/**
 * 缓存解码或抠图结果，调整底色、尺寸和构图时只重绘输出画布。
 * @param color 首次打开页面时选中的背景色。
 * @returns 证件照设置、导入与旋转操作、预览状态和导出操作。
 */
export function usePortrait(color: string): IPortrait {
  const [
    input,
    setInput
  ] = useState<IImageInput>();

  const [
    settings,
    setSettings
  ] = useState({
    ...defaults,
    color
  });

  const [
    message,
    setMessage
  ] = useState("");

  const {
    cutout, format
  } = settings;

  const prepare = useCallback(
      async (signal: AbortSignal) => {
        if (!input) {
          throw new Error("请先选择人像照片。");
        }

        return cutout ? separatePortrait(input.blob, signal, input.turns) : decodeImage(input.blob, input.turns);
      },
      [
        input,
        cutout
      ]
  );

  const portrait = useImageResult(input ? prepare : undefined);

  const photo = portrait.canvas;

  // 构图仅需一次画布绘制，在拖动滑块时同步更新，不重复运行分割模型。
  const result = useMemo(() => {
    try {
      return {
        canvas: photo ? framePortrait(photo, settings) : undefined,
        error: ""
      };
    } catch (error) {
      return {
        canvas: undefined,
        error: describeError(error)
      };
    }
  }, [
    photo,
    settings
  ]);

  const {
    canvas
  } = result;

  const write = useCallback(async () => {
    if (!canvas) {
      return false;
    }

    if (format === "pdf") {
      return window.deskHub.saveFile(await canvasPage(canvas, 152.4, 101.6), "证件照-6寸排版.pdf");
    }

    const exported = await window.deskHub.saveImage(await canvasBytes(canvas, format), format);

    if (exported) {
      window.deskHub.toolCompleted();
    }

    return exported;
  }, [
    canvas,
    format
  ]);

  const output = useImageExport(write);

  function update(next: Partial<IPortraitSettings>): void {
    const changed = Object.entries(next).some(([
      key,
      value
    ]) => {
      return settings[key as keyof IPortraitSettings] !== value;
    });

    if (changed && !output.saving) {
      setSettings({
        ...settings,
        ...next
      });
      setMessage("");
    }
  }

  function importPhoto(next: IImageInput): void {
    setInput(next);
    update({
      x: 0,
      y: 0,
      scale: 100
    });
    setMessage("");
  }

  return {
    settings,
    update,
    canvas,
    output,
    busy: portrait.busy,
    hasInput: Boolean(input),
    turns: input?.turns ?? 0,
    rotate: step => {
      if (!input) {
        return;
      }

      importPhoto({
        ...input,
        turns: nextTurns(input.turns, step)
      });
    },
    error: message || portrait.error || result.error || output.error,
    importPhoto,
    setError: setMessage
  };
}
