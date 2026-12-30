import {
  useEffect,
  useState
} from "react";

import type IHistoryItem from "@/shared/contracts/capture/IHistoryItem";
import {
  describeError
} from "@/shared/utils/image";

interface IView {
  item: IHistoryItem;
  file: Blob;
  url: string;
  draft?: string;
}

/**
 * 按需读取当前记录，切换时取消旧请求并释放预览图片。
 * @param item 当前记录。
 * @param setMessage 设置读取结果提示。
 * @returns 与当前记录匹配的预览数据。
 */
export default function useHistoryPreview(item: IHistoryItem | undefined, setMessage: (text: string) => void): IView | undefined {
  const [
    view,
    setView
  ] = useState<IView>();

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
            item,
            file,
            url,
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
        setView(undefined);
      }
    };
  }, [
    item,
    setMessage
  ]);

  return item && view?.item === item ? view : undefined;
}
