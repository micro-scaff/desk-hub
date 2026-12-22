import {
  useEffect,
  useState
} from "react";

import t from "@/i18";
import {
  canvasBytes,
  describeError
} from "@/shared/utils/image";
import webLink from "@/shared/contracts/capture/webLink";

import type ICodeResult from "../../utils/output/ICodeResult";
import styles from "./OutputMenu.module.css";

export default function CodeResults({
  source
}: { source: HTMLCanvasElement }): React.JSX.Element {
  const [
    items,
    setItems
  ] = useState<ICodeResult[]>([]);

  const [
    message,
    setMessage
  ] = useState("正在本地识别…");

  useEffect(() => {
    let active = true;

    async function scan(): Promise<void> {
      try {
        const {
          default: read
        } = await import("../../utils/output/readCodes");

        const result = await read(await canvasBytes(source));

        if (!active) {
          return;
        }

        setItems(result);
        setMessage(result.length > 0 ? t("common:recognitionCompleteResults", {
          value1: String(result.length)
        }) : t("common:noRecognizableCodeFoundAdjustTheSelectionAnd"));
      } catch (error) {
        if (active) {
          setMessage(describeError(error));
        }
      }
    }

    void scan();

    return () => {
      active = false;
    };
  }, [
    source
  ]);

  return (
    <>
      <p role="status">
        {message}
      </p>

      {items.map(({
        text, format
      }, index) => {
        return (
          <div
            className={styles.code}
            key={format + String(index)}>
            <span>
              {format}
            </span>

            <pre>
              {text}
            </pre>

            <button
              className="btn"
              onClick={() => {
                void window.deskHub.copyText(text).then(
                    () => {
                      return setMessage(t("common:copied"));
                    },
                    () => {
                      return setMessage(t("common:copyFailedTryAgain"));
                    }
                );
              }}>
              {t("common:copyContent")}
            </button>

            {webLink(text) && (
              <button
                className="btn"
                onClick={() => {
                  void window.deskHub.output.openLink(text).catch(() => {
                    setMessage(t("common:couldNotOpenLinkCopyItToUse"));
                  });
                }}>
                {t("common:openLink")}
              </button>
            )}
          </div>
        );
      })}
    </>
  );
}
