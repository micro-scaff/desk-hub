import {
  useEffect,
  useState
} from "react";

import type IHistoryItem from "@/shared/contracts/capture/IHistoryItem";
import {
  describeError
} from "@/shared/utils/image";
import type {
  TAnnotation
} from "@/shared/capture/utils/drawing";
import draft from "@/shared/capture/utils/output/draft";

interface IProps {
  create: (file: Blob, marks?: TAnnotation[]) => void;
}

interface IView {
  id: string;
  file: Blob;
  url: string;
  draft?: string;
}

interface IResult {
  items: IHistoryItem[];
  item?: IHistoryItem;
  view?: IView;
  busy: boolean;
  index: number;
  message: string;
  clearing: string;
  setClearing: (value: string) => void;
  setIndex: (value: number) => void;
  open: () => Promise<void>;
  remove: () => Promise<void>;
}

export default function useHistory(create: IProps["create"]): IResult {
  const [
    items,
    setItems
  ] = useState<IHistoryItem[]>([]);

  const [
    message,
    setMessage
  ] = useState("读取中…");

  const [
    index,
    setIndex
  ] = useState(0);

  const [
    view,
    setView
  ] = useState<IView>();

  const [
    clearing,
    setClearing
  ] = useState("");

  const [
    busy,
    setBusy
  ] = useState(false);

  const item = items[index];

  useEffect(() => {
    void window.deskHub.output.
        history().
        then(records => {
          setItems(records);
          setMessage(records.length > 0 ? "" : "暂无历史，复制、保存或贴图后可在这里查看。");
        }).
        catch(error => {
          return setMessage(describeError(error));
        });
  }, []);
  useEffect(() => {
    if (!item) {
      return;
    }

    let url = "";

    let active = true;

    void window.deskHub.output.
        read(item.id).
        then(data => {
          if (!active) {
            return;
          }

          const file = new Blob([
            new Uint8Array(data.png)
          ], {
            type: "image/png"
          });

          url = URL.createObjectURL(file);
          setView({
            file,
            url,
            id: item.id,
            draft: data.draft
          });
          setMessage("");
        }).
        catch(error => {
          if (active) {
            setMessage(describeError(error));
          }
        });

    return () => {
      active = false;

      if (url) {
        URL.revokeObjectURL(url);
      }
    };
  }, [
    item
  ]);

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
      setView(undefined);
      setClearing("");
      setIndex(Math.max(0, Math.min(index, next.length - 1)));

      if (next.length === 0) {
        setMessage("暂无历史记录。");
      }
    } catch (error) {
      setMessage(describeError(error));
    } finally {
      setBusy(false);
    }
  }

  async function open(): Promise<void> {
    if (busy || !view || view.id !== item.id) {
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
