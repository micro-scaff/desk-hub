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
  reveal: () => Promise<void>;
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

    const {
      output
    } = window.deskHub;

    function update(): void {
      void output.history().then(records => {
        if (!active) {
          return;
        }

        setItems(records);
        setClearing("");
        setIndex(0);
        setMessage(records.length > 0 ? "" : t("screenshot:emptyHistory"));
      }).catch(error => {
        if (active) {
          setMessage(describeError(error));
        }
      });
    }

    const off = output.onChanged(update);

    update();

    return () => {
      active = false;
      off();
    };
  }, []);

  async function remove(): Promise<void> {
    if (busy || !clearing) {
      return;
    }

    setBusy(true);

    try {
      await window.deskHub.output.remove(clearing);
    } catch (error) {
      setMessage(describeError(error));
    } finally {
      setBusy(false);
    }
  }

  async function reveal(): Promise<void> {
    try {
      await window.deskHub.output.reveal(item.id);
    } catch (error) {
      setMessage(describeError(error));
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
    reveal,
    remove
  };
}
