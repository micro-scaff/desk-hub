import {
  useEffect,
  useState
} from "react";

import {
  canvasBytes,
  describeError
} from "@/shared/utils/image";
import type {
  IImageInput
} from "@/shared/utils/image";

import {
  separatePortrait
} from "../utils";

interface IPortrait {
  photo?: HTMLCanvasElement;
  preview?: Blob;
  busy: boolean;
  error: string;
  importPhoto: (input: IImageInput) => void;
  setError: (message: string) => void;
}

export function usePortrait(): IPortrait {
  const [
    input,
    setInput
  ] = useState<IImageInput>();

  const [
    photo,
    setPhoto
  ] = useState<HTMLCanvasElement>();

  const [
    preview,
    setPreview
  ] = useState<Blob>();

  const [
    error,
    setError
  ] = useState("");

  const [
    busy,
    setBusy
  ] = useState(false);

  function importPhoto(next: IImageInput): void {
    setInput(next);
    setBusy(true);
    setPhoto(undefined);
    setPreview(undefined);
    setError("");
  }

  useEffect(() => {
    if (!input) {
      return;
    }

    const task = new AbortController();

    async function prepare(blob: Blob): Promise<void> {
      try {
        const portrait = await separatePortrait(blob, task.signal);

        if (task.signal.aborted) {
          return;
        }

        // 预览使用带透明通道的 PNG，导出时复用人像画布。两者都无需在换色时重新推理。
        const png = await canvasBytes(portrait);

        if (task.signal.aborted) {
          return;
        }

        setPreview(new Blob([
          new Uint8Array(png)
        ], {
          type: "image/png"
        }));
        setPhoto(portrait);
      } catch (error) {
        if (!task.signal.aborted) {
          setError(describeError(error));
        }
      } finally {
        if (!task.signal.aborted) {
          setBusy(false);
        }
      }
    }

    void prepare(input.blob);

    return () => {
      task.abort();
    };
  }, [
    input
  ]);

  return {
    photo,
    preview,
    busy,
    error,
    importPhoto,
    setError
  };
}
