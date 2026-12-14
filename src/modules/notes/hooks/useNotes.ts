import {
  useEffect,
  useState
} from "react";

import {
  describeError
} from "@/shared/utils/image";

import type {
  INote
} from "../types";
import {
  validNotes
} from "../utils";

interface INotes {
  items: INote[];
  message: string;
  setMessage: (message: string) => void;
}

/** 编辑窗推送的数据优先，避免慢返回的初始快照覆盖最新输入。 */
export default function useNotes(): INotes {
  const [
    items,
    setItems
  ] = useState<INote[]>([]);

  const [
    message,
    setMessage
  ] = useState("");

  const api = window.deskHub;

  useEffect(() => {
    let current = true;

    const off = api.onNotes(next => {
      current = false;
      setItems(next);
    });

    api.
        readData("notes").
        then(value => {
          if (!current) {
            return;
          }

          if (value !== null && !validNotes(value)) {
            throw new Error("无法读取便签存档。");
          }

          setItems(value ?? []);
        }).
        catch(error => {
          if (current) {
            setMessage(describeError(error));
          }
        });

    return () => {
      current = false;
      off();
    };
  }, [
    api
  ]);

  return {
    items,
    message,
    setMessage
  };
}
