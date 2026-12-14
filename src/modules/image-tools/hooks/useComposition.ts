import {
  useCallback,
  useState
} from "react";

import useImageResult from "@/shared/hooks/useImageResult";
import useImageExport from "@/shared/hooks/useImageExport";
import {
  canvasBytes,
  canvasPage
} from "@/shared/utils/image";
import type {
  IWatermark
} from "@/shared/utils/watermark";

import type {
  ITool,
  IMontage
} from "../types";
import {
  archiveImages,
  cards,
  markImage,
  stitch
} from "../utils";
import useCollection from "./useCollection";

const defaults: IMontage = {
  direction: "vertical",
  gap: 0,
  columns: 3,
  background: "#ffffff",
  scale: 100
};

interface IComposition {
  batch: boolean;
  card: boolean;
  editing: boolean;
  setEditing: (value: boolean) => void;
  mark?: IWatermark;
  setMark: (mark: IWatermark) => void;
  purpose: string;
  setPurpose: (text: string) => void;
  options: IMontage;
  setOptions: (options: IMontage) => void;
  queue: ReturnType<typeof useCollection>;
  result: ReturnType<typeof useImageResult>;
  output: ReturnType<typeof useImageExport>;
  disabled: boolean;
  ready: boolean;
}

/** 拼接和排版共用图片队列。批量水印仅解码当前预览图，导出时再逐张渲染。 */
export default function useComposition({
  active, mode
}: ITool): IComposition {
  const batch = mode === "batch-watermark";

  const card = mode === "id-layout";

  const [
    editing,
    setEditing
  ] = useState(false);

  const [
    mark,
    setMark
  ] = useState<IWatermark>();

  const [
    purpose,
    setPurpose
  ] = useState("");

  const [
    options,
    setOptions
  ] = useState(defaults);

  const [
    locked,
    setLocked
  ] = useState(false);

  const queue = useCollection(active && !locked && !editing, card ? 2 : 100);

  const {
    items, selected, loading
  } = queue;

  const render = useCallback(
      async (signal: AbortSignal) => {
        if (batch) {
          return markImage(items[selected], editing ? undefined : mark);
        }

        return card ? cards(items, purpose, signal) : stitch(items, options, signal);
      },
      [
        items,
        selected,
        editing,
        mark,
        batch,
        card,
        purpose,
        options
      ]
  );

  const result = useImageResult(items.length > 0 ? render : undefined);

  const {
    canvas
  } = result;

  const write = useCallback(async () => {
    if (!canvas) {
      return false;
    }

    setLocked(true);

    try {
      if (card) {
        return await window.deskHub.saveFile(await canvasPage(canvas, 210, 297), "身份证排版.pdf");
      }

      if (batch && mark && items.length > 1) {
        return await window.deskHub.saveFile(await archiveImages(items, mark), "水印图片.zip");
      }

      return await window.deskHub.saveFile(await canvasBytes(canvas), batch ? "水印图片.png" : "拼接长图.png");
    } finally {
      setLocked(false);
    }
  }, [
    canvas,
    card,
    batch,
    items,
    mark
  ]);

  const output = useImageExport(write);

  const disabled = locked || loading;

  const ready = Boolean(canvas) && (batch ? Boolean(mark) && !editing : items.length >= 2);

  return {
    batch,
    card,
    editing,
    setEditing,
    mark,
    setMark,
    purpose,
    setPurpose,
    options,
    setOptions,
    queue,
    result,
    output,
    disabled,
    ready
  };
}
