import {
  useEffect,
  useState
} from "react";

import t from "@/i18";
import type IHistoryItem from "@/shared/contracts/capture/IHistoryItem";
import {
  describeError
} from "@/shared/utils/image";
import type {
  TAnnotation
} from "@/shared/capture/utils/drawing";
import draft from "@/shared/capture/utils/output/draft";

import useHistoryPreview from "./useHistoryPreview";

interface IProps {
  create: (file: Blob, marks?: TAnnotation[]) => void;
}

interface IResult {
  items: IHistoryItem[];
  item?: IHistoryItem;
  view?: ReturnType<typeof useHistoryPreview>;
  busy: boolean;
  index: number;
  message: string;
  clearing: string;
  setClearing: (value: string) => void;
  setIndex: (value: number) => void;
  open: () => Promise<void>;
  remove: () => Promise<void>;
}

/**
 * 跟踪历史变化，切换记录时释放旧的预览地址。
 * @param create 在工作区打开图片的回调。
 * @returns 历史列表、当前预览和操作。
 */
export default function useHistory(create: IProps["create"]): IResult {
  const [
    items,
    setItems
  ] = useState<IHistoryItem[]>([]);

  const [
    message,
    setMessage
  ] = useState(() => {
    return t("screenshot:loadingHistory");
  });

  const [
    index,
    setIndex
  ] = useState(0);

  const [
    clearing,
    setClearing
  ] = useState("");

  const [
    busy,
    setBusy
  ] = useState(false);

  const item = items[index];

  const view = useHistoryPreview(item, setMessage);

  useEffect(() => {
    let active = true;

    void window.deskHub.output.history().then(records => {
      if (!active) {
        return;
      }

      setItems(records);
      setMessage(records.length > 0 ? "" : t("screenshot:emptyHistory"));
    }).catch(error => {
      if (active) {
        setMessage(describeError(error));
      }
    });

    return () => {
      active = false;
    };
  }, []);

  async function remove(): Promise<void> {
    if (busy || !clearing) {
      return;
    }

    setBusy(true);

    try {
      await window.deskHub.output.remove(clearing);
      const next =
        clearing === "all"
          ? []
          : items.filter(entry => {
            return entry.id !== clearing;
          });

      setItems(next);
      setClearing("");
      setIndex(Math.max(0, Math.min(index, next.length - 1)));

      if (next.length === 0) {
        setMessage(t("screenshot:emptyHistory"));
      }
    } catch (error) {
      setMessage(describeError(error));
    } finally {
      setBusy(false);
    }
  }

  async function open(): Promise<void> {
    if (busy || !view) {
      return;
    }

    setBusy(true);

    try {
      create(view.file, view.draft ? await draft.unpack(view.draft) : undefined);
    } catch (error) {
      setMessage(describeError(error));
    } finally {
      setBusy(false);
    }
  }

  return {
    busy,
    item,
    items,
    index,
    message,
    view,
    clearing,
    setClearing,
    setIndex,
    open,
    remove
  };
}
