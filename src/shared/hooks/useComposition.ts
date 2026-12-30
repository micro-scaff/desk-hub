import {
  useCallback,
  useState
} from "react";

import type {
  IAsset
} from "../utils/image";
import useCollection from "./useCollection";
import useImageExport from "./useImageExport";
import useImageResult from "./useImageResult";

interface IOptions {
  active: boolean;
  limit: number;
  render: (items: IAsset[], signal: AbortSignal, selected: number) => Promise<HTMLCanvasElement>;
  write: (canvas: HTMLCanvasElement, items: IAsset[]) => Promise<boolean>;
}

interface IComposition {
  queue: ReturnType<typeof useCollection>;
  result: ReturnType<typeof useImageResult>;
  output: ReturnType<typeof useImageExport>;
}

/**
 * 导出期间冻结列表，保证导出的图片和预览一致。每个页面自行决定渲染及保存方式。
 * @param props 多图处理配置。
 * @param props.active 当前工具是否在前台。
 * @param props.limit 允许导入的图片数量上限。
 * @param props.render 根据图片队列生成预览的回调。
 * @param props.write 保存处理结果的回调。
 * @returns 队列、合成预览与保存操作。
 */
export default function useComposition({
  active, limit, render, write
}: IOptions): IComposition {
  const [
    locked,
    setLocked
  ] = useState(false);

  const queue = useCollection(active && !locked, limit);

  const {
    items, selected
  } = queue;

  const preview = useCallback((signal: AbortSignal) => {
    return render(items, signal, selected);
  }, [
    items,
    selected,
    render
  ]);

  const result = useImageResult(items.length > 0 ? preview : undefined);

  const {
    canvas
  } = result;

  const save = useCallback(async () => {
    if (!canvas) {
      return false;
    }

    setLocked(true);

    try {
      return await write(canvas, items);
    } finally {
      setLocked(false);
    }
  }, [
    canvas,
    items,
    write
  ]);

  const output = useImageExport(save);

  return {
    queue,
    result,
    output
  };
}
