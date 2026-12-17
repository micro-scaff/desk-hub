import {
  useRef,
  useEffect,
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  Clipboard,
  Pin,
  X
} from "lucide-react";

import {
  describeError
} from "@/shared/utils/image";

import type IPinPanel from "../../types/IPinPanel";
import type TPinManage from "../../types/TPinManage";
import PinBackground from "./PinBackground";
import addPinInput from "../../utils/pin/addPinInput";
import PinGroup from "./PinGroup";
import PinBatch from "./PinBatch";
import PinArchives from "./PinArchives";
import styles from "./PinManager.module.css";

export default function PinPanel({
  close
}: { close: () => void }): JSX.Element {
  const ref = useRef<HTMLDialogElement>(null);

  const [
    data,
    setData
  ] = useState<IPinPanel>();

  const [
    message,
    setMessage
  ] = useState("");

  const {
    pin
  } = window.deskHub;

  useEffect(() => {
    ref.current?.showModal();
    let version = 0;

    const refresh = (): void => {
      const request = ++version;

      void pin.
          panel().
          then(next => {
            if (version === request) {
              setData(next);
            }
          }).
          catch(error => {
            setMessage(describeError(error));
          });
    };

    const off = pin.onUpdate(refresh);

    refresh();

    return () => {
      version++;
      off();
    };
  }, [
    pin
  ]);

  function manage(action: TPinManage): void {
    setMessage("");
    void pin.
        manage(action).
        then(() => {
          if (action.kind === "archive") {
            setMessage("贴图组已保存到本机。");
          }
        }).
        catch(error => {
          setMessage(describeError(error));
        });
  }

  return (
    <dialog
      ref={ref}
      className={styles.panel}
      aria-label="贴图管理"
      onClose={close}
      onPaste={event => {
        void addPinInput(event, setMessage);
      }}
      onDragOver={event => {
        event.preventDefault();
        event.stopPropagation();
      }}
      onDrop={event => {
        event.stopPropagation();
        void addPinInput(event, setMessage);
      }}>
      <div className={styles.heading}>
        <Pin size={20} />
        <h2>贴图管理</h2>

        <button
          className="btn primary"
          onClick={() => {
            setMessage("");
            void pin.
                add({
                  kind: "clipboard"
                }).
                catch(error => {
                  setMessage(describeError(error));
                });
          }}>
          <Clipboard />
          从剪贴板新建
        </button>

        <button
          aria-label="关闭贴图管理"
          onClick={close}>
          <X size={18} />
        </button>
      </div>

      <p>
        可直接粘贴或拖入图片、文字和文件。按住
        {window.deskHub.mac ? "⌘" : "Ctrl"}
        {" "}
点击桌面贴图可多选。
      </p>

      {message && (
        <p
          role="status"
          className={styles.message}>
          {message}
        </p>
      )}

      {data && (
        <>
          <PinBatch
            data={data}
            manage={manage} />

          <div>
            {data.pins.length === 0 && data.groups.length === 0 && <div className={styles.empty}>暂无贴图，粘贴后可在这里整理和分组。</div>}

            {[
              ...data.groups,
              ""
            ].map(group => {
              const items = data.pins.filter(item => {
                return item.group === group;
              });

              if (items.length === 0 && !group) {
                return null;
              }

              return (
                <PinGroup
                  key={group}
                  group={group}
                  items={items}
                  manage={manage}
                  solo={data.solo} />
              );
            })}
          </div>

          <PinBackground
            background={data.background}
            manage={manage} />

          <PinArchives
            items={data.archives}
            manage={manage} />
        </>
      )}
    </dialog>
  );
}
