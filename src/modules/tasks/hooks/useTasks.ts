import {
  useEffect,
  useState
} from "react";

import {
  describeError
} from "@/shared/utils/image";

import type {
  ITask
} from "../types";
import {
  parseTasks
} from "../utils";

interface IState {
  items: ITask[];
  busy: boolean;
  message: string;
  write: (items: ITask[]) => Promise<boolean>;
}

export default function useTasks(): IState {
  const [
    items,
    setItems
  ] = useState<ITask[]>([]);

  const [
    busy,
    setBusy
  ] = useState(true);

  const [
    message,
    setMessage
  ] = useState("");

  useEffect(() => {
    let current = true;

    window.deskHub.
        readData("tasks").
        then(data => {
          if (!current) {
            return;
          }

          setItems(parseTasks(data));
          setBusy(false);
        }).
        catch(error => {
          if (current) {
            setMessage(describeError(error));
          }
        });

    return () => {
      current = false;
    };
  }, []);

  async function write(next: ITask[]): Promise<boolean> {
    if (busy) {
      return false;
    }

    setBusy(true);
    setMessage("");

    try {
      await window.deskHub.writeData("tasks", parseTasks(next));
      setItems(next);

      return true;
    } catch (error) {
      setMessage(describeError(error));

      return false;
    } finally {
      setBusy(false);
    }
  }

  return {
    items,
    busy,
    message,
    write
  };
}
