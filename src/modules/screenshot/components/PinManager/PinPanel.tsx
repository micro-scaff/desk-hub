import {
  useEffect,
  useState
} from "react";

import {
  Clipboard,
  Pin,
  X
} from "lucide-react";

import t from "@/i18";
import describeError from "@/shared/utils/image/describeError";

import type IPinPanel from "../../types/IPinPanel";
import type TPinManage from "../../types/TPinManage";
import PinBackground from "./PinBackground";
import addPinInput from "../../utils/pin/addPinInput";
import PinGroup from "./PinGroup";
import PinBatch from "./PinBatch";
import PinArchives from "./PinArchives";
import styles from "./PinManager.module.css";

/**
 * 订阅贴图变化，集中管理分组、窗口和本地存档。
 * @param props 面板操作。
 * @param props.close 退出管理面板。
 * @returns 当前贴图管理面板。
 */
export default function PinPanel({
  close
}: { close: () => void }): React.JSX.Element {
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
            setMessage(t("screenshot:pinGroupSavedLocally"));
          }
        }).
        catch(error => {
          setMessage(describeError(error));
        });
  }

  return (
    <div
      data-pins
      onPaste={event => {
        event.stopPropagation();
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

        <h2>
          {t("screenshot:pinManager")}
        </h2>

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
          {t("screenshot:newFromClipboard")}
        </button>

        <button
          autoFocus
          aria-label={t("screenshot:closePinManager")}
          onClick={close}>
          <X size={18} />
        </button>
      </div>

      <p>
        {t("screenshot:pasteOrDropImagesTextAndFilesHold")}
        {window.deskHub.mac ? "⌘" : "Ctrl"}
        {" "}
        {t("screenshot:andClickDesktopPinsToSelectMultiple")}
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
            {data.pins.length === 0 && data.groups.length === 0 && (
              <div className={styles.empty}>
                {t("screenshot:noPinsYetPasteSomethingToOrganizeAnd")}
              </div>
            )}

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
    </div>
  );
}
