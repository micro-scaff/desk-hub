import {
  useEffect,
  useState
} from "react";

import useCollection from "@/shared/hooks/useCollection";
import type IAsset from "@/shared/utils/image/IAsset";

import detectPaper from "../services/detectPaper";
import scanDefaults from "../utils/scanDefaults";
import type IScanPage from "../types/IScanPage";

const initial: IScanPage = {
  options: scanDefaults,
  crop: true,
  checked: false
};

interface IScanQueue {
  queue: ReturnType<typeof useCollection>;
  page: IScanPage;
  pages: Record<string, IScanPage>;
  template: IScanPage;
  pending: number;
  missed: IAsset[];
  update: (value: IScanPage) => void;
  reset: () => void;
  copy: () => void;
  same: boolean;
}

/**
 * 按图片编号保存裁剪与增强设置，调整顺序后保留每页的四角。
 * @param active 是否允许接收粘贴并依次识别纸张边界。
 * @returns 扫描队列、各页设置、识别进度和页面编辑操作。
 */
export default function useScanQueue(active: boolean): IScanQueue {
  const queue = useCollection(active, 100);

  const {
    items, selected
  } = queue;

  const [
    pages,
    setPages
  ] = useState<Record<string, IScanPage>>({});

  const [
    template,
    setTemplate
  ] = useState(initial);

  const current = items[selected];

  const page = pages[current?.id] ?? template;

  const pending = items.filter(item => {
    const settings = pages[item.id] ?? template;

    return settings.crop && !settings.checked;
  });

  const missed = items.filter(item => {
    const settings = pages[item.id];

    return settings?.crop && settings.checked && !settings.options.corners;
  });

  // 优先识别当前页，其他页依次处理，避免同时解码多张原始照片。
  const next: IAsset | undefined = active ? (page.crop && !page.checked ? current : pending[0]) : undefined;

  useEffect(() => {
    if (!next) {
      return;
    }

    const task = new AbortController();

    void detectPaper(next.blob, task.signal).catch(() => {
      return null;
    }).then(corners => {
      if (task.signal.aborted) {
        return;
      }

      setPages(previous => {
        const settings = previous[next.id] ?? template;

        if (settings.checked || !settings.crop) {
          return previous;
        }

        return {
          ...previous,
          [next.id]: {
            ...settings,
            checked: true,
            options: {
              ...settings.options,
              corners
            }
          }
        };
      });
    });

    return () => {
      task.abort();
    };
  }, [
    next,
    template
  ]);

  function update(value: IScanPage): void {
    if (!current) {
      setTemplate(value);

      return;
    }

    setPages(previous => {
      return {
        ...previous,
        [current.id]: value
      };
    });
  }

  function remove(index: number): void {
    const {
      id
    } = items[index];

    queue.remove(index);
    setPages(previous => {
      const {
        [id]: removed, ...remaining
      } = previous;

      return removed ? remaining : previous;
    });
  }

  function copy(): void {
    const {
      mode, shadow, white, clarity
    } = page.options;

    setPages(previous => {
      const result = {
        ...previous
      };

      for (const item of items) {
        const target = previous[item.id] ?? template;

        result[item.id] = {
          ...target,
          options: {
            ...target.options,
            mode,
            shadow,
            white,
            clarity
          }
        };
      }

      return result;
    });
  }

  return {
    queue: {
      ...queue,
      remove,
      clear: () => {
        setPages({});
        queue.clear();
      }
    },
    template,
    pages,
    page,
    update,
    pending: pending.length,
    missed,
    same: items.every(item => {
      const target = (pages[item.id] ?? template).options;

      return target.mode === page.options.mode && target.white === page.options.white && target.shadow === page.options.shadow && target.clarity === page.options.clarity;
    }),
    copy,
    reset: () => {
      update(initial);
    }
  };
}
