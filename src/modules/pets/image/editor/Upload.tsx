import {
  useEffect,
  useRef,
  useState
} from "react";
import type {
  JSX
} from "react";

import t from "@/i18";

import stageImage from "../generation/stageImage";
import type IPhoto from "../types/IPhoto";
import styles from "./Editor.module.css";

interface IUpload {
  onPending?: (pending:boolean)=>void;
  previous?: string;
  submit: (slot: NonNullable<IPhoto["slots"]["idle"]>) => void;
}

/**
 * 只提交已解码的文件，取消编辑后释放迟到的预览。
 * @param props 上传目标与原素材标识。
 * @param props.onPending 上传锁定状态。
 * @param props.previous 替换前的图片标识。
 * @param props.submit 将新素材交给草稿。
 * @returns 可拖放的图片选择入口。
 */
export default function Upload({
  previous, submit, onPending
}: IUpload): JSX.Element {
  const [
    message,
    setMessage
  ] = useState("");

  const [
    pending,
    setPending
  ] = useState(false);

  const taskRef = useRef<AbortController | undefined>(undefined);

  useEffect(() => {
    const task = taskRef;

    return () => {
      task.current?.abort();
      onPending?.(false);
    };
  }, [
    onPending
  ]);

  const upload = async (file?: File): Promise<void> => {
    if (!file || pending) {
      return;
    }

    taskRef.current?.abort();
    const task = new AbortController();

    taskRef.current = task;

    setPending(true);
    onPending?.(true);
    setMessage("");

    try {
      const slot = await stageImage(file, task.signal);

      if (!slot || task.signal.aborted) {
        return;
      }

      submit(slot);

      if (previous) {
        await window.deskHub.pets.avatars.discard(previous);
      }
    } catch {
      if (!task.signal.aborted) {
        setMessage(t("pets:uploadError"));
      }
    } finally {
      if (!task.signal.aborted) {
        taskRef.current = undefined;
        setPending(false);
        onPending?.(false);
      }
    }
  };

  return (
    <>
      <label
        className={styles.drop}
        onDragOver={event => {
          event.preventDefault();
        }}
        onDrop={event => {
          event.preventDefault();
          void upload(event.dataTransfer.files[0]);
        }}>
        {t(pending ? "pets:preparing" : "pets:chooseImage")}

        <input
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={event => {
            void upload(event.target.files?.[0]);
            event.target.value = "";
          }} />
      </label>

      <small>
        {t("pets:fileLimits")}
      </small>

      {message && (
        <span role="alert">
          {message}
        </span>
      )}

    </>
  );
}
