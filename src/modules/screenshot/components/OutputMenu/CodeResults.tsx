import {
  useEffect,
  useState
} from "react";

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
        setMessage(result.length > 0 ? `识别完成，共 ${result.length} 条。` : "未找到可识别的码，请调整选区后重试。");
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
                      return setMessage("已复制");
                    },
                    () => {
                      return setMessage("复制失败，请重试。");
                    }
                );
              }}>
              复制内容
            </button>

            {webLink(text) && (
              <button
                className="btn"
                onClick={() => {
                  void window.deskHub.output.openLink(text).catch(() => {
                    setMessage("链接未能打开，可以复制后使用。");
                  });
                }}>
                打开链接
              </button>
            )}
          </div>
        );
      })}
    </>
  );
}
