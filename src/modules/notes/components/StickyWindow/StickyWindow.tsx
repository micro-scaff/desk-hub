import {
  useEffect,
  useState
} from "react";
import type {
  JSX
} from "react";

import t from "@/i18";
import {
  describeError
} from "@/shared/utils/image";

import type {
  INote
} from "../../types";
import StickyEditor from "./StickyEditor";
import styles from "./StickyWindow.module.css";

/**
 * 读取当前窗口关联的便签，失败时允许重试。
 * @returns 便签编辑器或加载提示。
 */
export default function StickyWindow(): JSX.Element {
  const [
    note,
    setNote
  ] = useState<INote>();

  const [
    message,
    setMessage
  ] = useState("");

  const [
    attempt,
    setAttempt
  ] = useState(0);

  useEffect(() => {
    let active = true;

    void window.deskHub.notes.
        read().
        then(item => {
          if (active) {
            setNote(item);
          }
        }).
        catch(error => {
          if (active) {
            setMessage(describeError(error));
          }
        });

    return () => {
      active = false;
    };
  }, [
    attempt
  ]);

  if (note) {
    return <StickyEditor initial={note} />;
  }

  return (
    <div className={styles.loading}>
      <p role="status">
        {message || t("common:reading")}
      </p>

      {message && (
        <div>
          <button
            className="btn"
            onClick={window.deskHub.notes.close}>
            {t("notes:close")}
          </button>

          <button
            className="btn primary"
            onClick={() => {
              setMessage("");
              setAttempt(attempt + 1);
            }}>
            {t("notes:reload")}
          </button>
        </div>
      )}
    </div>
  );
}
