import {
  useRef,
  useState
} from "react";

import rotateItems from "../utils/image/rotateItems";
import {
  describeError,
  readAsset
} from "../utils/image";
import type {
  IAsset,
  IImageInput
} from "../utils/image";
import {
  useImagePaste
} from "./useImagePaste";

interface ICollection {
  items: IAsset[];
  selected: number;
  limit: number;
  error: string;
  loading: boolean;
  add: (files: File[]) => void;
  paste: () => Promise<void>;
  rotate: (step: number, id?: string) => void;
  select: (i: number) => void;
  reorder: (i: number, direction: 1 | -1) => void;
  remove: (i: number) => void;
  clear: () => void;
}

/**
 * 在整个导入批次通过校验后再追加，失败时保留当前队列和选中位置。
 * @param active 当前工具是否接收图片输入。
 * @param limit 队列允许的最大图片数量。
 * @returns 图片队列、选中位置、导入状态和列表操作。
 */
export default function useCollection(active: boolean, limit: number): ICollection {
  const [
    items,
    setItems
  ] = useState<IAsset[]>([]);

  const [
    selected,
    setSelected
  ] = useState(0);

  const [
    message,
    setMessage
  ] = useState("");

  const [
    loading,
    setLoading
  ] = useState(false);

  const importingRef = useRef(false);

  const {
    paste, cancel
  } = useImagePaste(
      active && !loading,
      input => {
        void append([
          input
        ]);
      },
      setMessage
  );

  async function append(inputs: IImageInput[]): Promise<void> {
    cancel();

    if (!active || importingRef.current || inputs.length === 0) {
      return;
    }

    if (items.length + inputs.length > limit) {
      setMessage(`一次最多处理 ${limit} 张，请先移除多余图片。`);

      return;
    }

    setMessage("");
    importingRef.current = true;
    setLoading(true);

    try {
      const batch: IAsset[] = [];

      for (const input of inputs) {
        // eslint-disable-next-line no-await-in-loop -- 保序导入，避免同时解码多张大图。
        batch.push(await readAsset(input));
      }

      // 异步读取剪贴板期间仍可排序、旋转，追加到最新队列以保留这些操作。
      setItems(previous => {
        return [
          ...previous,
          ...batch
        ];
      });
    } catch (error) {
      setMessage(describeError(error));
    } finally {
      importingRef.current = false;
      setLoading(false);
    }
  }

  function reorder(i: number, direction: 1 | -1): void {
    const next = [
      ...items
    ];

    const to = i + direction;

    if (to < 0 || to >= next.length) {
      return;
    }

    next.splice(to, 0, ...next.splice(i, 1));
    setItems(next);
    setSelected(to);
    setMessage("");
  }

  function remove(i: number): void {
    cancel();
    setItems(items.toSpliced(i, 1));
    setSelected(Math.max(0, Math.min(items.length - 2, selected > i ? selected - 1 : selected)));
    setMessage("");
  }

  return {
    items,
    selected,
    select: setSelected,
    rotate: (step, id) => {
      if (id) {
        setSelected(items.findIndex(item => {
          return item.id === id;
        }));
      }

      setItems(previous => {
        return rotateItems(previous, step, id);
      });
    },
    limit,
    error: message,
    loading,
    paste,
    remove,
    reorder,
    add: files => {
      void append(files.map(blob => {
        return {
          blob,
          name: blob.name
        };
      }));
    },
    clear: () => {
      cancel();
      setItems([]);
      setSelected(0);
      setMessage("");
    }
  };
}
